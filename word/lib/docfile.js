'use strict';
// Read a Word package in memory. No fetch, upload or DOM insertion of document XML.
const DocFile=(()=>{
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',XML='http://www.w3.org/XML/1998/namespace',DS='application/vnd.openxmlformats-officedocument.wordprocessingml.document',encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const err=m=>{throw Error(m)},q=(p,n)=>Array.from(p.getElementsByTagNameNS(W,n)),val=(n,k='val')=>n?.getAttributeNS(W,k)||'';
 function up(el,name){for(let t=el.parentNode;t;t=t.parentNode)if(t.namespaceURI===W&&t.localName===name)return t;return null}
 function parse(bytes){
   const s=decoder.decode(bytes);
   if(/<!\s*(?:DOCTYPE|ENTITY)|<\?xml-stylesheet/i.test(s))err('Для обработки нужен DOCX без внешних описаний и таблиц стилей.');
   const d=new DOMParser().parseFromString(s,'application/xml');
   if(d.doctype||d.getElementsByTagName('parsererror').length)err('Повреждена структура Word. Сохраните новую копию DOCX.');
   return d
 }
 function unpack(bytes){
   if(bytes.length>12582912||!bytes.length)err('Выберите документ DOCX до 12 МБ.');
   const seen=new Set();let total=0;
   const entries=fflate.unzipSync(bytes,{filter(f){
     const n=f.name.toLowerCase();total+=f.originalSize;
     if(!Number.isInteger(f.originalSize)||!Number.isFinite(total)||seen.size>=1200||total>55000000||f.originalSize>20000000)err('Документ слишком велик после распаковки. Выберите небольшую часть.');
     if(seen.has(n)||/\\|:|^\/|(?:^|\/)(?:\.\.|__proto__|constructor|prototype)(?:\/|$)/.test(n)||![0,8].includes(f.compression))err('Файл повреждён или защищён.');
     if(/vbaproject|vbadata|\/(?:embeddings|activex)\/|_xmlsignatures\/|\.(?:exe|bat|cmd|js|dll|vbs|com)$/.test(n)||n.endsWith('.bin')&&!/^word\/printersettings\/printersettings\d+\.bin$/.test(n))err('Откройте обычный DOCX без макросов, вложенных объектов и цифровых подписей.');
     seen.add(n);return true
   }});
   if(!entries['word/document.xml']||!entries['[Content_Types].xml']||!entries['_rels/.rels'])err('Это не документ Word. Нужен файл .docx.');
   const types=decoder.decode(entries['[Content_Types].xml']);
   if(/macroenabled|vbaproject/i.test(types)||!types.includes('wordprocessingml.document.main+xml'))err('Нужен обычный документ DOCX без макросов.');
   parse(entries['[Content_Types].xml']);
   for(const [path,bytes] of Object.entries(entries))if(/\.rels$/i.test(path)){
     for(const link of Array.from(parse(bytes).documentElement.children)){
       const kind=(link.getAttribute('Type')||'').split('/').at(-1).toLowerCase(),target=link.getAttribute('Target')||'';
       if(['afchunk','oleobject','attachedtemplate','vbaproject','package','control','externallink'].includes(kind)||
          (/^external$/i.test(link.getAttribute('TargetMode')||'')&&!(kind==='hyperlink'&&/^(https?:\/\/|tel:|mailto:)/i.test(target))))err('В документе есть подключённые файлы. Выберите копию без внешних объектов.')
     }
   }
   return entries
 }
 function inspect(bytes){
    let entries;
    try{entries=unpack(bytes)}catch(e){if(/[А-ЯЁ]/u.test(e.message))throw e;err('Не удалось открыть документ. Проверьте, что это DOCX без пароля.')}
    const rows=[],links=[],parts={},extra=new Set();
    let tables=0,chars=0;
    const paths=Object.keys(entries).filter(n=>/^word\/(document|header\d+|footer\d+|footnotes|endnotes)\.xml$/.test(n)).sort();
    if(entries['word/comments.xml'])extra.add('comments');
    for(const path of paths){
       const d=parts[path]=parse(entries[path]),root=d.documentElement;
       if(root.namespaceURI!==W)err('Пересохраните в обычном формате Word (.docx).');
       if(['ins','del','moveTo','moveFrom'].some(t=>q(root,t).length))err('В отдельной копии примите или отклоните исправления Word и откройте её ещё раз.');
       if(q(root,'drawing').length||q(root,'pict').length)extra.add('images');
       const fields=q(root,'instrText').map(n=>n.textContent).join('')+' '+q(root,'fldSimple').map(n=>val(n,'instr')).join(' ');
       if(/\b(?:DDE|DDEAUTO|INCLUDETEXT|INCLUDEPICTURE|LINK|DATABASE|MACROBUTTON|RD)\b/i.test(fields)||q(root,'altChunk').length)err('Замените внешние поля в копии на обычный текст.');
       const tableMap=new Map(),coords=new Map();
       for(const table of q(root,'tbl')){
          tableMap.set(table,++tables);
          const trs=q(table,'tr').filter(n=>up(n,'tbl')===table);
          trs.forEach((tr,ri)=>q(tr,'tc').filter(n=>up(n,'tr')===tr).forEach((tc,ci)=>coords.set(tc,[ri+1,ci+1])))
       }
       const kind=path.includes('document')?'body':path.includes('header')?'header':path.includes('footer')?'footer':'note';
       let fieldsOpen=0;
       for(const p of q(root,'p')){
          const table=tableMap.get(up(p,'tbl'))||0,[row,col]=coords.get(up(p,'tc'))||[0,0];
          const align=val(q(p,'jc')[0])==='center'?'center':'left',heading=/title|heading|заголовок/i.test(val(q(p,'pStyle')[0]));
          const groups=[];let nodes=[];
          const cut=()=>{if(nodes.length)groups.push(nodes);nodes=[]};
          for(const node of q(p,'*')){
            const tag=node.localName;
            if(!/^(?:t|fldChar|instrText|tab|br|cr|sym|noBreakHyphen)$/.test(tag)||up(node,'p')!==p)continue;
            if(tag==='fldChar'){
              const type=val(node,'fldCharType');
              if(type==='begin')fieldsOpen++;else if(type==='end')fieldsOpen=Math.max(0,fieldsOpen-1)
            }
            if(tag!=='t'||fieldsOpen||up(node,'fldSimple')){cut();continue}
            if(up(node,'r'))nodes.push(node)
          }
          cut();
          for(const batch of groups){
             const text=batch.map(n=>n.textContent).join('').trim();
             if(!/[\p{L}\p{N}]/u.test(text))continue;
             chars+=text.length;
             if(text.length>8000||chars>50000||rows.length>=650)err('Нужно до 50 000 знаков, 650 фрагментов и 8 000 знаков в абзаце. Разделите документ.');
             const bold=text.length<120&&groups.length===1&&q(p,'b').some(n=>!/^(?:0|false|off)$/.test(val(n)));
             const head=heading||bold||(text.length<95&&text===text.toUpperCase()&&/\p{L}/u.test(text));
             rows.push({id:rows.length,text,kind,table,row,col,head,align});links.push({path,nodes:batch})
          }
       }
    }
    if(!rows.some(r=>r.kind==='body'&&/\p{L}/u.test(r.text)))err('Не найден печатный текст. Для скана сначала нужно распознать текст.');
    return {rows,tables,extra:[...extra],links,parts,entries}
 }
 function replace(nodes,value){
    const chunks=nodes.map(n=>n.textContent),orig=chunks.join('');
    if(orig.trim()===value)return;
    if(!value||value.length>15000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(value))err('Проверьте отредактированные абзацы.');
    const text=orig.match(/^\s*/u)[0]+value+orig.match(/\s*$/u)[0];
    // Keep formatting runs around common tokens, including dates and data codes.
    let out=nodes.map(()=>''),map=[];
    for(let i=0;i<chunks.length;i++)for(let j=0;j<chunks[i].length;j++)map.push(i);
    function bind(a,b,x,y){
       if(x>=y)return;
       let ix=map[Math.min(a,map.length-1)],best=-1;
       for(let k=a;k<b;){
          const j=map[k];let l=k+1;while(l<b&&map[l]===j)l++;
          if(l-k>best){ix=j;best=l-k}k=l
       }
       out[ix]+=text.slice(x,y)
    }
    let a=0,x=0;
    if(nodes.length>1&&orig.length<=3500){
       for(const c of orig.matchAll(/https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+|\d{1,2}:\d\d|\d+(?:[,.]\d+)?|[\p{L}ʻʼ]{3,}|_{3,}/gu)){
          const pos=text.indexOf(c[0],x);
          if(pos===-1)continue;
          bind(a,c.index,x,pos);bind(c.index,c.index+c[0].length,pos,pos+c[0].length);
          a=c.index+c[0].length;x=pos+c[0].length
       }
    }
    bind(a,orig.length,x,text.length);
    if(out.join('')!==text)out=nodes.map((n,i)=>i?'':text);
    nodes.forEach((n,i)=>{
       n.textContent=out[i];if(/^\s|\s$/u.test(out[i]))n.setAttributeNS(XML,'xml:space','preserve');
       const lang=q(up(n,'r'),'lang')[0];if(lang)lang.setAttributeNS(W,'w:val','uz-Latn-UZ')
    })
 }
 async function open(file){const {rows,tables,extra}=inspect(new Uint8Array(await file.arrayBuffer()));return {rows,tables,extra}}
 async function save(file,values){
    const doc=inspect(new Uint8Array(await file.arrayBuffer()));
    if(values.length!==doc.rows.length)err('Изменилось число абзацев. Загрузите исходник заново.');
    for(const [i,link]of doc.links.entries())replace(link.nodes,values[i]);
    const writer=new XMLSerializer();
    for(const [part,xml]of Object.entries(doc.parts))doc.entries[part]=encoder.encode(writer.serializeToString(xml));
    const out=fflate.zipSync(doc.entries,{level:5});
    const saved=inspect(out);
    if(saved.tables!==doc.tables||saved.rows.length!==values.length||saved.rows.some((r,i)=>r.text!==values[i]))err('При проверке сохранённого файла обнаружено несовпадение. Используйте простой документ без сложных полей.');
    return new Blob([out],{type:DS})
 }
 return {open,save}
})();
