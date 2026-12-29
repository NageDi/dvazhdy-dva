'use strict';
const $=id=>document.getElementById(id);
const names=['Проверка','Русский текст','Узбекский текст'],langNames={ru:'Русский',uz:'Узбекский',uzc:'Узбекский · кириллица',en:'Английский'};
const examples=[
 ['order','UZ','Приказ № 12','Список участников и таблица поручений','09_Учебный_приказ_UZ.docx'],
 ['change','UZ','Распоряжение № 5','Перенос занятия с 10:00 на 14:00','10_Учебное_распоряжение_UZ.docx'],
 ['notice','EN','Уведомление о занятии','Проверьте день недели и написание слов','Уведомление_EN.docx'],
 ['letter','RU','Письмо участникам','Найдите опечатку и повтор','Письмо_RU.docx']
];
let S=null,waiting=false,popTimer,checktimer,revision=0;
function elem(tag,cls='',txt=''){const o=document.createElement(tag);if(cls)o.className=cls;if(txt)o.textContent=txt;return o}
function icon(id){const v=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(v.namespaceURI,'use');u.setAttribute('href','#'+id);v.setAttribute('aria-hidden','true');v.append(u);return v}
function btn(cls,caption,fn){const b=elem('button',cls,caption);b.type='button';b.onclick=fn;return b}
function say(msg,error=false){clearTimeout(popTimer);$('toast').textContent=msg;$('toast').className=error?'error':'';$('toast').hidden=false;popTimer=setTimeout(()=>$('toast').hidden=true,error?8000:3700)}
function ask(title,copy,action='Продолжить'){
 return new Promise(resolve=>{
  $('offerBot').hidden=!/модел|model/i.test(title);
  const box=$('confirmBox');$('confirmTitle').textContent=title;$('confirmText').textContent=copy;$('yesConfirm').textContent=action;
  box.onclose=()=>resolve(box.returnValue==='yes');$('cancelConfirm').onclick=()=>box.close('no');$('yesConfirm').onclick=()=>box.close('yes');box.returnValue='no';box.showModal()
 })
}
function lock(on,msg='Обрабатываем документ'){
 waiting=on;$('busyText').textContent=msg;$('busy').hidden=!on;document.querySelector('main').inert=on;document.querySelector('header').inert=on
}
async function task(message,fn){
 if(waiting)return;
 clearTimeout(checktimer);clearTimeout(popTimer);$('toast').hidden=true;revision++;lock(true,message);
 try{return await fn()}catch(e){if(e.name!=='AbortError')say(e.message||'Не удалось выполнить действие.',true)}finally{lock(false);$('modelProgress').hidden=true}
}
const post=LocalWord.post;
function plural(n,a,b,c){let i=n%100;return n+' '+(i>10&&i<20?c:n%10===1?a:[2,3,4].includes(n%10)?b:c)}
function settings(){return {texts:S.texts,force:$('language').value,keep:$('terms').value,alphabet:S.abc}}
function dirty(){return S&&(S.dirty||S.ru||S.uz)}
function reset(){
 forgetReceipt();
 clearTimeout(checktimer);revision++;S=null;clearLetters();
 for(const id of ['source','findings','parallel','problems','summary','nav','fileDetails','fileName','route','scriptList','scriptNote','scriptTitle'])$(id).replaceChildren();
 $('picker').value='';$('terms').value='';$('language').value='auto';$('start').hidden=false;$('editor').hidden=true;
 $('toast').hidden=true;$('toast').textContent='';document.title='Документы · Дважды два';scrollTo(0,0)
}
async function load(file){
 if(!file)return;
 if(!/\.docx$/i.test(file.name))return say('Подходит документ Word с расширением .docx. Для .doc выберите в Word «Сохранить как».',true);
 if(!file.size||file.size>12*1024*1024)return say('Документ должен быть непустым и не больше 12 МБ.',true);
 if(dirty()&&!await ask('Сменить документ?','Несохранённые правки будут потеряны. Файлы на диске не изменятся.','Открыть другой'))return;
 await task('Проверяем документ',async()=>{
    const data=await post('open',file,true);reset();
    const original=data.rows.map(r=>r.text);
    S={file,original,texts:original.slice(),rows:data.rows,analysis:data,step:0,abc:'current',dirty:false,stale:false,tables:data.tables,extra:data.extra};
    $('fileName').textContent=file.name;$('fileName').title=file.name;
    $('editor').hidden=false;$('start').hidden=true;
    $('alphabet').querySelector('[value="current"]').checked=true;
    render()
 })
}
for(const [key,code,label,desc,file]of examples){
 const x=btn('ex','',async()=>{
    if(waiting)return;
    try{let r=await fetch('./examples/'+key+'.docx',{credentials:'omit'});if(!r.ok)throw Error();
      await load(new File([await r.blob()],file,{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}))}
    catch{say('Не удалось открыть пример. Обновите страницу или выберите свой DOCX.',true)}
 });x.dataset.example=key;
 const txt=elem('span');txt.append(elem('b','',label),elem('small','',desc));
 const arrow=icon('chevron');arrow.classList.add('go');x.append(elem('span','code '+code.toLowerCase(),code),txt,arrow);$('examples').append(x)
}
function pick(){$('picker').value='';$('picker').click()}
$('drop').onclick=pick;
$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}};
$('picker').onchange=e=>load(e.target.files[0]);$('another').onclick=pick;
for(const type of ['dragover','drop'])document.addEventListener(type,e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
$('drop').ondragenter=()=>{$('drop').classList.add('over')};
$('drop').ondragleave=e=>{if(!$('drop').contains(e.relatedTarget))$('drop').classList.remove('over')};
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');load(e.dataTransfer.files[0])};
async function home(){if(dirty()&&!(await ask('Закрыть документ?','Сначала скачайте результат, если хотите сохранить изменения.','Закрыть документ')))return;reset()}
$('home').href=returnTo;$('backSite').href=returnTo;
$('home').onclick=e=>{if(S){e.preventDefault();home()}};
$('backSite').onclick=async e=>{if(dirty()){e.preventDefault();if(await ask('Закрыть документ?','Сначала скачайте результат, если хотите сохранить изменения.','Закрыть документ'))location.href=returnTo}};
$('about').onclick=$('foothelp').onclick=()=>$('helpbox').showModal();
$('closehelp').onclick=()=>$('helpbox').close();
function details(){
 const a=S.analysis,langs=[...new Set(a.languages.filter((l,i)=>S.rows[i].kind==='body'))];
 const main=langs.length>1?'Языки: '+langs.map(x=>x.toUpperCase()).join(' · '):langNames[langs[0]||a.main];
 const t=[main,plural(S.rows.length,'фрагмент','фрагмента','фрагментов')];if(S.tables)t.push(plural(S.tables,'таблица','таблицы','таблиц'));
 $('fileDetails').textContent=t.join('   ·   ')
}
function controls(){
 const stage=S.step;
 $('nav').replaceChildren();
 names.forEach((v,i)=>{
  const b=btn(i===stage?'active':i<stage?'past':'','',()=>go(i));
  const n=elem('i');if(i<stage)n.append(icon('check'));else n.textContent=i+1;
  b.append(n,elem('span','',v));b.disabled=i>stage&&!((i===1&&S.ru)||(i===2&&S.uz));
  if(i===stage)b.setAttribute('aria-current','step');$('nav').append(b);if(i<2)$('nav').append(icon('chevron'))
 });
 const allRu=S.analysis.languages.every(l=>l==='ru');
 let text=stage===0?(allRu&&!S.stale?'К русскому тексту':'Перевести на русский'):stage===1?'Подготовить узбекский текст':'Скачать Word';
 for(const id of ['primary','continue']){
    const b=$(id);b.replaceChildren();
    if(stage===2)b.append(icon('down'));
    b.append(document.createTextNode(text));
    if(stage!==2)b.append(icon('next'))
 }
 $('previous').textContent=['Закрыть документ','К проверке','К русскому тексту'][stage];
 $('preflight').hidden=stage!==0;$('translation').hidden=stage===0;$('alphabet').hidden=stage!==2;$('scriptReview').hidden=stage!==2;$('scriptNote').hidden=stage!==2;
 if(stage===2)$('alphabet').querySelector('[value="'+S.abc+'"]').checked=true;
 $('revert').disabled=!S.dirty
}
function jump(i,block='src'){
 let node=$(block+i);if(!node)return;
 node.scrollIntoView({behavior:'smooth',block:'center'});node.focus({preventScroll:true});node.classList.remove('flash');void node.offsetHeight;node.classList.add('flash')
}
function editnode(row,text,target,lang){
 const source=target==='src';const cell=elem('div',(source?'textrow':'piece')+' ed'+(row.head?' heading':'')+(source&&row.align==='center'?' center':''),text);
 cell.id=target+row.id;try{cell.contentEditable='plaintext-only'}catch{cell.contentEditable='true'}
 cell.addEventListener('paste',e=>{if(cell.contentEditable==='true'){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}});cell.setAttribute('role','textbox');
 cell.setAttribute('aria-label',(source?'Исходник':target==='ru'?'Русский перевод':'Узбекский текст')+', фрагмент '+(row.id+1));
 cell.lang=lang==='uzc'?'uz':lang;cell.spellcheck=false;cell.autocapitalize='off';
 cell.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cell.blur()}};
 cell.oninput=()=>{
    const clean=cell.textContent.replace(/[\n\r\t]+/g,' ').trim();
    const list=source?S.texts:S[target].texts;
    if(list[row.id]===clean)return;
    list[row.id]=clean;forgetReceipt();
    if(source)invalidate();
    else{
        if(target==='ru')S.uz=null;
        else{clearLetters();$('letterNote').hidden=true}
        S[target].edited=true;S[target].warnings[row.id]=[];controls();queueCompare()
    }
 };
 return cell
}
const kindNames={header:'Верхний колонтитул',footer:'Нижний колонтитул',note:'Сноска'};
function sources(){
 $('source').replaceChildren();let kind,tb,table,tr,td,lastR,lastC;
 for(const row of S.rows){
    if(row.kind!==kind){kind=row.kind;if(kindNames[kind])$('source').append(elem('div','labelstrip',kindNames[kind]))}
    const cell=editnode(row,S.texts[row.id],'src',S.analysis.languages[row.id]);
    if(!row.table){tb=null;$('source').append(cell);continue}
    if(row.table!==tb){table=elem('table');tb=row.table;$('source').append(table);lastR=lastC=null}
    if(row.row!==lastR){tr=elem('tr');table.append(tr);lastR=row.row;lastC=null}
    if(row.col!==lastC){td=elem('td');tr.append(td);lastC=row.col}td.append(cell)
 }
}
function overview(){
 const out=$('findings');out.replaceChildren();
 const a=S.analysis,alerts=a.issues.filter(v=>v.level!=='info');
 if(S.stale)out.append(elem('div','pending','Текст или настройки изменены. Повторите проверку.'));
 const title=elem('div','status'+(alerts.length?' orange':''));title.append(icon(alerts.length?'warn':'check'),elem('span','',alerts.length?'Проверьте '+plural(alerts.length,'место','места','мест'):'Явных ошибок не найдено'));out.append(title);
 out.append(elem('p','desc',alerts.length?'Нажмите на подсказку, чтобы перейти к строке.':'Сверьте имена и смысл документа. Текст слева можно исправить.'));
 for(const v of S.rows)$('src'+v.id)?.classList.toggle('attention',alerts.some(q=>q.id===v.id));
 for(const item of a.issues){
    const jumpTo=()=>jump(item.id);const note=elem('div','issue');
    const head=btn('issuehead','',jumpTo);head.append(icon(item.level==='info'?'help':'warn'),elem('span','',item.type+' · '+(item.id+1)));note.append(head);
    note.append(elem('p','',item.message));if(item.fragment)note.append(btn('flink',item.fragment,jumpTo));
    if(item.suggestion){
        const b=btn('plain fix','',async()=>{
            const idx=item.id;
            if(!S.texts[idx].includes(item.fragment))return review();
            S.texts[idx]=S.texts[idx].replace(item.fragment,()=>item.suggestion);invalidate();await review();
            if(S)$('src'+idx)?.classList.add('flash')
        });
        b.append(icon('edit'),elem('span','','Исправить на «'+item.suggestion+'»'));note.append(b)
    }
    out.append(note)
 }
 if(a.register.length||a.moves.length){
    const paper=elem('div','glance');paper.append(elem('h3','','Даты и время'));
    for(const [i,old,start]of a.moves.slice(0,4)){
        const b=btn('stat','',()=>jump(i));b.append(elem('span','','Перенос'),document.createTextNode(old),icon('next'),document.createTextNode(start));paper.append(b)
    }
    for(const [i,vals] of a.register.slice(0,12)){
        const r=S.rows[i],cap=r.table?'Таблица '+r.table+' · строка '+r.row:'Фрагмент '+(i+1);
        const b=btn('datajump','',()=>jump(i));b.append(elem('span','',cap),elem('b','',vals.join(' · ')));paper.append(b)
    }
    out.append(paper)
 }
 if(S.extra.includes('comments'))out.append(elem('p','desc','В документе есть примечания. Они останутся в файле без перевода.'));
 if(S.extra.includes('images'))out.append(elem('p','desc','Изображения сохранятся в Word. Текст внутри них не проверяется.'));
 out.append(elem('p','desc','Исходный файл не меняется. Правки действуют только в этой вкладке.'))
}
function invalidate(){
 forgetReceipt();
 if(S.ru||S.uz)$('parallel').replaceChildren();
 S.stale=true;S.dirty=true;S.ru=null;S.uz=null;revision++;controls();overview()
}
$('terms').oninput=()=>{if(S)invalidate()};
$('language').onchange=()=>{invalidate();review()};
$('review').onclick=review;
$('revert').onclick=async()=>{
 if(!await ask('Вернуть исходный текст?','Исправления и подготовленные переводы этой копии будут сброшены.','Вернуть'))return;
 S.texts=S.original.slice();S.dirty=false;S.stale=true;S.ru=null;S.uz=null;$('language').value='auto';$('terms').value='';sources();await review()
}
async function runReview(){
 const a=await post('check',settings());S.analysis=a;S.stale=false;
 sources();details();controls();overview()
}
async function review(){await task('Сверяем текст',runReview)}

