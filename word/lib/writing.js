'use strict';
// All replacements are per word. A selected spelling never changes mail, identifiers or explicit exclusions.
const Writing=(()=>{
 const R={"latin":{"a":"а","b":"б","d":"д","e":"е","f":"ф","g":"г","h":"ҳ","i":"и","j":"ж","k":"к","l":"л","m":"м","n":"н","o":"о","p":"п","q":"қ","r":"р","s":"с","t":"т","u":"у","v":"в","x":"х","y":"й","z":"з","ʼ":"ъ","ʻ":"ъ","'":"ъ"},"pairs":{"oʻ":"ў","gʻ":"ғ","ch":"ч","sh":"ш","ya":"я","yo":"ё","yu":"ю","ye":"е"},"special":{"kompyuter":"компьютер","komputer":"компьютер","proyektor":"проектор","proekt":"проект","obyekt":"объект","subyekt":"субъект","inyeksiya":"инъекция","konferensiya":"конференция","aksiya":"акция","avtomatizatsiya":"автоматизация","stansiya":"станция","sement":"цемент","sex":"цех","sirkul":"циркул","sikl":"цикл","sentr":"центр","kalsiy":"кальций","funksiya":"функция","sentabr":"сентябр","sentyabr":"сентябр","oktabr":"октябр","oktyabr":"октябр","noyabr":"ноябр","dekabr":"декабр","yanvar":"январ","fevral":"феврал","reyestr":"реестр","poyezd":"поезд","budjet":"бюджет","byudjet":"бюджет","albom":"альбом","masʼul":"масъул","eʼlon":"эълон","iyun":"июн","iyul":"июл","aprel":"апрел","tayyor":"тайёр","taʼlim":"таълим","obyektiv":"объектив","tsikl":"цикл","koeffitsiyent":"коэффициент","seksiya":"секция","may":"май"},"months":["yanvar","fevral","aprel","iyun","iyul","sentabr","sentyabr","oktabr","oktyabr","noyabr","dekabr"],"inverse":{"компьютер":"kompyuter","объект":"obyekt","субъект":"subyekt","проектор":"proyektor","октябр":"oktabr","сентябр":"sentabr","инъекция":"inyeksiya","конференция":"konferensiya","акция":"aksiya","поезд":"poyezd","коэффициент":"koeffitsiyent","реестр":"reyestr","бюджет":"budjet","цех":"sex","функция":"funksiya","станция":"stansiya","кальций":"kalsiy"},"title":["eʼlon","oʻquv","hujjatlar","hujjatlarni","xodimlarning","direktor","markazi","buyruq","farmoyish","topshiriq","masʼul","muddat","ishtirokchilar","oʻzbekiston","mashgʻulot","mashgʻuloti","axborot","iltimos","siz","hurmatli","barcha","yigʻilish","oʻtkazish","tekshirish","joy","vaqt","mashina","hujjat","kafedra","xizmat","ombor","oʻqituvchi","bajarilsin","tashkilot","hisobot","oʻzgartirish","oʻtkazilsin","shartnoma","tasdiqlansin","bosh","ish","ishlab","boshqarma","uskuna","tayyorlash","har","elektr","shaxs","tizim","xona","mashqlar","belgilansin","qabul","jarayon","tashkent","toshkent","olmaliq","namuna","toʻgʻrisida"],"reasons":[["Имена и фамилии","Ism va familiyalar"],["Коды, номера и адреса","Kodlar, raqamlar va manzillar"],["Названия и иностранные слова","Nomlar va chet soʻzlar"],["Е или Э","Е yoki Э"],["Ё, Ю или Я","Ё, Ю yoki Я"],["Ц, С или ТС","Ц, С yoki ТС"],["Ъ, Ь или апостроф","Ъ, Ь yoki tutuq belgisi"],["Стык S и H","S va H tutashuvi"],["Возможное имя или заимствование","Ism yoki oʻzlashma boʻlishi mumkin"]]};
 const reNames=/(?<![\p{L}\d_])(?:(?:\p{Lu}\.\s*){1,3}[\p{Lu}][\p{L}ʻʼ'’\-]{1,45}|(?:\p{Lu}[\p{L}ʻʼ'’\-]{1,30}\s+)?\p{Lu}[\p{L}ʻʼ'’\-]{1,35}(?:ov|ova|ev|eva|vich|vna|skiy|skaya|ОВ|ОВА|ЕВ|ЕВА|ов|ова|ев|ева|ский|ская|вич|вна|ОВИЧ|ОВНА)(?:\s+(?:\p{Lu}\.\s*){1,3})?)(?![\p{L}\d_])/gu;
 const reCodes=/(?<![\p{L}\d_])(?:[\p{Lu}]{1,10}[-_\/‐–]?\d[\p{L}\d.\-_/]*|[№#]\s*\d+(?:[-\/][\p{L}\d]+)*|(?:[OoОо][ʻʼ'’‘][Rr][Qq]|[Ўў][Рр][Ққ]|ЗРУ)[-‐–]\d+)(?![\p{L}\d_])/gu;
 const words=/\p{L}+(?:[ʻʼ’'‘՚´ʹ′]\p{L}+)*/gu;
 const prefixes=Object.keys(R.special).sort((a,b)=>b.length-a.length),back=Object.keys(R.inverse).sort((a,b)=>b.length-a.length);
 const names=t=>Array.from(t.matchAll(reNames),m=>[m.index,m.index+m[0].trimEnd().length]);
 const codes=t=>Array.from(t.matchAll(reCodes),m=>[m.index,m.index+m[0].replace(/\.+$/u,'').length]);
 const caps=t=>t===t.toUpperCase()&&t!==t.toLowerCase();
 function casing(w,res){return caps(w)?res.toUpperCase():caps(w[0])?res[0].toUpperCase()+res.slice(1):res}
 function toCyr(w){
    const low=w.toLowerCase();
    if(/[а-яёқҳўғ]/iu.test(w)||/[cw]/i.test(low.replaceAll('ch','')))return w;
    // Separate s + h across a morpheme boundary from the digraph sh.
    const p=prefixes.find(k=>low.startsWith(k))||'';
    let out=p?R.special[p]:'';
    for(let i=p.length;i<low.length;){
       const k=low[i],pair=low.slice(i,i+2);
       if(/^s[ʼ'’‘]h/.test(low.slice(i))){out+='сҳ';i+=3;continue}
       if(low.startsWith('yoʻ',i)){out+='йў';i+=3;continue}
       if(R.pairs[pair]){out+=R.pairs[pair];i+=2;continue}
       out+=k==='e'&&(!i||/[aeiouʻ]/u.test(low[i-1]))?'э':R.latin[k]||k;i++
    }
    if(R.months.includes(low))out+='ь';
    return casing(w,out)
 }
 function fromCyr(w,map){
   const low=w.toLowerCase(),pre=back.find(k=>low.startsWith(k))||'';
   let out=pre?R.inverse[pre]:'';
   for(let i=pre.length;i<low.length;i++){
      const c=low[i];
      if(low.slice(i,i+2)==='сҳ'){out+='sʼh';i++;continue}
      if(c==='е'&&(!i||/[аоёиуэюяъь]/u.test(low[i-1])))out+='ye';
      else if(c==='ц'&&(!i||!/[аоёиуэюя]/u.test(low[i-1])))out+='s';
      else out+=map[c]??c
   }
   return out?casing(w,out):w
 }
 function review(rows,opts={}){
    const found=[],seen=new Set(),foreign=new Set((opts.foreign||[]).map(x=>x.toLowerCase())),known=new Set([...(opts.known||[]),...R.title]);
    for(const [id,t]of rows.entries()){
       function add(type,v){
          v=v.trim();const sig=type+'/'+v.toLowerCase();
          if(!v||seen.has(sig))return;
          seen.add(sig);found.push({id,type,word:v.slice(0,84)})
       }
       const locked=[...names(t).map(([a,b])=>[a,b,0]), ...codes(t).map(([a,b])=>[a,b,1])];
       for(const m of t.matchAll(/(?:https?:\/\/|www\.)[^\s<>"«»]+|[\p{L}\d.+_\-]+@[\p{L}\d._\-]+\.[\p{L}]+|@[\p{L}\d_]+|(?:\b[\w-]+\.)+(?:uz|com|ru|org|io|gov|docx|xlsx|pdf)\b/giu))locked.push([m.index,m.index+m[0].length,1]);
       for(const k of opts.keep||[])if(t.toLowerCase().includes(k.toLowerCase()))add(0,k);
       for(const [a,b,kind]of locked)add(kind,t.slice(a,b));
       for(const m of t.matchAll(words)){
          const w=m[0],k=w.toLowerCase().replaceAll(/[’'‘]/g,'ʼ');
          if(locked.some(([a,b])=>a<m.index+w.length&&b>m.index))continue;
          if(foreign.has(k)||/[a-z][A-Z]/.test(w)||/w|c(?!h)/.test(k)||k==='namuna'){add(2,w);continue}
          if(/[еэe]/.test(k))add(3,w);
          if(/[ёюя]|y(?:o(?!ʻ)|u|a)/.test(k))add(4,w);
          if(/ц|ts|^s(?:ex|ikl|ement|irkul)|siya/.test(k))add(5,w);
          if(/[ъьʼ]|kompyuter|obyekt|subyekt|albom/.test(k)||R.months.includes(k))add(6,w);
          if(/s[ʼʻ]?h|сҳ/.test(k)&&(!known.has(k)||/s[ʻʼ]h|сҳ/.test(k)))add(7,w);
          if(caps(w[0])&&!known.has(k)&&!caps(w)&&w.length>2&&m.index>0&&/[a-z]/iu.test(w))add(8,w);
       }
    }
    return found.sort((a,b)=>a.type-b.type||a.id-b.id)
 }
 return {toCyr,fromCyr,names,codes,review,reasons:R.reasons}
})();
