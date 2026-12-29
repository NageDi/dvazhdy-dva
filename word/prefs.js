'use strict';
const originParams=new URLSearchParams(location.search),prof=originParams.get('from')==='prof';
function readPref(key){try{return localStorage.getItem(key)}catch{return null}}
function savePref(key,v){try{localStorage.setItem(key,v)}catch{}}
const returnTo=prof?'https://nagedi.github.io/kpi-trainer-site/':'../';
const docRoot=document.documentElement;
const viaSite=originParams.get('from')==='dva';
docRoot.lang=String(originParams.get('lang')||(prof?readPref('agmk-lang')||'ru':viaSite?readPref('dva.lang')||'ru':null)||readPref('dva.word.lang')||readPref('dva.lang')||'ru').toLowerCase().startsWith('uz')?'uz-Latn':'ru';
const colorName=originParams.get('theme')||(prof?readPref('agmk-theme')||'dark':viaSite?readPref('dva.theme')||'dark':null)||readPref('dva.word.theme')||readPref('dva.theme');
docRoot.dataset.theme=(colorName==='dark'||(!colorName&&matchMedia('(prefers-color-scheme:dark)').matches))?'dark':'light';
