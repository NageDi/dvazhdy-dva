'use strict';
const translations=new Map(Object.entries({
 "Дважды два": "Ikki karra ikki",
 "Документы": "Hujjatlar",
 "ПРАКТИКУМ / EN · RU · UZ": "AMALIYOT / EN · RU · UZ",
 "Проверка и перевод": "Tekshirish va tarjima",
 "Сверьте русский перевод и скачайте Word на узбекском. Выберите кириллицу, действующую или новую латиницу.": "Tarjimani tekshiring va yozuvni tanlang. Word faylini kirill, amaldagi yoki yangi lotin yozuvida saqlang.",
 "Кириллица": "Kirill yozuvi",
 "Новая латиница · 22.04.2027":"Yangi lotin · 22.04.2027",
 "Выбрана кириллица.":"Kirill yozuvi tanlandi.",
 "Выберите алфавит.":"Yozuvni tanlang.",
 "Откройте список «Сверить вручную». Нажмите на спорное слово и исправьте его в узбекском тексте. Правки каждого варианта хранятся отдельно до закрытия документа. Для всех вариантов сразу измените русский перевод или внесите исключения на первом шаге. За одно нажатие сохраняется один DOCX.":"«Qoʻlda tekshiring» roʻyxatini oching. Kerakli soʻzni bosib oʻzbekcha matnga tuzatish kiriting. Har bir yozuvdagi oʻzgarishlar hujjat yopilguncha alohida saqlanadi. Umumiy tuzatishlarni ruscha tarjimaga yoki birinchi bosqichdagi istisnolar roʻyxatiga kiriting. Bitta DOCX fayli saqlanadi.",
 "Откройте документ Word": "Word hujjatini oching",
 "Формат .docx · до 12 МБ": ".docx fayli · 12 MB gacha",
 "Выбрать документ": "Hujjatni tanlash",
 "Открыть в Telegram": "Telegramda ochish",
 "Учебные примеры": "Oʻquv namunalari",
 "4 файла": "4 ta fayl",
 "Нажмите на пример, чтобы открыть его в редакторе.": "Namunani ochish uchun ustiga bosing.",
 "Файл остаётся в браузере.": "Fayl brauzerda qoladi.",
 "Учебные примеры работают без загрузки моделей. Для нового текста сайт заранее покажет объём загрузки.": "Oʻquv namunalari uchun model yuklanmaydi. Yangi matn uchun yuklama hajmi oldindan koʻrsatiladi.",
 "Другой файл": "Boshqa fayl",
 "Язык документа": "Hujjat tili",
 "Определять автоматически": "Avtomatik aniqlash",
 "Узбекский · латиница": "Oʻzbekcha · lotin",
 "Узбекский · кириллица": "Oʻzbekcha · kirill",
 "Русский": "Ruscha",
 "Английский": "Inglizcha",
 "Узбекский": "Oʻzbekcha",
 "Сохранить без изменений": "Oʻzgartirilmaydigan soʻzlar",
 "Фамилии и марки через запятую": "Familiyalar, nomlar (vergul bilan)",
 "Проверить ещё раз": "Qayta tekshirish",
 "Исходный текст": "Asl matn",
 "Вернуть исходный": "Aslini tiklash",
 "Документ готов": "Hujjat tayyor",
 "Сохранить файл": "Faylni saqlash",
 "Поделиться": "Ulashish",
 "Алфавит файла Word": "Word hujjati alifbosi",
 "Действующая латиница": "Amaldagi lotin yozuvi",
 "С 22 апреля 2027 года": "2027-yil 22-apreldan",
 "Русский перевод": "Ruscha tarjima",
 "Смена алфавита": "Alifbo oʻzgarishi",
 "Копировать": "Nusxalash",
 "Нажмите на текст справа, чтобы его исправить. В Word сохранится структура документа. Подсветка видна только здесь.": "Tahrirlash uchun tarjimaga bosing. Word hujjati tuzilishi saqlanadi. Ajratilgan harflar faqat shu sahifada koʻrinadi.",
 "Дважды два / Практикум по работе с документами": "Ikki karra ikki / Hujjatlar bilan ishlash",
 "Вернуться на сайт": "Saytga qaytish",
 "О переводе и проверке": "Tarjima va tekshiruv haqida",
 "Как это работает": "Qanday ishlaydi",
 "Продолжить": "Davom etish",
 "Назад": "Orqaga",
 "Проверяем документ": "Hujjat tekshirilmoqda",
 "Обработка на устройстве": "Qurilmada bajariladi",
 "Отменить": "Bekor qilish",
 "Проверка": "Tekshirish",
 "Русский текст": "Ruscha matn",
 "Узбекский текст": "Oʻzbekcha matn",
 "Приказ № 12": "12-son buyruq",
 "Список участников и таблица поручений": "Ishtirokchilar roʻyxati va topshiriqlar jadvali",
 "Распоряжение № 5": "5-son farmoyish",
 "Перенос занятия с 10:00 на 14:00": "Mashgʻulot vaqti 10:00 dan 14:00 ga koʻchirildi",
 "Уведомление о занятии": "Mashgʻulot haqida xabarnoma",
 "Проверьте день недели и написание слов": "Hafta kuni va imloni tekshiring",
 "Письмо участникам": "Ishtirokchilarga xat",
 "Найдите опечатку и повтор": "Imlo xatosi va takrorni toping",
 "К русскому тексту": "Ruscha matnga oʻtish",
 "К проверке": "Tekshiruvga qaytish",
 "Перевести на русский": "Rus tiliga tarjima qilish",
 "Подготовить узбекский текст": "Oʻzbekcha matnni tayyorlash",
 "Скачать Word": "Word faylini yuklab olish",
 "Закрыть документ": "Hujjatni yopish",
 "Верхний колонтитул": "Yuqori kolontitul",
 "Нижний колонтитул": "Quyi kolontitul",
 "Сноска": "Izoh",
 "Текст или настройки изменены. Повторите проверку.": "Matn yoki sozlamalar oʻzgardi. Qayta tekshiring.",
 "Явных ошибок не найдено": "Yaqqol xato topilmadi",
 "Нажмите на подсказку, чтобы перейти к строке.": "Kerakli satrga oʻtish uchun tavsiyaga bosing.",
 "Сверьте имена и смысл документа. Текст слева можно исправить.": "Ismlar va mazmunni solishtiring. Asl matnni tahrirlash mumkin.",
 "Даты и время": "Sana va vaqt",
 "Перенос": "Vaqt oʻzgarishi",
 "В документе есть примечания. Они останутся в файле без перевода.": "Fayldagi sharhlar tarjima qilinmaydi.",
 "Изображения сохранятся в Word. Текст внутри них не проверяется.": "Rasmlar saqlanadi. Ulardagi matn tekshirilmaydi.",
 "Исходный файл не меняется. Правки действуют только в этой вкладке.": "Asl fayl oʻzgarmaydi. Tuzatishlar faqat shu sahifada amal qiladi.",
 "Вернуть исходный текст?": "Asl matn tiklansinmi?",
 "Исправления и подготовленные переводы этой копии будут сброшены.": "Ushbu nusxadagi tuzatish va tarjimalar bekor qilinadi.",
 "Вернуть": "Tiklash",
 "Сверяем текст": "Matn tekshirilmoqda",
 "Даты, время и числа совпадают с исходником. Проверьте имена и смысл.": "Sanalar, vaqt va raqamlar mos. Ismlar va mazmunni tekshiring.",
 "Сопоставьте текст с оригиналом. Справа можно внести правки.": "Asl matn bilan solishtiring. Tarjimani tahrirlashingiz mumkin.",
 "Показать замечания": "Eslatmalarni koʻrish",
 "Скрыть замечания": "Eslatmalarni yashirish",
 "Проверяем внесённые изменения…": "Oʻzgarishlar tekshirilmoqda…",
 "Текст скопирован.": "Matn nusxalandi.",
 "Проверяем написание слов": "Imlo tekshirilmoqda",
 "Готовим русский текст": "Ruscha matn tayyorlanmoqda",
 "Готовим узбекский текст": "Oʻzbekcha matn tayyorlanmoqda",
 "Изменились числа или даты": "Raqam yoki sanalar oʻzgargan",
 "В русском тексте есть расхождения с исходником. Вернитесь к проверке или продолжите с вашими правками.": "Ruscha matndagi raqamlar asl nusxaga mos emas. Tekshiruvga qayting yoki tuzatishlarni qabul qiling.",
 "Использовать правки": "Tuzatishlarni qoʻllash",
 "Сохраняем выбранный вариант Word": "Tanlangan Word fayli saqlanmoqda",
 "Остались замечания": "Eslatmalar qolgan",
 "Скачать черновик": "Qoralamani yuklab olish",
 "Даты, время или числа отличаются от оригинала. Скачайте черновик только после сверки.": "Sana, vaqt yoki raqamlar farq qiladi. Solishtirgandan keyin qoralamani yuklab oling.",
 "Есть фрагменты для ручной проверки. Можно вернуться к тексту или сохранить текущую копию как черновик.": "Baʼzi qismlarni tekshiring. Matnga qaytish yoki qoralamani saqlash mumkin.",
 "Сменить документ?": "Boshqa hujjat ochilsinmi?",
 "Несохранённые правки будут потеряны. Файлы на диске не изменятся.": "Saqlanmagan tuzatishlar yoʻqoladi. Qurilmadagi fayllar oʻzgarmaydi.",
 "Открыть другой": "Boshqasini ochish",
 "Закрыть документ?": "Hujjat yopilsinmi?",
 "Сначала скачайте результат, если хотите сохранить изменения.": "Oʻzgarishlarni saqlash uchun avval natijani yuklab oling.",
 "Документ должен быть непустым и не больше 12 МБ.": "Boʻsh boʻlmagan, 12 MB gacha hujjatni tanlang.",
 "Не удалось открыть документ. Проверьте, что это DOCX без пароля.": "Hujjat ochilmadi. Parolsiz DOCX faylini tanlang.",
 "Подходит документ Word с расширением .docx. Для .doc выберите в Word «Сохранить как».": ".docx hujjatini tanlang. .doc faylini Word orqali DOCX formatida saqlang.",
 "Не найден печатный текст. Для скана сначала нужно распознать текст.": "Matn topilmadi. Avval skandagi matnni tanib olish kerak.",
 "В отдельной копии примите или отклоните исправления Word и откройте её ещё раз.": "Alohida nusxada Word tuzatishlarini qabul qiling yoki rad eting va qayta oching.",
 "Нужно до 50 000 знаков, 650 фрагментов и 8 000 знаков в абзаце. Разделите документ.": "50 000 tagacha belgi, 650 tagacha parcha, xatboshida 8 000 tagacha belgi. Hujjatni qismlarga ajrating.",
 "Переключить тему": "Mavzuni almashtirish",
 "Загрузить документ Word": "Word faylini yuklash",
 "Закрыть": "Yopish"
}));
function forUzbek(source){
 const s=source.trim().replace(/\s+/g,' ');
 if(translations.has(s))return source.replace(source.trim(),translations.get(s));
 if(/^Исправить на «/.test(s))return s.replace('Исправить на','Tuzatish ·');
 if(/^Проверьте \d+ мест/.test(s))return s.match(/\d+/)[0]+' ta joyni tekshiring';
 if(/^Сверьте \d+ фрагмент/.test(s))return s.match(/\d+/)[0]+' ta parchani asl matn bilan solishtiring.';
 if(/^Фрагмент \d+$/.test(s))return s.replace('Фрагмент ','Parcha ');
 if(/^Таблица \d+/.test(s))return s.replace('Таблица','Jadval').replace('строка','qator');
 if(/^(Сохранён оригинал|Словарь практикума|Модель на устройстве|Через английский|Без перевода)/.test(s))return s.replaceAll('Словарь практикума','Amaliyot lugʻati').replaceAll('Сохранён оригинал','Asl matn saqlandi').replaceAll('Модель на устройстве','Qurilmadagi model').replaceAll('Через английский','Ingliz tili orqali').replaceAll('Без перевода','Oʻzgartirilmagan');
 if(/фрагмент/.test(s)&&s.includes('·'))return s.replace('Языки:','Tillar:').replace('Русский','Ruscha').replace('Узбекский','Oʻzbekcha').replace('Английский','Inglizcha').replace('кириллица','kirill').replace(/фрагмент(?:а|ов)?/g,'ta parcha').replace(/таблиц[аы]?/g,'ta jadval');
 return source
}
const originalUi=new WeakMap(),uiAttrs=new WeakMap();
function paintUI(root){
 const on=docRoot.lang.startsWith('uz');
 function one(n){
   if(!n.parentElement||!n.data.trim()||n.parentElement.closest('.ed,.piece,.flink,.details,.staticNoTranslate,#resultName,#fileName,.datajump b,script,svg,style'))return;
   let entry=originalUi.get(n);
   if(!entry||n.data!==entry[0]&&n.data!==entry[1]){
       const text=n.data;entry=[text,forUzbek(text)];originalUi.set(n,entry)
   }
   const wanted=entry[on?1:0];if(wanted!==n.data)n.data=wanted
 }
 if(root.nodeType===Node.TEXT_NODE){one(root);return}
 if(root.nodeType!==Node.ELEMENT_NODE)return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node;while((node=walker.nextNode()))one(node);
 for(const n of root.querySelectorAll('[aria-label],[title],[placeholder]')){
    if(n.id==='fileName')continue;
    if(!uiAttrs.has(n))uiAttrs.set(n,Object.fromEntries(['title','placeholder','aria-label'].filter(x=>n.hasAttribute(x)).map(x=>[x,n.getAttribute(x)])));
    for(const [attr,s]of Object.entries(uiAttrs.get(n)))n.setAttribute(attr,on?forUzbek(s):s)
 }
}
function renderLanguage(){paintUI(document.body)}
new MutationObserver(changes=>{
 for(const c of changes){
    if(c.target.nodeType===1&&c.target.closest('.ed,.piece'))continue;
    if(c.type==='characterData')paintUI(c.target);else for(const node of c.addedNodes)paintUI(node)
 }
}).observe(document.body,{childList:true,subtree:true,characterData:true});
