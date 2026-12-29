'use strict';
const one=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const story=one('#story'), articles=all('article'), steps=all('.steps button'), auto=one('#play');
const motion=makeScene(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,timer=0,frame=0,scheduled=false;
const stride=()=>Math.max(1,(story.offsetHeight-one('.stage').offsetHeight)/3);
const yOf=node=>node.getBoundingClientRect().top+scrollY-one('header').offsetHeight;
function display(n){
 if(current===n)return;
 current=n;story.dataset.step=n;
 articles.forEach((a,i)=>{
  a.classList.toggle('past',i<n);a.inert=n!==i;
  if(n===i)steps[i].setAttribute('aria-current','step');else steps[i].removeAttribute('aria-current');
 });
 one('#prev').disabled=n===0;
 updateControls(n);
 motion(n);
}
function sync(){
 scheduled=false;
 display(Math.max(0,Math.min(3,Math.round(scrollY/stride()))));
 const active=one('#about').getBoundingClientRect().top<innerHeight*.56||scrollY+innerHeight>=document.documentElement.scrollHeight-2?'#about':one('#lab').getBoundingClientRect().top<innerHeight*.48?'#lab':'#story';
 for(const a of all('nav a')){
  if(a.hash===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 }
 one('header').classList.toggle('solid',scrollY>stride()*3+3||one('nav').classList.contains('on'));
 if(active!=='#story'&&timer)stop();
}
function scrollToY(dest){
 cancelAnimationFrame(frame);
 const start=scrollY,begin=performance.now();
 if(reduced.matches||Math.abs(dest-start)>innerHeight*1.4){scrollTo(0,dest);sync();return}
 function tick(t){
  const x=Math.min(1,(t-begin)/490);
  scrollTo(0,start+(dest-start)*(x*x*(3-2*x)));
  if(x<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
function go(n){scrollToY(n>3?yOf(one('#lab')):Math.max(0,n)*stride())}
function stop(){
 clearTimeout(timer);timer=0;
 auto.setAttribute('aria-pressed','false');updateControls(current);
}
function cancel(){cancelAnimationFrame(frame);stop()}
function playNext(n){
 if(n===4){stop();return}
 go(n);timer=setTimeout(()=>playNext(n+1),[6500,8700,10800,9200][n]);
}
auto.onclick=()=>{
 if(timer){cancel();return}
 auto.setAttribute('aria-pressed','true');updateControls(current);
 playNext(current===3?0:current+1);
};
steps.forEach((b,i)=>b.onclick=()=>{cancel();go(i)});
one('#prev').onclick=()=>{cancel();go(current-1)};
one('#next').onclick=one('#forward').onclick=()=>{cancel();go(current+1)};
const menu=one('#menu');
function toggle(open){
 menu.setAttribute('aria-expanded',String(open));one('nav').classList.toggle('on',open);sync();
}
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{
 if(!e.target.closest('header'))toggle(false);
 const a=e.target.closest('a[href^="#"]');
 if(!a)return;
 e.preventDefault();cancel();toggle(false);
 scrollToY(a.hash==='#story'?0:yOf(one(a.hash)));
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){toggle(false);cancel()}
 if(e.target.matches('input,textarea,select')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))cancel();
 if(scrollY>stride()*3+2)return;
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();cancel();go(current+(e.key==='ArrowRight'?1:-1))}
});
for(const ev of ['wheel','touchstart'])window.addEventListener(ev,e=>{if(!e.target.closest?.('.tools'))cancel()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(sync)}},{passive:true});
window.addEventListener('resize',()=>{toggle(false);sync()});
let finger;
story.addEventListener('touchstart',e=>{finger=[e.touches[0].clientX,e.touches[0].clientY,scrollY]},{passive:true});
story.addEventListener('touchend',e=>{
 if(!finger||!e.changedTouches.length||e.touches.length)return;
 const x=finger[0]-e.changedTouches[0].clientX,y=finger[1]-e.changedTouches[0].clientY;
 if(Math.abs(x)>50&&Math.abs(y)<Math.abs(x)*.55)go(current+Math.sign(x));
 finger=null;
},{passive:true});
const examples=all('.example'),modes=all('.switch button');
modes.forEach((b,n)=>b.onclick=()=>{
 examples.forEach((ex,i)=>{ex.hidden=n!==i;modes[i].setAttribute('aria-pressed',String(n===i))})
});
function refresh(){
 const [a,b,x,y]=all('input').map(input=>{
  one('output[for='+input.id+']').value=input.value;
  return Number(input.value)
 });
 // Keep decimal and grouping marks consistent even without Uzbek locale data.
 const f=n=>String(Math.round(n*10)/10).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');
 const rows=[[ '='+a+'^'+b,a**b],[a+' ^ '+b,a^b],[a+' ** '+b,a**b],
  ['('+x/10+'% + '+y+'%) / 2',f((x/10+y)/2)+' %'],[f(x+y)+' / '+f(1100),f(100*(x+y)/1100)+' %']];
 all('.result').forEach((r,i)=>{
  r.querySelector('code').textContent=rows[i][0];r.querySelector('b').textContent=rows[i][1]
 });
 const bits=n=>n.toString(2).padStart(4,'0');
 const expression=bits(a)+' XOR '+bits(b)+' = '+bits(a^b)+'. ';
 one('.results p').textContent=isUz()
  ? 'Ikkilik sanoq tizimida '+expression+'Faqat bitlar farq qilgan oʻrinlarda 1 hosil boʻladi.'+(a===b?' Bu yerda barcha bitlar bir xil.':'')
  : 'В двоичной записи '+expression+'Единица появляется только там, где биты различаются.'+(a===b?' Здесь все биты совпали.':'');
}
all('input').forEach(i=>i.oninput=refresh);
initPreferences(()=>{updateControls(current);refresh();sync()});

