'use strict';
const LocalWord=(()=>{
 const P=Proof;
 const tr=(r,u)=>document.documentElement.lang.startsWith('uz')?u:r;
 const error=s=>{throw new Error(s)};
 let abortJob;
 function clean(t){
    if(typeof t!=='string'||!t.trim()||t.length>15000)error(tr('Пустой или слишком длинный абзац. Проверьте текст.','Boʻsh yoki juda uzun xatboshi. Matnni tekshiring.'));
    return t.trim()
 }
 function stop(){abortJob?.()}
 function normalise(text,from,keep){
   if(from==='uzc'&&/учебный пример/iu.test(text)&&text.includes(' / '))return text;
   if(from==='uzc')text=P.cyrLat(text,keep);
   return from==='uz'||from==='uzc'?P.alphabet(text,'current',keep):text
 }
 function plan(rows,types,to,keep){
   return rows.map((t,i)=>{
     let from=types[i],text=normalise(t,from,keep);
     if(from==='uzc')from='uz';
     if(!/\p{L}/u.test(P.unwatched(text,keep)))return {value:text,method:'keep'};
     const label=from===to?'original':'memory';
     const known=P.memory(text,from,to);
     if(known!==null&&!keep.some(k=>text.toLowerCase().includes(k.toLowerCase())&&!known.toLowerCase().includes(k.toLowerCase())))return {value:known,method:known===text?label:'memory'};
     const path=from==='en'||to==='en'?[from+'-'+to]:[from+'-en','en-'+to];
     return {value:text,method:path.length===1?'model':'via',path}
   })
 }
 async function offer(paths){
   if(!paths.length)return;
   if(!window.Worker||!window.WebAssembly||!window.crypto?.subtle)error(tr('Откройте страницу в современном браузере по HTTPS или используйте Telegram.','Sahifani HTTPS orqali yangilangan brauzerda yoki Telegramda oching.'));
   let cache;try{cache=await caches.open('dva-word-models-1')}catch{}
   let amount=0;
   for(const key of paths)for(const [file,n]of Assets[key]){
     let stored=false;
     try{stored=(await cache?.keys(new URL('models/'+key+'/'+file,location.href).href))?.length>0}catch{}
     if(!stored)amount+=n
   }
   if(!amount)return;
   const mb=Math.ceil(amount/1000000)+' '+tr('МБ','MB');
   const msg=tr('Для новых фраз браузер загрузит языковые модели. Текст документа останется на устройстве. Лучше использовать Wi-Fi. При очистке кэша загрузку придётся повторить. Для работы без моделей можно передать учебный файл боту.','Yangi jumlalar uchun brauzer til modellarini yuklaydi. Hujjat qurilmada qoladi. Wi-Fi qulayroq. Kesh tozalansa, fayllar qayta yuklanadi. Internet sarfini kamaytirish uchun namunani Telegram botiga yuborishingiz mumkin.');
   const yes=await ask(tr('Загрузить модели для перевода?','Tarjima modellarini yuklaysizmi?'),msg,tr('Загрузить ','Yuklash · ')+mb);
   if(!yes)throw new DOMException('Cancelled','AbortError')
 }
 function run(pair,lines){
   const panel=$('modelProgress'),bar=$('modelBar'),info=$('modelInfo'),cancel=$('cancelJob');
   const showing=(a,b,t)=>{panel.hidden=false;bar.max=b;bar.value=a;info.textContent=t};
   const key=pair.toUpperCase().replace('-',' → ');
   showing(0,1,key);$('busyText').textContent=tr('Готовим перевод','Tarjima tayyorlanmoqda');
   return new Promise((resolve,reject)=>{
      const worker=new Worker('lib/translate-worker.js');
      let timer;
      function end(err,values){clearTimeout(timer);worker.terminate();abortJob=null;panel.hidden=true;cancel.onclick=null;if(err)reject(err);else resolve(values)}
      abortJob=cancel.onclick=()=>end(new DOMException('Cancelled','AbortError'));
      const errors={
        network:tr('Модель загрузилась не полностью. Подключитесь к Wi-Fi и повторите. Загруженные части останутся в кэше, если браузер это разрешает.','Model toʻliq yuklanmadi. Wi-Fi orqali qayta urinib koʻring.'),
        length:tr('Разделите слишком длинную фразу.','Juda uzun jumlani boʻlib yozing.'),
        device:tr('На этом устройстве модель недоступна. Попробуйте Chrome, Safari или Telegram-бот.','Qurilmada model ochilmadi. Chrome, Safari yoki Telegram botidan foydalaning.')
      };
      const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>end(Error(errors.network)),150000)};
      reset();worker.onerror=()=>end(Error(errors.device));
      worker.onmessage=({data:m})=>{
        reset();
        if(m.type==='network')showing(m.fetched,m.total,key+' · '+Math.floor(100*m.fetched/m.total)+'%');
        if(m.type==='work')showing(m.index,m.length,key+' · '+tr('Фраза ','Jumla ')+m.index+' / '+m.length);
        if(m.type==='ready')end(null,m.values);
        if(m.type==='failed')end(Error(errors[m.reason]||errors.device))
      };
      worker.postMessage({pair,lines})
   })
 }
 function breakText(s){
    const bits=[];
    while(s.length>215){
      let n=Math.max(s.lastIndexOf('. ',205),s.lastIndexOf('; ',205),s.lastIndexOf('! ',205),s.lastIndexOf('? ',205));
      if(n<54)n=Math.max(s.lastIndexOf(', ',205),s.lastIndexOf(' ',193));
      if(n<1)n=148;
      bits.push(s.slice(0,n+1).trim());s=s.slice(n+1).trim()
    }
    if(s)bits.push(s);return bits
 }
 function timeCleanup(t,language){
    let v=t.trim().replace(/(\d)\s*:\s*(\d{2})\b/g,'$1:$2');
    if(language==='en')v=v.replace(/\b(\d\d?)(?:[.:](\d\d))?\s*([ap])\.?\s*m\.?(?![a-z])/gi,(all,h,m,k)=>{
      if(+h<1||+h>23)return all;
      const hour=+h>12?+h:(+h%12)+(k.toLowerCase()==='p'?12:0);
      return String(hour).padStart(2,'0')+':'+(m||'00')
    });
    if(language==='ru')v=v.replace(/(\d\d?)\s*ч(?:ас[ов]*)?\.\s*(\d\d)\s*м(?:ин)?\./gu,'$1:$2');
    return v
 }
 async function translateGroup(tasks,pair,keep,warnings){
    const [src,dst]=pair.split('-'),steps=new Map(),jobs=[];
    function fragment(s){
      const before=s.match(/^\s*/u)[0],after=s.match(/\s*$/u)[0];
      if(!s.trim()||!/\p{L}/u.test(s))return [s];
      const result=[before];
      breakText(s.trim()).forEach((line,i)=>{
         if(i)result.push(' ');
         const known=P.memory(line,src,dst);
         if(known!==null){result.push(known);return}
         if(!/\p{L}/u.test(line)){result.push(line);return}
         if(!steps.has(line))steps.set(line,steps.size);
         result.push(steps.get(line))
      });
      result.push(after);return result
    }
    for(const [plan,id]of tasks){
      const t=plan.value;let last=0,parts=[];
      for(const [a,b]of P.ranges(t,keep,false,true)){
         parts.push(...fragment(t.slice(last,a)),t.slice(a,b));last=b
      }
      parts.push(...fragment(t.slice(last)));jobs.push({parts,t,plan,id})
    }
    const lines=Array.from(steps.keys());
    if(lines.length>800)error(tr('Выберите часть документа до 800 предложений.','Hujjatni 800 tagacha jumladan iborat qismlarga ajrating.'));
    const results=lines.length?await run(pair,lines):[];
    for(const {parts,t,plan,id}of jobs){
       let v=parts.map(k=>typeof k==='number'?timeCleanup(results[k],dst):k).join('').trim();
       if(!v)error(tr('Не удалось перевести один из фрагментов. Проверьте его вручную.','Ayrim parchalarni qoʻlda tekshiring.'));
       if(!P.same(t,v)){
         const a=P.facts(t),b=P.facts(v),fixes=[];
         for(const key of ['date','time','num']){
            const l=a.filter(f=>f.kind===key),r=b.filter(f=>f.kind===key);
            if(l.length===1&&r.length===1&&l[0].sig!==r[0].sig)fixes.push([r[0],key==='date'?P.writeDate(l[0].value,dst):l[0].raw])
         }
         if(fixes.length){
           for(const [match,val]of fixes.sort((x,y)=>y[0].start-x[0].start))v=v.slice(0,match.start)+val+v.slice(match.end);
           warnings[id].push(tr('Значение восстановлено по оригиналу. Проверьте фразу.','Qiymat asl nusxadan tiklandi. Jumlani tekshiring.'))
         }
       }
       if(t===v&&t.length>15&&/\p{L}/u.test(P.unwatched(t,keep)))warnings[id].push(tr('Проверьте фрагмент без перевода.','Tarjimasiz qolgan parchani tekshiring.'));
       plan.value=v;plan.path.shift();
    }
 }
 async function translate(to,d){
    const keep=P.keepList(d.keep),base=d.texts.map(clean),types=P.detect(base,d.force).languages;
    const rows=base.map((v,i)=>{
       if(to==='uz'&&(d.russian[i]!==d.initial[i]||types[i]==='ru')){types[i]='ru';return clean(d.russian[i])}
       return v
    });
    const plans=plan(rows,types,to,keep),warnings=rows.map(()=>[]);
    const keys=[...new Set(plans.flatMap(p=>p.path||[]))];
    // Group both pivot steps by model to cap peak memory at one language pair.
    const ordered=keys.sort((a,b)=>Number(a.startsWith('en-'))-Number(b.startsWith('en-')));
    await offer(ordered);
    for(const pair of ordered){
       const tasks=plans.map((p,i)=>[p,i]).filter(([p])=>p.path?.[0]===pair);
       if(tasks.length)await translateGroup(tasks,pair,keep,warnings)
    }
    if(plans.some(p=>p.path?.length))error('Не завершён перевод. Повторите операцию.');
    const texts=plans.map((p,i)=>to==='uz'?(d.alphabet==='cyr'&&types[i]==='uzc'&&!/учебный пример/iu.test(rows[i])?rows[i]:P.alphabet(clean(p.value),d.alphabet,keep)):clean(p.value));
    return {texts,methods:plans.map(p=>p.method),warnings,...P.compare(base,texts,d.force,to,keep,d.alphabet)}
 }
 async function post(cmd,d){
    if(cmd==='open'){
       const data=await DocFile.open(d);
       return {...data,...P.check(data.rows.map(r=>r.text))}
    }
    const keep=P.keepList(d.keep),rows=d.texts.map(clean);
    if(cmd==='check')return P.check(rows,d.force,keep);
    if(cmd==='alphabet')return {texts:rows.map(t=>P.alphabet(t,d.alphabet,keep))};
    if(cmd==='compare')return P.compare(rows,d.output.map(clean),d.force,d.target,keep,d.alphabet);
    if(cmd==='ru'||cmd==='uz')return translate(cmd,d);
    if(cmd==='word'){
       const values=d.output.map(t=>P.alphabet(clean(t),d.alphabet,keep));
       if(!d.confirmed&&rows.some((v,i)=>!P.same(v,values[i])))error('Сверьте даты и числа.');
       return DocFile.save(d.file,values)
    }
    error('Неизвестное действие.')
 }
 return {post,stop}
})();