function clearLetters(){
 if(window.CSS?.highlights)CSS.highlights.delete('uzletters')
}
function showLetters(obj){
 clearLetters();
 const caption=$('letterNote');caption.hidden=true;
 if(S.step!==2||!window.CSS?.highlights||!window.Highlight||!obj.marks)return;
 const color=new Highlight();
 for(const [idx,marks]of obj.marks.entries()){
   const cell=$('uz'+idx),s=cell?.textContent;
   if(!cell||!marks.length||cell.childNodes.length!==1||cell.firstChild.nodeType!==Node.TEXT_NODE||s!==obj.texts[idx])continue;
   const offsets=[0];for(const c of s)offsets.push(offsets[offsets.length-1]+c.length);
   for(const [a,b]of marks){
     if(a<0||b>=offsets.length||b<=a)continue;
     const range=new Range();range.setStart(cell.firstChild,offsets[a]);range.setEnd(cell.firstChild,offsets[b]);color.add(range)
   }
 }
 if(color.size){CSS.highlights.set('uzletters',color);caption.hidden=false}
}
function compare(){
 const uz=S.step===2,obj=uz?S.uz:S.ru,other=uz?S.ru.texts:S.texts,view=$('parallel');view.replaceChildren();
 $('leftTitle').textContent=uz?'Русский текст':'Исходный текст';$('rightTitle').textContent=uz?'Узбекский текст':'Русский текст';
 for(const row of S.rows){
    const i=row.id,li=elem('div','duo');li.id='duo'+i;
    const left=elem('div'),right=elem('div'),tag=row.table?'Таблица '+row.table+' · '+row.row+'.'+row.col:kindNames[row.kind];
    if(tag){left.append(elem('small','',tag));right.append(elem('small','',tag))}
    left.append(elem('span','mobilelabel',$('leftTitle').textContent));
    right.append(elem('span','mobilelabel',$('rightTitle').textContent));
    const src=elem('div','piece'+(row.head?' heading':''),other[i]);
    left.append(src);right.append(editnode(row,obj.texts[i],uz?'uz':'ru',uz?'uz':'ru'));li.append(left,right);view.append(li)
 }
 const methods={memory:'Словарь практикума',original:'Сохранён оригинал',model:'Модель на устройстве',via:'Через английский',keep:'Без перевода'};
 const counts=new Map();for(const route of obj.methods)counts.set(route,(counts.get(route)||0)+1);
 $('route').textContent=[...counts].map(([n,c])=>methods[n]+' — '+c).join('  ·  ');
 report(obj)
}
function issuesOf(obj){
 const issues=[...obj.issues];
 obj.warnings.forEach((list,id)=>{if(list.length)issues.push({id,message:list.join(' ')})});
 return issues
}
function selectedVersionNote(){
 const u=document.documentElement.lang.startsWith('uz'),box=$('scriptNote');
 if(S?.step!==2){box.hidden=true;return}
 box.hidden=false;
 const soon=new Date()<new Date('2027-04-22T00:00:00+05:00');
 const label=S.abc==='new'&&soon?(u?'Oʻquv nusxasi. Yangi alifbo 2027-yil 22-apreldan kuchga kiradi. ':'Учебная версия. Новая латиница вступает в силу 22 апреля 2027 года. '):'';
 box.textContent=label+(u?'Bitta Word fayli yuklanadi. Matnni ona tili oʻzbekcha boʻlgan mutaxassis tekshirishi kerak.':'Скачается один файл Word. Узбекский текст требует вычитки носителем языка.')
}
function scriptReview(obj){
 const d=$('scriptReview'),list=$('scriptList'),u=document.documentElement.lang.startsWith('uz');
 selectedVersionNote();list.replaceChildren();
 d.hidden=S?.step!==2;if(d.hidden)return;
 const keep=$('terms').value.split(/[,\n;]/).map(s=>s.trim()).filter(Boolean),known=typeof Dictionary==='undefined'?[]:Dictionary.UZ;
 const foreign=typeof Dictionary==='undefined'?['Word','Excel','Chrome','Telegram','SharePoint','Bosch','Shell','ChatGPT','Microsoft','Google','Windows','Photoshop']:Dictionary.FOREIGN.concat(Dictionary.TOOLS);
 const items=Writing.review(obj.texts,{keep,foreign,known});
 const extra=Writing.review(S.texts.map((v,i)=>['uz','uzc'].includes(S.analysis.languages[i])?v:''),{keep,foreign,known});
 const seen=new Set(items.map(v=>v.type+' '+v.word));
 for(const v of extra)if(!seen.has(v.type+' '+v.word)&&(v.type<3||S.abc==='cyr'&&v.type===7||S.analysis.languages[v.id]==='uzc'))items.push(v);
 d.hidden=!items.length;
 $('scriptTitle').textContent=(u?'Qoʻlda tekshiring':'Сверить вручную')+' · '+items.length;
 if(!items.length)return;
 list.append(elem('p','',u?'Soʻzni bosing va asl matn bilan solishtiring. Tuzatish faqat tanlangan yozuvda saqlanadi.':'Нажмите на слово и сверьте его с исходником. Правка останется в выбранном варианте. Чтобы сохранить написание во всех трёх, укажите слово на первом шаге.'));
 const groups=new Map();
 for(const {id,type,word} of items){
    if(!groups.has(type)){
       const block=elem('div','scriptGroup');
       block.append(elem('strong','',Writing.reasons[type][u?1:0]));list.append(block);groups.set(type,block)
    }
    groups.get(type).append(btn('scriptToken',word+' · '+(id+1),()=>jump(id,'uz')))
 }
}
async function scriptTexts(mode){
 const variants=S.uz.variants;
 if(variants[mode])return variants[mode].slice();
 const a=await post('alphabet',{...settings(),alphabet:mode,texts:variants.current});
 if(mode==='cyr'){
   for(const [i,v] of S.texts.entries()){
      if(S.analysis.languages[i]==='uzc'&&S.ru.texts[i]===S.initial[i]&&!/учебный пример/iu.test(v))a.texts[i]=v
   }
 }
 return a.texts
}
async function beginScripts(){
 const t=await post('uz',{...settings(),alphabet:'current',russian:S.ru.texts,initial:S.initial});
 S.uz=t;t.variants={current:t.texts.slice()};
 if(S.abc!=='current'){
   t.texts=await scriptTexts(S.abc);
   Object.assign(t,await post('compare',{...settings(),texts:S.original,output:t.texts,target:'uz'}))
 }
 S.step=2;render()
}
function report(obj){
 scriptReview(obj);showLetters(obj);
 const issues=issuesOf(obj),unique=new Set(issues.map(x=>x.id)),bar=$('summary'),problems=$('problems');
 bar.replaceChildren();bar.className='summary'+(issues.length?' caution':'');bar.append(icon(issues.length?'warn':'check'));problems.replaceChildren();problems.hidden=true;
 const words=issues.length?'Сверьте '+plural(unique.size,'фрагмент','фрагмента','фрагментов')+' с исходником.':obj.verified?'Даты, время и числа совпадают с исходником. Проверьте имена и смысл.':'Сопоставьте текст с оригиналом. Справа можно внести правки.';
 bar.append(elem('span','',words));
 if(issues.length){
  const toggle=btn('','Показать замечания',()=>{problems.hidden=!problems.hidden;toggle.textContent=problems.hidden?'Показать замечания':'Скрыть замечания'});bar.append(toggle);
  for(const it of issues)problems.append(btn('',(it.id+1)+'. '+it.message,()=>jump(it.id,S.step===1?'ru':'uz')))
 }
 for(const r of S.rows)$('duo'+r.id)?.classList.toggle('issueRow',unique.has(r.id))
}
function queueCompare(){
 clearTimeout(checktimer);const tag=++revision,which=S.step===1?'ru':'uz';
 $('summary').className='summary neutral';$('summary').textContent='Проверяем внесённые изменения…';$('problems').hidden=true;
 checktimer=setTimeout(async()=>{
    try{const result=await post('compare',{...settings(),texts:S.original,target:which,output:S[which].texts});
        if(S&&revision===tag){Object.assign(S[which],result);report(S[which])}}
    catch(e){if(revision===tag)$('summary').textContent=e.message}
 },450)
}
function render(){
 details();controls();
 if(!S.step){clearLetters();sources();overview()}else compare();
 $('abcNotice').textContent=''
 window.scrollTo({top:0,behavior:'instant'})
}
function go(stage){
 if(!S||stage===S.step||stage===1&&!S.ru||stage===2&&!S.uz||waiting)return;
 clearTimeout(checktimer);clearTimeout(popTimer);$('toast').hidden=true;forgetReceipt();revision++;S.step=stage;render()
}
$('previous').onclick=()=>S.step?go(S.step-1):home();
$('copy').onclick=async()=>{
 const texts=(S.step===1?S.ru:S.uz).texts.join('\n\n');
 try{await navigator.clipboard.writeText(texts);say('Текст скопирован.')}catch{say('Браузер не разрешил копирование. Выделите текст вручную.',true)}
};
function updateAlphabet(mode){
 if(!S||!S.uz||S.abc===mode)return;
 task('Проверяем написание слов',async()=>{
    const previous=S.abc;forgetReceipt();
    try{
      clearTimeout(checktimer);revision++;
      S.uz.variants[previous]=S.uz.texts.slice();
      const a={texts:await scriptTexts(mode)};
      const c=await post('compare',{...settings(),texts:S.original,alphabet:mode,output:a.texts,target:'uz'});
      S.abc=mode;S.uz.texts=a.texts;Object.assign(S.uz,c);compare();controls();
      $('abcNotice').textContent=mode==='cyr'?'Выбрана кириллица.':mode==='new'?'Выбрана редакция с 22 апреля 2027 года.':'Выбрана действующая латиница.'
    } catch(e){$('alphabet').querySelector('[value="'+previous+'"]').checked=true;throw e}
 })
}
$('alphabet').onchange=e=>{if(e.target.name==='abc')updateAlphabet(e.target.value)};
async function advance(){
 if(!S||waiting)return;
 if(!S.step){
    if(S.ru&&!S.stale){go(1);return}
    await task('Готовим русский текст',async()=>{
        if(S.stale)await runReview();
        S.ru=await post('ru',settings());S.initial=S.ru.texts.slice();S.uz=null;S.step=1;render()
    })
 }else if(S.step===1){
    if(S.uz){go(2);return}
    await task('Готовим узбекский текст',async()=>{
        const c=await post('compare',{...settings(),texts:S.original,target:'ru',output:S.ru.texts});
        Object.assign(S.ru,c);
        if(c.different&&!await ask('Изменились числа или даты','В русском тексте есть расхождения с исходником. Вернитесь к проверке или продолжите с вашими правками.','Использовать правки')){report(S.ru);return}
        await beginScripts()
    })
 }else await download()
}
$('primary').onclick=$('continue').onclick=advance;
async function download(){
 await task('Сохраняем выбранный вариант Word',async()=>{
   const a=S.abc==='cyr'?{texts:S.uz.texts}:await post('alphabet',{...settings(),texts:S.uz.texts});
   S.uz.texts=a.texts;
   const checked=await post('compare',{...settings(),texts:S.original,target:'uz',output:S.uz.texts});Object.assign(S.uz,checked);compare();
   let confirmed=false;
   if(issuesOf(S.uz).length){
      const question=checked.different?'Даты, время или числа отличаются от оригинала. Скачайте черновик только после сверки.':'Есть фрагменты для ручной проверки. Можно вернуться к тексту или сохранить текущую копию как черновик.';
      confirmed=await ask('Остались замечания',question,'Скачать черновик');if(!confirmed){$('problems').hidden=false;return}
   }
   const blob=await post('word',{...settings(),texts:S.original,output:S.uz.texts,confirmed,file:S.file});
   const uzUI=docRoot.lang.startsWith('uz');
   const label=S.abc==='cyr'?(uzUI?'kirill':'кириллица'):S.abc==='current'?(uzUI?'amaldagi':'действующая'):(uzUI?'yangi':'новая');
   const name=S.file.name.replace(/\.docx$/i,'').slice(0,100)+'_UZ_'+label+(S.abc==='new'&&new Date()<new Date('2027-04-22T00:00:00+05:00')?(uzUI?'_namuna':'_учебная'):'')+(confirmed?(uzUI?'_qoralama':'_черновик'):'')+'.docx';
   showReceipt(blob,name);
 })
}

