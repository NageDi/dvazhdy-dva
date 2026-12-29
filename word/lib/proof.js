'use strict';
const Proof=(()=>{
const D=Dictionary,langs=['uz','ru','en'],cyr=/[а-яёқғҳў]/iu,lat=/[a-zşçöğ]/iu;
const words=/\p{L}+(?:[‘’'ʼʻ´՚ʹ′]+\p{L}+)*(?:[‘’'ʼʻ´՚ʹ′](?=\s|$|[,;.!?]))?/gu;
const literal=/(?:https?:\/\/|www\.)[^\s<>"«»]+|(?:mailto:)?[\p{L}\d_.+-]+@[\p{L}\d_-]+(?:\.[\p{L}\d_-]+)+|@[\p{L}\d_.]+|[\p{L}\d_-]+(?:\.[\p{L}\d_-]+)*\.(?:uz|com|org|net|ru|co|io|gov|edu|docx?|xlsx?|pptx?|pdf|html?|csv|txt|zip|png|jpg)\b(?:\/\S+)?|[a-z]:\\[^\n\t<>|"]+|O[ʼ'‘’ʻ]RQ[-‐–]\d+|\b[a-z]{1,12}[-_/]?\d[\w/-]*\b|(?:ISO|ГОСТ|DIN|IEC)[ -]?\d+[\d./-]*|_{3,}|[«“"]NAMUNA[»”"]/giu;
const uz=new Set(D.UZ),en=new Set(D.EN),ru=new Set(D.RU),foreign=new Set([...D.FOREIGN,...D.TOOLS]);
const escape=s=>s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&'),lower=s=>s.toLowerCase(),caps=s=>s===s.toUpperCase();
const tr=(a,b)=>document.documentElement.lang.startsWith('uz')?b:a;
function keepList(input=''){
 const list=(typeof input==='string'?input.split(/[,\n;]/):input).map(s=>s.trim()).filter(Boolean).sort((a,b)=>b.length-a.length);
 if(list.length>64||list.join('').length>1200)throw Error('Сократите список исключений до 64 названий.');
 return list
}
function ranges(t,keep=[],strong=false,model=false){
 const spans=[...Writing.names(t),...Writing.codes(t)],add=m=>spans.push([m.index,m.index+m[0].length]);
 for(const m of t.matchAll(literal))add(m);
 for(const m of t.matchAll(/\bO[ʼ'‘’ʻ][A-Z][a-z]{2,}/gu))add(m);
 for(const item of keep){
    for(const m of t.matchAll(new RegExp(escape(item),'giu'))){
      if(!/[\p{L}\d_]/u.test(t[m.index-1]||'')&&!/[\p{L}\d_]/u.test(t[m.index+m[0].length]||''))add(m)
    }
 }
 if(strong||model)for(const m of t.matchAll(words)){
    const w=m[0],k=lower(w);
    if(/[a-z][A-Z]/.test(w)||(strong&&(foreign.has(k)||caps(w)&&/^[-–]?\d/.test(t.slice(m.index+w.length))))||
       (model&&(/^(?:SharePoint|Shell|Siemens|Windows|Chrome|Google|Telegram|YouTube|Word|Excel|Bosch|Microsoft|IT|UZ|RU|EN|KPI|АГМК|МИСИС|AGMK|MISIS)$/.test(w))))add(m)
 }
 if(model){const m=/^\s*(?:\d{1,3}[.)]|[•–—-])\s+/.exec(t);if(m)add(m)}
 const sorted=[];
 for(const [a,b]of spans.sort((x,y)=>x[0]-y[0])){
    const end=sorted.at(-1);if(end&&a<=end[1])end[1]=Math.max(b,end[1]);else sorted.push([a,b])
 }
 return sorted
}
function unwatched(t,keep){let x='',i=0;for(const [a,b]of ranges(t,keep)){x+=t.slice(i,a)+' ';i=b}return x+t.slice(i)}
function cyrLat(t,keep=[]){
 const locks=ranges(t,keep);
 return t.replace(words,(w,start)=>{
    if(!cyr.test(w)||locks.some(([a,b])=>a<start+w.length&&b>start))return w;
    return Writing.fromCyr(w,D.UZ_CYR)
 })
}
function oldWord(w){
 const upper=caps(w);
 return w.normalize('NFC').replace(/[öğşç]/giu,k=>upper?D.OLD[k].toUpperCase():D.OLD[k])
  .replace(/([oOgG])[‘’'ʼʻ´՚ʹ′]/gu,'$1ʻ').replace(/([a-zA-Z])[‘’'ʼ´՚ʹ′](?=[a-zA-Z])/gu,'$1ʼ')
}
function alphabet(t,mode='current',keep=[]){
 const locks=ranges(t,keep,true);
 const result=t.replace(words,(w,pos)=>{
    if(cyr.test(w)||locks.some(([a,b])=>a<pos+w.length&&b>pos))return w;
    let end='';
    if(/['‘’]$/.test(w)&&/['‘“]/.test(t[pos-1]||'')){end=w.slice(-1);w=w.slice(0,-1)}
    let next=oldWord(w);
    if(mode==='cyr')next=Writing.toCyr(next);
    if(mode==='new')next=next.replace(/Oʻ|Gʻ|oʻ|gʻ|sh|ch|Sh|Ch|SH|CH/gu,k=>D.ALPH[k]);
    return next+end
 });
 return mode==='cyr'?result.replace(/(\d{4})[-‐‑]йил(?=\s|$)/giu,'$1 йил').replace(/(\d{1,2})[-‐‑](?=январ|феврал|март|апрел|май|июн|июл|август|сентябр|октябр|ноябр|декабр)/giu,'$1 '):result
}
function marks(t,keep=[]){
 const locks=ranges(t,keep,true),out=[];let offset=0,index=0;
 for(const m of t.matchAll(/oʻ|gʻ|sh|ch|[öğşçўғшч]/giu)){
   const s=m.index,e=s+m[0].length;
   if(!locks.some(([a,b])=>a<e&&b>s)){
       offset+=Array.from(t.slice(index,s)).length;index=s;out.push([offset,offset+m[0].length])
   }
 }
 return out
}
function guess(t){
 const s=unwatched(t,[]),w=Array.from(s.matchAll(words),m=>lower(oldWord(m[0]))),n=(s.match(/[а-яёқғҳў]/giu)||[]).length;
 if(n&&(n>=.55*(s.match(/[a-zöğçş]/giu)||[]).length||n>8)){
   if(/[ўқғҳ]/iu.test(s))return 'uzc';
   const a=Array.from(cyrLat(s).matchAll(words),m=>lower(m[0]));
   return !w.some(x=>ru.has(x))&&a.filter(x=>uz.has(x)).length>=2?'uzc':'ru'
 }
 let u=w.filter(x=>uz.has(x)||x.includes('ʻ')||/(?:lari|dagi|lash|ilsin|ning|moqda|larini|ilgan|ganligi|yapsiz|laklar|qiling|chiqing|aymiz|boʻladi|laydi)$/.test(x)).length;
 const e=w.filter(x=>en.has(x)).length;
 if(/[öşçğ]/iu.test(s)&&!e)u++;
 return u>e?'uz':e>u?'en':''
}
function detect(rows,force='auto'){
 const ranks={};const ls=rows.map(s=>force==='auto'?guess(s):force);
 ls.forEach((l,i)=>{if(l)ranks[l]=(ranks[l]||0)+Math.min(rows[i].length,115)});
 const main=Object.keys(ranks).sort((a,b)=>ranks[b]-ranks[a])[0]||'en';
 return {main,languages:ls.map((v,i)=>v||(['ru','uzc'].includes(main)&&lat.test(rows[i])&&!cyr.test(rows[i])?(main==='uzc'||ranks.uz?'uz':'en'):main))}
}
const month='(?:'+Object.keys(D.MONTHS_LOOKUP).sort((a,b)=>b.length-a.length).join('|')+')';
const datePattern='(?:\\d{4}[-‐‑\\s]yil\\s+\\d{1,2}[-‐‑\\s]'+month+'|\\d{1,2}\\s+'+month+'\\s+\\d{4}(?:\\s+года|\\s+г\\.(?=\\s))?|'+month+'\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}[./-]\\d{1,2}[./-]\\d{4}|\\d{4}-\\d\\d-\\d\\d)';
function dateOf(raw){
 const a=raw.match(/\d+/g).map(Number);
 if(a.length===3)return a[0]>999?a:a.reverse();
 return [Math.max(...a),D.MONTHS_LOOKUP[lower(raw.match(new RegExp(month,'iu'))[0])],Math.min(...a)]
}
function writeDate([y,m,d],lang){
 const word=D.MONTHS[lang][m-1];if(!word)return [d,m,y].join('.');
 return lang==='ru'?d+' '+word+' '+y+' года':lang==='uz'?y+'-yil '+d+'-'+word:d+' '+word+' '+y
}
const facts=t=>Array.from(t.matchAll(new RegExp(datePattern+'|\\d{1,2}:\\d\\d|\\d+(?:[.,]\\d+)?','gui')),m=>{
 const raw=m[0],kind=raw.includes(':')?'time':/^\d+(?:[.,]\d+)?$/.test(raw)?'num':'date';
 const value=kind==='time'?raw.split(':').map(Number):kind==='date'?dateOf(raw):raw.replace(',','.');
 return {start:m.index,end:m.index+raw.length,raw,kind,value,sig:kind+':'+value}
});
const factLine=t=>/\d{4}[-‐‑\s]йил/iu.test(t)?cyrLat(t):t;
const same=(x,y)=>facts(factLine(x)).map(f=>f.sig).sort().join('|')===facts(factLine(y)).map(f=>f.sig).sort().join('|');
function direction(t){
 const s=alphabet(lower(t)),m=/(\d\d?:\d\d)(?:\s+(?:на|to|oʻrniga)\s+|\s*dan\s+)(\d\d?:\d\d)/.exec(s);
 if(m)return m.slice(1);
 const b=/(\d\d?:\d\d)\s+(?:вместо|instead of)\s+(\d\d?:\d\d)/.exec(s);return b?b.slice(1).reverse():null
}
const bank={};
for(const [i,lang]of langs.entries()){
 bank[lang]=D.phrases.map(row=>{
   const keys=[],blocks=trim(row[i]).split(/(\{\w+\})/);
   const re=blocks.map((block,j)=>{
     if(!(j%2))return escape(block);
     const name=block.slice(1,-1);keys.push(name);
     return '('+(name[0]==='D'?datePattern:name[0]==='T'?'\\d\\d?:\\d\\d':name[0]==='W'?D.DAY[lang].join('|'):'\\d{1,12}')+')'
   }).join('');
   return {re:new RegExp('^'+re+'$','iu'),keys,row}
 })
}
function trim(t){return t.trim().replaceAll('ё','е').replaceAll('Ё','Е').replaceAll('–','—').replace(/\s+/g,' ')}
function memory(raw,from,to){
 if(/oʻquv namunasi\./iu.test(raw)&&raw.includes(' / ')&&/учебный пример/iu.test(raw))return to==='ru'?'Учебный пример. Все данные вымышлены.':'Oʻquv namunasi. Barcha maʼlumotlar toʻqima.';
 if(from===to)return raw;
 const suffix=raw.match(/\s*_{3,}$/u)?.[0]||'',s=trim(raw.slice(0,raw.length-suffix.length));
 for(const {re,keys,row}of bank[from]){
    const m=s.match(re);if(!m)continue;
    const fields={};
    keys.forEach((p,i)=>{
      const v=m[i+1];
      fields[p]=p[0]==='D'?writeDate(dateOf(v),to):p[0]==='W'?D.DAY[to][D.DAY[from].findIndex(x=>lower(x)===lower(v))]:v
    });
    let text=row[langs.indexOf(to)].replace(/\{(\w+)\}/g,(_,p)=>fields[p]);
    if(to==='ru'&&text.includes('компьютеров')&&fields.N){
       const n=+fields.N;
       if(n%100<11||n%100>14)text=text.replace('компьютеров',n%10===1?'компьютер':[2,3,4].includes(n%10)?'компьютера':'компьютеров')
    }
    return text+suffix
 }
 return null
}
function check(rows,force='auto',keep=[]){
 const {main,languages}=detect(rows,force),register=[],moves=[],issues=[],seen=new Set();
 rows.forEach((t,id)=>{
   const note=(type,message,fragment='',suggestion='',level='warning')=>{
     const key=[id,type,fragment].join('|');
     if(issues.length<100&&!seen.has(key)){issues.push({id,type,message,fragment,suggestion,level});seen.add(key)}
   };
   const list=facts(t),move=direction(t),rst=list.filter(f=>f.kind!=='num').map(f=>f.raw);
   if(move)moves.push([id,...move]);if(rst.length)register.push([id,rst]);
   const locks=ranges(t,keep),terms=[...t.matchAll(words)];
   const days=Object.entries(D.DAY);
   for(const f of list){
     if(f.kind==='time'&&(f.value[0]>23||f.value[1]>59))note(tr('Время','Vaqt'),tr('Недопустимое время.','Vaqt notoʻgʻri koʻrsatilgan.'),f.raw);
     if(f.kind!=='date')continue;
     const [y,m,d]=f.value,dt=new Date(Date.UTC(y,m-1,d));
     if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d){note(tr('Дата','Sana'),tr('Такой даты нет в календаре.','Taqvimda bunday sana yoʻq.'),f.raw);continue}
     const wd=(dt.getUTCDay()+6)%7;
     for(const word of terms){
        if(!((word.index>=f.end&&word.index-f.end<=5)||(f.start>=word.index+word[0].length&&f.start-word.index-word[0].length<=5)))continue;
        for(const [,names]of days){
           const i=names.findIndex(x=>lower(x)===lower(oldWord(word[0])));
           if(i>=0&&i!==wd)note(tr('Календарь','Taqvim'),tr(f.raw+' приходится на другой день недели.',f.raw+' boshqa hafta kuniga toʻgʻri keladi.'),word[0],names[wd])
        }
     }
   }
   if(/_{3,}/u.test(t))note(tr('Поле','Maydon'),tr('Оставлено незаполненное поле.','Boʻsh maydon bor.'),'','','info');
   if(/\p{L} {2,}\p{L}/u.test(t))note(tr('Пробелы','Boʻsh joy'),tr('Между словами несколько пробелов.','Soʻzlar orasida ortiqcha boʻsh joy bor.'));
   if((t.match(/\(/g)||[]).length!==(t.match(/\)/g)||[]).length||(t.match(/«/g)||[]).length!==(t.match(/»/g)||[]).length)note(tr('Знаки','Belgilar'),tr('Проверьте скобки и кавычки.','Qavs va qoʻshtirnoqlarni tekshiring.'));
   if(languages[id]==='uz'&&/[öçşğ]/iu.test(t)&&/[og][ʼʻ‘’']|sh|ch/iu.test(t))note(tr('Алфавит','Alifbo'),tr('В абзаце две редакции латиницы. Выберите одну при сохранении.','Lotin yozuvining ikki varianti aralashgan. Saqlashda birini tanlang.'));
   let prev;
   for(const w of terms){
     if(locks.some(([a,b])=>a<w.index+w[0].length&&b>w.index))continue;
     if(prev&&w[0].length>1&&lower(w[0])===lower(prev[0])&&/^\s+$/u.test(t.slice(prev.index+prev[0].length,w.index)))note(tr('Повтор','Takror'),tr('Слово повторяется подряд.','Soʻz ketma-ket takrorlangan.'),t.slice(prev.index,w.index+w[0].length),prev[0]);
     prev=w;
     if(cyr.test(w[0])&&lat.test(w[0]))note(tr('Алфавит','Alifbo'),tr('В одном слове кириллица и латиница.','Bir soʻzda kirill va lotin harflari bor.'),w[0]);
     const k=lower(oldWord(w[0]));if(!Object.hasOwn(D.COMMON_TYPO,k))continue;
     let fix=D.COMMON_TYPO[k];
     if(caps(w[0]))fix=fix.toUpperCase();else if(caps(w[0][0]))fix=fix[0].toUpperCase()+fix.slice(1);
     note(tr('Написание','Imlo'),tr('Возможная опечатка.','Ehtimol, imlo xatosi.'),w[0],fix)
   }
 });
 return {main,languages,register,moves,issues}
}
const fields=D.TERMS.map(row=>row.slice(3).map(p=>new RegExp('(?:^|[^\\p{L}])('+p.replaceAll('\\w','[\\p{L}]')+')(?![\\p{L}])','iu')));
function neg(t,lang){
 const s=lower(alphabet(t));
 if(lang==='ru')return /(?:^|\s)не(?!\p{L})(?!\s+(?:позднее|позже|ранее|раньше))|без изменений|(?:^|\s)нет(?:$|[ .,])/u.test(s);
 if(lang==='en')return /\bnot\b|n['’]t\b|\bunchanged\b|\bwithout\b|\bno\b(?!\s+later|\.)/.test(s);
 return /\bemas\b|yoʻq|madi\b|maydi\b|oʻzgarishsiz|masin\b/.test(s)
}
function compare(original,output,force,target,keep=[],mode='current'){
 const {languages}=detect(original,force),issues=[],marksMap=[];
 let different=0,verified=0;
 for(let id=0;id<original.length;id++){
    let from=languages[id],a=original[id],b=output[id];const problems=[];
    if(!same(a,b)){different++;problems.push(tr('Цифры, дата или время отличаются от исходника.','Raqam, sana yoki vaqt asl matndan farq qiladi.'))}else verified+=facts(a).length;
    for(const [l,r] of ranges(a,keep)){
       const item=a.slice(l,r).replace(/^[«“"]+|[»”",;:!?.]+$/g,'');
       if(item&&!lower(b).includes(lower(item))){problems.push(tr('Сверьте обозначение','Belgini tekshiring')+' «'+item.slice(0,54)+'».');break}
    }
    if(from==='uzc'){if(!/учебный пример/iu.test(a))a=cyrLat(a,keep);from='uz'}
    if(from==='uz')a=alphabet(a,'current',keep);
    if(target==='uz'){marksMap.push(marks(b,keep));if(mode==='cyr')b=cyrLat(b,keep);b=alphabet(b,'current',keep)}
    if(neg(a,from)!==neg(b,target))problems.push(tr('Сверьте отрицание и смысл.','Inkor va maʼnoni tekshiring.'));
    const dir=direction(a);
    if(dir&&(dir.join('-')!==direction(b)?.join('-')||/dan\s+\d{1,2}:\d{2}\s*gacha/i.test(b)))problems.push(tr('Проверьте, с какого на какое время перенесли начало.','Boshlanish vaqti qaysi vaqtdan qaysi vaqtga koʻchirilganini tekshiring.'));
    const left=unwatched(a,keep),right=unwatched(b,keep);
    if(from!==target){
      const order={en:0,ru:1,uz:2};
      for(const [idx,row]of fields.entries()){
        const m=left.match(row[order[from]]);if(!m||row[order[target]].test(right)||lower(right).includes(lower(m[1])))continue;
        problems.push(tr('Сверьте термин','Atamani tekshiring')+' «'+m[1]+'». '+tr('Возможный перевод','Tarjima varianti')+' — «'+D.TERMS[idx][order[target]]+'».');break
      }
    }
    if(target==='uz'&&/[а-яё]{3}/iu.test(right)||target==='ru'&&lat.test(right)&&!cyr.test(right)&&right.length>12)problems.push(tr('Возможно, остался непереведённый текст.','Matnning bir qismi tarjimasiz qolgan boʻlishi mumkin.'));
    if(left.length>42&&right.length<left.length*.27)problems.push(tr('Перевод намного короче исходника.','Tarjima asl matndan ancha qisqa.'));
    if(problems.length)issues.push({id,message:problems.join(' ')})
 }
 return {issues,different,verified,marks:marksMap}
}
return {check,marks,memory,compare,keepList,detect,alphabet,cyrLat,ranges,unwatched,facts,same,writeDate,guess};
})();
