'use strict';
function isUz(){return document.documentElement.lang==='uz-Latn'}
function updateControls(n){
 const uz=isUz(),playing=auto.getAttribute('aria-pressed')==='true';
 const titles=uz?['Boshlash','Davomi','Tuzatish','Mashqlarga']:['Начать разбор','Дальше','Как исправить','К практикуму'];
 one('#next span').textContent=titles[n];
 one('#forward').setAttribute('aria-label',n===3?(uz?'Mashqlarga oʻtish':'Перейти к практикуму'):(uz?'Keyingi bosqich':'Следующий этап'));
 auto.lastElementChild.textContent=playing?(uz?'Pauza':'Пауза'):(uz?'Avtonamoyish':'Автопоказ');
}
function initPreferences(refreshPage){
 const root=document.documentElement;
 // Only fixed, locally authored strings are used for the HTML translations.
 const copy=[
  ['title','Ikki karra ikki · SI agentlari va harness | Dmitriy Ilyin'],
  ['.brand span','Ikki karra ikki'],
  ['nav a',['Tahlil','Mashqlar','Kanal haqida']],
  ['article .tag',['SI agentlari va harness','Excel formulasi','Pythonga oʻtkazish','Natijani tekshirish']],
  ['article h1','Ikki karra ikki<br><em>nolga tengmi?</em>'],
  ['article h2',['Excelda<br><em>javob toʻrt.</em>','Toʻrt qayerga<br><em>yoʻqoldi?</em>','Yana toʻrt<br><em>chiqdi.</em>']],
  ['article p',[
   'Sunʼiy intellekt agentlariga amaliy vazifalar beraman va ular qayerda xato qilishini koʻrsataman. Bitta formuladan boshlaymiz.',
   'Katakka <code>=2^2</code> yozilgan. Excelda <code>^</code> belgisi sonni darajaga koʻtaradi. Ikkining kvadrati toʻrt. Agentdan shu hisobni Pythonga oʻtkazishni soʻraymiz.',
   'Agent <code>2^2</code> ifodasini koʻchirdi. Pythonda <code>^</code> belgisi bitlarni solishtiradi. Ikkala sonning bitlari bir xil. Natija nol, dastur esa ishlashda davom etadi.',
   'Agentdan natijasi oldindan maʼlum boʻlgan misolni tekshirishni soʻrayman. Pythonda darajaga koʻtarish uchun ikkita yulduzcha kerak. <code>2**2</code> deb yozsak, toʻrt chiqadi.'
  ]],
  ['.steps span',['Masala','Tekshiruv']],
  ['#lab .tag','Mashqlar'],
  ['#lab h2','Oʻzingiz tekshiring.'],
  ['.switch button',['Pythonda daraja','Ikki dastgoh rejasi']],
  ['.inputs h3',['^ belgisi nima qiladi?','Hisobotga qaysi foizni kiritamiz?']],
  ['.inputs p',[
   'Ikkala sonni bir xil qilib qoʻying, keyin bittasini oʻzgartiring. Darajaga koʻtarish va bitlar boʻyicha istisnoli YOKI (XOR) natijalarini solishtiring.',
   'Reja boʻyicha birinchi dastgoh 1 000 ta, ikkinchisi esa 100 ta detal ishlab chiqarishi kerak. Har bir dastgohda tayyorlangan detallar sonini oʻzgartiring.'
  ]],
  ['label span',['Daraja asosi','Daraja koʻrsatkichi','Birinchi dastgoh','Ikkinchi dastgoh']],
  ['.result span',['Excel','Python · XOR','Python · daraja','Oʻrtacha foiz','Detallar boʻyicha']],
  ['.example:last-child .results p','Umumiy reja necha foizga bajarilganini bilish uchun agentdan tayyor detallar sonini qoʻshib, yigʻindini rejadagi jami detallar soniga boʻlishni soʻrayman. Bunda har bir detalning ulushi bir xil.'],
  ['#about .tag','Kanal haqida'],
  ['#about h2','Ikki karra ikki'],
  ['#about p',[
   'Men Dmitriy Ilyin, oʻqituvchi va muhandisman. Agentga smenalar jadvalini beraman. U esa yanvarning oʻn ikki kunini oʻn ikki oyga taqsimlab chiqadi. Kanaldagi misollarda bunday xatoni qanday topish va keyingi safar vaqtida aniqlashni koʻrsataman.',
   'Harness haqida ham yozaman. Bu model atrofida sozlanadigan vositalar va qoidalar majmuasi. Agent qaysi fayllarni koʻrishi, nimalar qilishi mumkinligini va javobini qanday tekshirishni men belgilayman.'
  ]],
  ['#about .primary span','Telegramda oʻqish'],
  ['footer a:last-child span','Yuqoriga']
 ];
 const labels=[
  ['#nav','Navigatsiya'],['.langs','Til'],['#menu','Menyu'],['#story','Formulani boshqa dasturga oʻtkazish tahlili'],
  ['.steps','Tahlil bosqichlari'],['#prev','Oldingi bosqich'],['.switch','Masalani tanlang']
 ];
 const meta=[
  ['meta[name="description"]','Excel formulasini Pythonga oʻtkazganda toʻrt qanday qilib nolga aylanadi? Dmitriy Ilyin bilan SI agentlari xatolarini misollarda tekshiring.'],
  ['meta[property="og:title"]','Ikki karra ikki nolga tengmi?'],
  ['meta[property="og:image:alt"]','Ikki karra ikki nolga tengmi? Moviy kubchalardan tuzilgan ikki raqami.'],
  ['meta[property="og:description"]','Bitta formula, ikkita javob. Agent qayerda xato qilganini toping va oʻz sonlaringiz bilan tekshiring.'],
  ['meta[property="og:locale"]','uz_UZ']
 ];
 const translations=[];
 for(const [entries,attr] of [[copy,null],[labels,'aria-label'],[meta,'content']]){
  for(const [selector,values] of entries){
   const nodes=all(selector);
   if(!nodes.length||(Array.isArray(values)&&nodes.length!==values.length))throw Error('Missing translation target '+selector);
   nodes.forEach((el,i)=>{
    const ru=attr?el.getAttribute(attr):el.innerHTML,uz=Array.isArray(values)?values[i]:values;
    translations.push(useUz=>{const value=useUz?uz:ru;if(attr)el.setAttribute(attr,value);else el.innerHTML=value});
   });
  }
 }
 const pref=(key,value)=>{try{localStorage.setItem('dva.'+key,value)}catch{}};
 const theme=one('#theme');
 function describeTheme(){
  const label=root.dataset.theme==='light'?(isUz()?'Tungi rejimga oʻtish':'Включить тёмную тему'):(isUz()?'Kunduzgi rejimga oʻtish':'Включить светлую тему');
  theme.title=label;theme.setAttribute('aria-label',label);
 }
 function paint(value){
  root.dataset.theme=value;
  const light=value==='light',mark=light?'assets/mark-light.svg':'assets/mark.svg';
  for(const img of all('.brand img'))img.src=mark;
  one('link[rel=icon]').href=mark;
  one('meta[name="theme-color"]').content=light?'#f5faff':'#050c16';
  describeTheme();
  document.dispatchEvent(new Event('appearancechange'));
 }
 function language(value){
  root.lang=value;
  translations.forEach(apply=>apply(isUz()));
  all('[data-lang]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.lang===value)));
  for(const brand of all('.brand'))brand.setAttribute('aria-label',brand.textContent.trim());
  describeTheme();
  refreshPage();
  document.dispatchEvent(new Event('appearancechange'));
 }
 theme.onclick=()=>{
  paint(root.dataset.theme==='light'?'dark':'light');
  pref('theme',root.dataset.theme);
 };
 all('[data-lang]').forEach(btn=>btn.onclick=()=>{
  if(btn.dataset.lang===root.lang)return;
  language(btn.dataset.lang);pref('lang',root.lang);
 });
 language(root.lang);paint(root.dataset.theme);
}