let receiptUrl=null;
function forgetReceipt(){
 if(receiptUrl)URL.revokeObjectURL(receiptUrl);
 receiptUrl=null;$('resultName').textContent='';$('saveAgain').removeAttribute('href');$('saveAgain').removeAttribute('download');
 $('receipt').hidden=true;$('shareDoc').hidden=true;$('shareDoc').onclick=null
}
function showReceipt(blob,name){
 forgetReceipt();const save=$('saveAgain'),file=new File([blob],name,{type:blob.type});
 receiptUrl=URL.createObjectURL(blob);save.href=receiptUrl;save.download=name;
 $('resultName').textContent=name;$('receipt').hidden=false;
 try{if(navigator.canShare?.({files:[file]})){
   $('shareDoc').hidden=false;
   $('shareDoc').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')say('Сохраните документ по ссылке.',true)}}
 }}catch{}
 save.click();$('receipt').scrollIntoView({block:'center',behavior:'instant'})
}
function repaintPrefs(){
 const isUz=docRoot.lang.startsWith('uz'),dark=docRoot.dataset.theme==='dark';
 $('rulang').setAttribute('aria-pressed',String(!isUz));$('uzlang').setAttribute('aria-pressed',String(isUz));
 $('brandMark').src=dark?'darkMark.svg':'lightMark.svg';
 $('theme').setAttribute('aria-pressed',String(dark));
 document.querySelectorAll('a.tg').forEach(a=>a.href='https://t.me/kpi_agmk_bot?start=word_'+(isUz?'uz':'ru'));
 document.title=isUz?'Word hujjatini tekshirish va tarjima qilish · Ikki karra ikki':'Проверка и перевод Word · Дважды два';
 renderLanguage();if(S&&S.step===2)scriptReview(S.uz)
}
function changeLang(lang){
 if(docRoot.lang===lang||waiting)return;
 docRoot.lang=lang;savePref('dva.word.lang',lang);
 if(S){
   const keep=Proof.keepList($('terms').value);
   S.analysis=Proof.check(S.texts,$('language').value,keep);
   for(const id of ['ru','uz'])if(S[id])Object.assign(S[id],Proof.compare(S.texts,S[id].texts,$('language').value,id,keep));
   render()
 }
 repaintPrefs()
}
$('rulang').onclick=()=>changeLang('ru');$('uzlang').onclick=()=>changeLang('uz-Latn');
$('theme').onclick=()=>{docRoot.dataset.theme=docRoot.dataset.theme==='dark'?'light':'dark';savePref('dva.word.theme',docRoot.dataset.theme);repaintPrefs()};
repaintPrefs();
