'use strict';
importScripts('./fflate.min.js','./inference.js','./assets.js');
const status=(type,extra)=>postMessage({type,...extra});
async function load(pair){
 if(!Object.hasOwn(Assets,pair))throw Error('pair');
 const parts=Assets[pair],total=parts.reduce((a,v)=>a+v[1],0);
 let cache;
 try{cache=await caches.open('dva-word-models-1')}catch{}
 let fetched=0;
 const verified=async(raw,item)=>{
    if(raw.byteLength!==item[1])return false;
    if(!self.crypto?.subtle)return false;
    const h=await crypto.subtle.digest('SHA-256',raw);
    return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')===item[2]
 };
 async function read(item){
    const url=new URL('../models/'+pair+'/'+item[0],location.href).href;
    let bytes;
    try{const r=await cache?.match(url);if(r){const b=await r.arrayBuffer();if(await verified(b,item))bytes=b}}catch{}
    for(let attempt=0;attempt<3&&!bytes;attempt++){
      try{
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
        let b;
        try{
           const r=await fetch(url,{credentials:'omit',cache:attempt?'reload':'default',referrerPolicy:'no-referrer',signal:controller.signal});
           if(!r.ok)throw Error('http');b=await r.arrayBuffer()
        }finally{clearTimeout(timer)}
        if(!await verified(b,item))throw Error('integrity');
        bytes=b;
        try{await cache?.put(url,new Response(bytes))}catch{}
      }catch{if(attempt<2)await new Promise(resolve=>setTimeout(resolve,650*(attempt+1)))}
    }
    if(!bytes)throw Error('network');
    fetched+=bytes.byteLength;status('network',{pair,total,fetched});
    const data=fflate.gunzipSync(new Uint8Array(bytes));
    if(data.byteLength!==item[3])throw Error('size');return data
 }
 const code=await fetch('./mul.wasm',{credentials:'omit'});
 if(!code.ok)throw Error('network');
 const mod=await WebAssembly.compile(await code.arrayBuffer());
 const spec=JSON.parse(new TextDecoder().decode(await read(parts[0])));
 if(spec.pair!==pair||spec.bytes>90000000)throw Error('pair');
 const mem=WordModel.memory(spec.bytes),place=new Uint8Array(mem.buffer);
 const wasm=await WebAssembly.instantiate(mod,{local:{memory:mem}});
 let offset=0;const list=parts.slice(1).map(it=>{const p=offset;offset+=it[3];return [it,p]});
 if(offset!==spec.bytes)throw Error('bytes');
 const send=async()=>{while(list.length){const [it,pos]=list.shift();place.set(await read(it),pos)}};
 await Promise.all([send(),send()]);
 return new WordModel(spec,mem,wasm.exports.matvec)
}
onmessage=async({data})=>{
 const {pair,lines}=data;
 try{
   const model=await load(pair);
   const values=[];
   for(const [j,text]of lines.entries()){
     status('work',{pair,index:j+1,length:lines.length});
     values.push(model.translate(text,3))
   }
   status('ready',{values})
 }catch(error){
   const reason=error?.message==='network'?'network':error?.message?.includes('длинная')?'length':'device';
   status('failed',{reason})
 }
};
