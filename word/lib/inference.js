'use strict';
// Marian post-norm Transformer. One language pair and one document at a time
// inside a dedicated browser worker. No document is passed to fetch().
class WordModel {
 static memory(size){return new WebAssembly.Memory({initial:Math.ceil((size+4096+65536*4+1024)/65536)})}
 constructor(spec,memory,kernel){
    const bytes=memory.buffer;
    this.mem=memory; this.mul=kernel;this.words=spec.vocab;this.n=spec.n;
    this.x=new Int16Array(bytes,spec.bytes,2048);this.y=new Int32Array(bytes,spec.bytes+4096,65536);
    this.files={};this.act=spec.act;this.pair=spec.pair;
    for(const [k,v]of Object.entries(spec.vars)){
       const [addr,n,d]=v;
       if(!d)this.files[k]=new Float32Array(bytes,addr,n);
       else this.files[k]={addr,n,d,s:new Float32Array(bytes,addr+n*d,n)};
    }
    this.embed8=new Int8Array(bytes,0,this.n*512);
    this.fallback=this.words[2]==='<0x00>';
    this.tokens=new Map();this.longest=1;
    for(const [idx,score]of spec.scores){
       const term=this.words[idx];this.tokens.set(term,[idx,score]);this.longest=Math.max(this.longest,term.length)
    }
    this.sin=[];this.cos=[];
    for(let j=0;j<=256;j++){
       const p=new Float32Array(512);
       for(let i=0;i<256;i++){
          const a=j*Math.pow(10000,-i/256);
          p[i]=Math.sin(a);p[i+256]=Math.cos(a)
       }
       this.sin.push(p)
    }
    this.layers={};
    for(const type of ['encoder','decoder']){
       this.layers[type]=Array.from({length:6},(_,k)=>{
          const varSet={};const p=type+'_l'+(k+1)+'_';
          for(const [key,val]of Object.entries(this.files))if(key.startsWith(p))varSet[key.slice(p.length)]=val;
          return varSet
       })
    }
 }
 encode(s){
    const src='▁'+s.normalize('NFKC').trim().replace(/\s+/gu,'▁'),L=src.length,memo=new Float64Array(L+1).fill(-Infinity);
    const prev=new Int32Array(L+1),id=new Int32Array(L+1);memo[0]=0;
    for(let i=0;i<L;i++){
       if(memo[i]===-Infinity)continue;
       const size=src.codePointAt(i)>65535?2:1,end=Math.min(i+this.longest,L);
       let known=false;
       for(let j=i+size;j<=end;j++){
         const unit=this.tokens.get(src.slice(i,j));if(!unit)continue;
         if(j===i+size)known=true;
         const val=memo[i]+unit[1];
         if(val>memo[j]){memo[j]=val;prev[j]=i;id[j]=unit[0]}
       }
       if(!known&&memo[i]-28>memo[i+size]){memo[i+size]=memo[i]-28;prev[i+size]=i;id[i+size]=1}
    }
    const out=[];
    for(let k=L;k>0;k=prev[k]){
      if(id[k]===1&&this.fallback){
        const bytes=new TextEncoder().encode(src.slice(prev[k],k));for(let j=bytes.length-1;j>=0;j--)out.push(2+bytes[j])
      }else if(id[k]!==1||out.at(-1)!==1)out.push(id[k])
    }
    out.reverse();out.push(0);return out
 }
 decode(ids){
    let s='',bytes=[];const flush=()=>{if(bytes.length){s+=new TextDecoder().decode(new Uint8Array(bytes));bytes=[]}};
    for(const id of ids){
      if(id<2)continue;
      if(this.fallback&&id<258){bytes.push(id-2);continue}
      flush();s+=this.words[id]
    }
    flush();return s.replace(/▁/g,' ').trim()
 }
 embed(id,pos){
    const p=this.sin[pos].slice();if(id<0)return p;
    const scale=this.files.Wemb.s[id]*Math.sqrt(512),start=id*512;
    for(let i=0;i<512;i++)p[i]+=this.embed8[start+i]*scale;
    return p
 }
 product(input,w,b){
    const {n,d,s,addr}=w,x=this.x,y=this.y;
    let max=1e-7;for(let i=0;i<d;i++){const z=Math.abs(input[i]);if(z>max)max=z}
    const factor=4096/max;
    for(let i=0;i<d;i++)x[i]=Math.round(input[i]*factor);
    this.mul(addr,n,d,x.byteOffset,y.byteOffset);
    const out=new Float32Array(n),scale=1/factor;
    for(let i=0;i<n;i++)out[i]=y[i]*s[i]*scale+b[i];return out
 }
 lin(input,m,p,k){return this.product(input,m[p+'W'+k],m[p+'b'+k])}
 norm(input,delta,m,p){
    const a=m[p+'ln_scale'],b=m[p+'ln_bias'];let sum=0;
    for(let i=0;i<512;i++){delta[i]+=input[i];sum+=delta[i]}
    const avg=sum/512;let ss=0;
    for(let i=0;i<512;i++){const v=delta[i]-avg;ss+=v*v}
    const inv=1/Math.sqrt(ss/512+1e-6);
    for(let i=0;i<512;i++)delta[i]=(delta[i]-avg)*inv*a[i]+b[i];
    return delta
 }
 kv(v,m,p){return [this.lin(v,m,p,'k'),this.lin(v,m,p,'v')]}
 att(v,kv,m,p){
    const q=this.lin(v,m,p,'q'),n=kv.length,dots=new Float32Array(n),out=new Float32Array(512);
    for(let off=0;off<512;off+=64){
       let peak=-Infinity;
       for(let j=0;j<n;j++){
          let sum=0;const key=kv[j][0];
          for(let k=off;k<off+64;k++)sum+=q[k]*key[k];
          dots[j]=sum/8;peak=Math.max(peak,dots[j])
       }
       let den=0;
       for(let j=0;j<n;j++){dots[j]=Math.exp(dots[j]-peak);den+=dots[j]}
       for(let j=0;j<n;j++){
          const rate=dots[j]/den,value=kv[j][1];
          for(let k=off;k<off+64;k++)out[k]+=value[k]*rate
       }
    }
    return this.norm(v,this.lin(out,m,p,'o'),m,p+'Wo_')
 }
 ff(v,m){
    const mid=this.lin(v,m,'ffn_','1');
    if(this.act==='swish'){for(let i=0;i<2048;i++)mid[i]/=1+Math.exp(-mid[i])}
    else for(let i=0;i<2048;i++)if(mid[i]<0)mid[i]=0;
    return this.norm(v,this.lin(mid,m,'ffn_','2'),m,'ffn_ffn_')
 }
 context(ids){
    let x=ids.map((id,i)=>this.embed(id,i));
    for(const m of this.layers.encoder){
       const kv=x.map(z=>this.kv(z,m,'self_'));
       x=x.map(z=>this.ff(this.att(z,kv,m,'self_'),m))
    }
    return this.layers.decoder.map(m=>x.map(z=>this.kv(z,m,'context_')))
 }
 next(trace,context,n){
    let x=this.embed(trace.ids.at(-1)??-1,trace.ids.length);
    const history=[];
    for(let i=0;i<6;i++){
       const m=this.layers.decoder[i];
       const kv=history[i]=[...(trace.cache[i]||[]),this.kv(x,m,'self_')];
       x=this.ff(this.att(this.att(x,kv,m,'self_'),context[i],m,'context_'),m)
    }
    const logits=this.product(x,this.files.Wemb,this.files.decoder_ff_logit_out_b);
    logits[1]=-Infinity;if(!trace.ids.length)logits[0]=-Infinity;
    if(trace.ids.length>=5){
       const arr=trace.ids,N=arr.length;
       for(let j=0;j+3<N;j++)if(arr[j]===arr[N-3]&&arr[j+1]===arr[N-2]&&arr[j+2]===arr[N-1])logits[arr[j+3]]=-Infinity
    }
    const top=new Array(n).fill(-Infinity),words=new Int32Array(n);
    for(let id=0;id<logits.length;id++){
       const z=logits[id];if(z<=top[n-1])continue;
       let j=n-1;while(j>0&&z>top[j-1]){words[j]=words[j-1];top[j]=top[j-1];j--}
       words[j]=id;top[j]=z
    }
    let prob=0;for(let i=0;i<logits.length;i++)prob+=Math.exp(logits[i]-top[0]);
    const tot=Math.log(prob)+top[0];
    return top.map((z,i)=>({ids:[...trace.ids,words[i]],sum:trace.sum+z-tot,cache:history,end:words[i]===0}))
 }
 translate(s,width=2){
    const tokens=this.encode(this.pair==='uz-en'?s.replaceAll('ʻ','‘'):s);
    if(tokens.length>190)throw new Error('Слишком длинная фраза. Разделите её на короткие предложения.');
    const ctx=this.context(tokens);
    let beams=[{ids:[],sum:0,cache:[]}],done=[];
    const rank=b=>b.sum/Math.pow(b.ids.length,1);
    const sort=(a,b)=>rank(b)-rank(a);
    for(let i=0;i<Math.min(225,12+2*tokens.length)&&beams.length;i++){
       const c=beams.flatMap(b=>this.next(b,ctx,width)).sort(sort).slice(0,width);
       for(const z of c)if(z.end){done.push(z);z.cache=[]}
       if(c[0].end)break;
       beams=c.filter(o=>!o.end)
    }
    const top=(done.length?done:beams).sort(sort)[0];
    return this.decode(top.ids)
 }
}
globalThis.WordModel=WordModel;
