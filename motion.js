'use strict';
// One mesh per pixel block. Each instance travels between corresponding cells of the digits.
function makeScene() {
 const view=document.querySelector('.visual'), canvas=document.querySelector('#world'), still=document.querySelector('#still');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
 const dust=document.querySelector('#dust'), pen=dust.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let seed=139;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let W,H,X,Y,S,dpr,compact,step=0,from=0,started=-3000,last=0,raf=0,mx=0,my=0,tx=0,ty=0,render,visible=true,lost=false;
 const paths=[
 'M 0 13 C 0 4.7 6.4 0 15 0 C 23.9 0 30 4.3 30 12 C 30 18.1 26 21.3 20 26 L 11.7 32 L 30 32 L 30 40 L 0 40 L 0 33 L 14.9 20.9 C 19.3 17.2 21 15.4 21 12.2 C 21 9.3 18.5 7.6 15 7.6 C 11.3 7.6 9.2 9.8 9 13 Z',
 'M16 0H27V24H32V32H27V40H18V32H-1V24Z M18 10L8 24H18Z',
 'M15 0C26 0 31 8 31 20S26 40 15 40S-1 32 -1 20S4 0 15 0 M15 8C10 8 8.5 13 8.5 20S10 32 15 32S21.5 27 21.5 20S20 8 15 8'
 ];
 function shape(path){
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.translate(2,0);ctx.fill(new Path2D(path),'evenodd');
  const bitmap=ctx.getImageData(0,0,35,40).data, cells=[];
  for(let j=0;j<40;j++)for(let i=0;i<35;i++){
   if(bitmap[4*(j*35+i)+3]<118)continue;
   for(let k=0;k<8;k++){
    const z=k-3.5, r=rand(),deep=k===7?rand()**5*1.25:k===0?-rand()*.5:0;
    let x=i-16.5,y=19.5-j;
    const blown=rand()<.13*Math.max(0,(x+1)/15) && k>3;
    const delta=blown?rand()**2*5:0;
    cells.push([x+delta,y+delta*.45,z+deep+delta*(r-.25),.945-rand()**7*.11-delta*.08]);
   }
  }
  // Reorder adjacent rows into groups so that part of the lettering stays coherent in flight.
  return cells;
 }
 function setup(){
  const vertex=`#version 300 es
  precision highp float;
  layout(location=0)in vec3 corner;
  layout(location=1)in vec3 normal;
  layout(location=2)in vec4 a;
  layout(location=3)in vec4 b;
  layout(location=4)in vec4 c;
  layout(location=5)in vec4 extra;
  uniform vec4 box;
  uniform vec4 anim;
  uniform vec4 look;
  uniform vec2 pointer;
  out vec3 color;
  out vec2 uv;
  out float glint;
  mat2 rot(float v){float c=cos(v),s=sin(v);return mat2(c,s,-s,c);}
  vec4 point(float id){return id<.5?a:(id<1.5?b:(id<2.5?c:b));}
  vec3 spin(vec3 q,vec3 r){
   q.xy=rot(r.x)*q.xy;q.yz=rot(r.y)*q.yz;q.xz=rot(r.z)*q.xz;return q;
  }
  void main(){
   float t=anim.x;
   float u=smoothstep(extra.w*.21,.74+extra.w*.26,anim.y);
   float swell=sin(3.14159265*u);
   vec4 cell=mix(point(anim.z),point(anim.w),u);
   vec3 p=cell.xyz;

   float loose=step(1.2,extra.w);
   if(loose>.5){u=anim.y;swell=sin(u*3.14159);}
   float noise=extra.x;
   vec3 scatter=extra.xyz-.5;
   p+=swell*(scatter*vec3(21.,19.,29.)+vec3(2.,2.,0.));
   float ang=mix(look.x,look.y,u)+.035*sin(t*.59)+pointer.x*.115;
   float elevation=.215+pointer.y*.1+.045*sin(.85*t)+swell*.24;
   float roll=mix(look.z,look.w,u)+.021*cos(t*.59)-.17*swell;
   vec3 twist=scatter*(swell*4.+loose*(2.8+.6*t));
   if(loose>.5){p+=2.*vec3(sin(t*.44+noise*25.),cos(t*.5+extra.y*23.),sin(t*.62+noise*7.));}
   vec3 v=spin(corner,twist)*cell.w;
   vec3 n=spin(normal,twist);
   vec3 r=vec3(roll,elevation,ang);
   vec3 q=spin(p+v,r);
   n=spin(n,r);
   q.y+=.46*sin(t*.95);
   float dist=98.-q.z;
   float scale=box.z*(1.+.055*swell);
   gl_Position=vec4((q.xy*scale*98.+box.xy*dist)*vec2(1.,box.w),(-q.z*.007)*dist,dist);
   // Wide softboxes, a cobalt rim and a moving specular band across the front facets.
   float edge=clamp(.5+p.z/8.,0.,1.);
   float light=smoothstep(-26.,16.,p.y-p.x*.37);
   float bounce=.5+.5*cos(p.x*.24+p.y*.08+t*.35);
   float flare=exp(-pow(abs(p.x*.68-p.y*.27+6.+sin(t*.72)*6.),2.)*.041);
   vec3 blue=vec3(.025,.25,.72);
   vec3 base=mix(blue,vec3(.06,.67,1.),light*.83+bounce*.16);
   vec3 face=mix(base,vec3(.77,1.,1.16),(.19+light*.54)*flare+noise*.24);
   face*=.74+noise*.33+extra.z*.15;
   if(noise<.085)face*=.3;
   if(extra.z>.94)face+=vec3(.32,.41,.47);
   vec3 side=mix(vec3(.008,.045,.17),vec3(.045,.38,.78),edge*.55+light*.18);
   side*=.28+extra.y*.98;
   side+=vec3(.2,.64,1.)*pow(noise,14.)*.89;
   vec3 top=mix(vec3(.05,.29,.69),vec3(.78,.99,1.),edge*.36+noise*.56+light*.14);
   float front=smoothstep(.62,.91,n.z);
   color=mix(mix(side,top,max(0.,n.y)),face,front);
   color*=.82+.18*edge;
   color+=vec3(.08,.21,.3)*max(0.,n.y)*flare;
   if(loose>.5)color*=.32+.51*extra.z;
   float id=mix(anim.z,anim.w,u);
   color=mix(color,vec3(color.b*.46+color.r*.52,color.g*.72,color.b),max(0.,1.-abs(id-2.)));
   color=mix(color,vec3(color.r,color.b,color.g*.75+.24),clamp(id-2.,0.,1.));
   glint=pow(max(0.,sin(t*1.9+noise*87.)),16.)*step(.86,extra.y);
   uv=abs(normal.z)>.5?corner.xy:(abs(normal.x)>.5?corner.zy:corner.xz);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 color;
  in vec2 uv;
  in float glint;
  out vec4 outColor;
  void main(){
   float edge=max(abs(uv.x),abs(uv.y));
   float rim=smoothstep(.433,.5,edge);
   vec3 col=color+rim*vec3(.14,.21,.25)+glint*vec3(.34,.48,.61);
   outColor=vec4(col,1.);
  }`;
  const program=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh);
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const cube=[],normals=[];
  for(let i=0;i<3;i++)for(let sign of [-1,1])for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   let v=[0,0,0],n=[0,0,0];v[i]=sign*.5;n[i]=sign;v[(i+1)%3]=x*.5*sign;v[(i+2)%3]=y*.5;
   cube.push(...v);normals.push(...n);
  }
  gl.enable(gl.CULL_FACE);
  function attr(i,size,data,step){
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(i,step);
  }
  attr(0,3,cube,0);attr(1,3,normals,0);
  const shapes=paths.map(shape),count=Math.max(...shapes.map(x=>x.length)),extras=[];
  for(let i=0;i<count;i++)extras.push(rand(),rand(),rand(),rand());
  for(let arr of shapes)while(arr.length<count){const q=arr[Math.floor(rand()*arr.length)];arr.push([q[0],q[1],q[2],0]);}
  for(let i=0;i<570;i++){
   const side=rand()<.67?1:-1, x=side*(9+Math.pow(rand(),1.65)*31), y=(rand()-.5)*48+x*.28;
   const z=(rand()-.5)*32, size=.12+rand()**3*(x>0?1.08:.64);
   for(let arr of shapes)arr.push([x,y,z,size]);
   extras.push(rand(),rand(),rand(),2);
  }
  shapes.forEach((arr,i)=>attr(i+2,4,arr.flat(),1));attr(5,4,extras,1);
  const [box,anim,look,pointer]=['box','anim','look','pointer'].map(n=>gl.getUniformLocation(program,n));
  const yaw=[.53,-.4,.38,-.29],roll=[-.115,.09,-.12,.035];
  return (t,u)=>{
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(box,2*X/W-1,(H-2*Y)/W,2*S/W/62,W/H);
   gl.uniform4f(anim,t,u,from,step);
   gl.uniform4f(look,yaw[from],yaw[step],roll[from],roll[step]);gl.uniform2f(pointer,mx,my);
   gl.drawArraysInstanced(gl.TRIANGLES,0,36,extras.length/4);
  };
 }
 if(gl)try{render=setup()}catch(error){console.error(error)}
 const motes=Array.from({length:1240},()=>[rand(),rand(),rand(),rand()]);
 function atmosphere(t){
  pen.clearRect(0,0,W,H);
  pen.save();pen.translate(X+mx*4,Y+my*3);
  const light=document.documentElement.dataset.theme==='light';
  const scheme=(light?['#1373c5','#1373c5','#5c54bc','#007975']:['#4cbaff','#4cbaff','#9f9aff','#59ffe6'])[step];
  pen.font=Math.max(10,S*.014)+'px monospace';
  // Warm white centres on the two moving highlights.
  pen.globalCompositeOperation=light?'screen':'lighter';
  for(const [x,y,size] of [[-.115+.06*Math.sin(t*.7),-.27,.205],[.15,-.13+.06*Math.sin(t*.49),.14],[-.13,.192,.14]]){
   const glow=pen.createRadialGradient(x*S,y*S,0,x*S,y*S,S*size);
   glow.addColorStop(0,scheme+'55');glow.addColorStop(.25,scheme+'20');glow.addColorStop(1,scheme+'00');
   pen.fillStyle=glow;pen.fillRect((x-size)*S,(y-size)*S,2*S*size,2*S*size);
  }
  pen.globalCompositeOperation='source-over';
  pen.fillStyle=scheme;
  for(const [a,b,c,d] of motes){
   const x=(a-.45)*S*1.8,y=((b-.5)*1.48-.19*a+.12)*S;
   let xx=x+12*Math.sin(t*c*.48+6*a), yy=y+6*Math.cos(t*.44+12*c);
   const radial=Math.hypot(xx,yy)/S;
   if(radial<.24&&d<.94)continue;
   pen.globalAlpha=Math.min(1,Math.max(0,1+xx/S*1.58))*(.12+d**3*.77)*(.74+.26*Math.sin(t*2+70*a));
   if(c>.953&&radial>.34)pen.fillText(b>.5?'1':'0',xx,yy);
   else{const r=.45+d**5*1.8;pen.fillRect(xx,yy,r,r)}
  }
  pen.rotate(-.31);pen.scale(S/740,S/740);
  for(let i=0;i<4;i++){
   const rx=376+14*i,ry=82+5*i,phase=t*.18+i*1.35;
   pen.beginPath();pen.ellipse(0,7,rx,ry,0,-.44,Math.PI+.55);
   pen.globalAlpha=i===0?.43:.16;pen.lineWidth=i===0?1:.7;pen.strokeStyle=scheme;pen.stroke();
   for(let j=0;j<68;j++){
    const angle=(phase+j*2.39996)%6.283;
    if(Math.sin(angle)<-.36)continue;
    const x=rx*Math.cos(angle),y=7+ry*Math.sin(angle),r=j%22===0?2.3:.9;
    pen.globalAlpha=.28+.65*(.5+.5*Math.cos(angle*5+i+t));
    pen.fillStyle=j%2?(light?'#0865a5':'#ebfcff'):scheme;
    pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill();
    if(r>2){pen.shadowColor=scheme;pen.shadowBlur=11;pen.fill();pen.shadowBlur=0}
   }
  }
  pen.restore();
 }
 function frame(now){
  raf=0;if(!visible||document.hidden)return;
  let u=Math.min(1,(now-started)/1180);
  if(reduced.matches)u=1;
  if(u===1)from=step;
  if(now-last>(u<1?12:31)||reduced.matches||lost||!render){
   last=now;mx+=(tx-mx)*.08;my+=(ty-my)*.08;
   const t=reduced.matches?0:now*.001;
   if(render&&!lost){render(t,u);still.hidden=true;}
   else {still.hidden=false;const src='assets/phase-'+step+'.webp';if(still.getAttribute('src')!==src)still.src=src}
   atmosphere(t);
  }
  if(!reduced.matches&&(render&&!lost))raf=requestAnimationFrame(frame);
 }
 function draw(){if(!raf){last=-1000;raf=requestAnimationFrame(frame)}}
 function resize(){
  W=view.clientWidth;H=view.clientHeight;
  compact=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)').matches&&!matchMedia('(max-height:600px) and (orientation:landscape)').matches;
  dpr=Math.min(devicePixelRatio,2,2250/W);
  let upper,lower,fade;
  if(compact){
   const top=document.querySelector('.actions').getBoundingClientRect().bottom-view.getBoundingClientRect().top;
   const bottom=document.querySelector('.rail').getBoundingClientRect().top-view.getBoundingClientRect().top;
   upper=top;lower=bottom;fade=Math.max(2,(bottom-top)*.072);
   S=Math.max(1,Math.min(W*1.23,(bottom-top)*1.18));X=W*.50;Y=(top+bottom)*.5;
  }else{X=W*.729;Y=H*.469;S=Math.min(W*.611,H*.981);upper=H*.07;lower=H*.885;fade=H*.092}
  for(const [key,value] of Object.entries({upper,lower,a:upper+fade,b:lower-fade,left:compact?-2:W*.41,right:compact?0:W*.555}))view.style.setProperty('--'+key,value+'px');
  still.style.cssText='--size:'+S+'px;--cx:'+X+'px;--cy:'+Y+'px';
  for(const c of [canvas,dust]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  pen.setTransform(dpr,0,0,dpr,0,0);draw();
 }
 new ResizeObserver(resize).observe(view);
 new ResizeObserver(resize).observe(document.querySelector('.copy'));
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;draw()}).observe(view);
 document.addEventListener('visibilitychange',draw);
 reduced.addEventListener('change',draw);
 document.addEventListener('appearancechange',resize);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;draw()});
 canvas.addEventListener('webglcontextrestored',()=>{seed=139;render=setup();lost=false;draw()});
 window.addEventListener('pointermove',e=>{if(!compact&&e.pointerType==='mouse'&&!reduced.matches){tx=e.clientX/W*2-1;ty=e.clientY/H*2-1}});
 resize();
 return n=>{if(n!==step){from=step;step=n;started=performance.now();if(compact)resize();draw()}};
}

