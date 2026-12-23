const BOOKS={bukhari:'صحيح البخاري',muslim:'صحيح مسلم',abudawud:'سنن أبي داود',tirmidhi:'جامع الترمذي',nasai:'سنن النسائي',ibnmajah:'سنن ابن ماجه'};
const $=id=>document.getElementById(id);
let data=null,list=[],shown=0;

const db=new Promise((ok,no)=>{const r=indexedDB.open('sitta',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('books');
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function store(mode,fn){const d=await db;return new Promise((ok,no)=>{
  const t=d.transaction('books',mode),r=fn(t.objectStore('books'));
  t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error);});}

const plain=s=>s.replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي');
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}

async function home(){
  data=null;$('tools').hidden=$('back').hidden=true;$('title').textContent='الكتب الستة';$('status').textContent='';
  const have=await store('readonly',s=>s.getAllKeys());
  const shelf=el('div','','shelf');
  for(const [id,name] of Object.entries(BOOKS)){
    const b=el('button',name,'book');
    b.append(el('small',have.includes(id)?'محفوظ، يعمل بدون نت':'اضغط للتحميل'));
    b.onclick=()=>open(id,b);shelf.append(b);
  }
  $('main').replaceChildren(shelf);
}

async function download(id){
  const path=`editions/ara-${id}.min.json`;
  for(const base of ['https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/','https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/']){
    try{const r=await fetch(base+path);if(r.ok)return await r.json();}catch(e){}
  }
  throw new Error('download');
}

async function open(id,btn){
  btn.disabled=true;$('status').textContent='جارٍ الفتح... انتظر';
  try{
    let book=await store('readonly',s=>s.get(id));
    if(!book){book=await download(id);await store('readwrite',s=>s.put(book,id));
      navigator.storage?.persist?.();}
    data=book;
  }catch(e){btn.disabled=false;$('status').textContent='لم يكتمل التحميل. تأكد من النت ومن وجود مساحة ثم حاول مرة أخرى.';return;}
  $('status').textContent='';$('title').textContent=BOOKS[id];
  $('tools').hidden=$('back').hidden=false;$('q').value='';
  const sec=$('sec');sec.replaceChildren(new Option('كل الأبواب',''));
  const names=data.metadata.section_details||{};
  for(const [n,name] of Object.entries(data.metadata.sections||{}))
    if(name&&names[n])sec.add(new Option(`${n}. ${name}`,n));
  filter();
}

function filter(){
  const q=plain($('q').value.trim()),n=$('sec').value,r=data.metadata.section_details?.[n];
  list=data.hadiths.filter(h=>h.text
    &&(!r||(h.hadithnumber>=r.hadithnumber_first&&h.hadithnumber<=r.hadithnumber_last))
    &&(!q||String(h.hadithnumber)===q||plain(h.text).includes(q)));
  shown=0;$('main').replaceChildren();
  $('status').textContent=`عدد الأحاديث: ${list.length}`;more();
}

function more(){
  $('main').querySelector('.more')?.remove();
  for(const h of list.slice(shown,shown+=30)){
    const a=el('article');a.append(el('small',`حديث رقم ${h.hadithnumber}`),el('p',h.text));
    const g=(h.grades||[]).map(x=>`${x.name}: ${x.grade}`).join(' | ');
    if(g){const s=el('small',g);s.dir='auto';a.append(s);}
    $('main').append(a);
  }
  if(shown<list.length){const b=el('button','المزيد','more');b.onclick=more;$('main').append(b);}
}

let wait;
$('q').oninput=()=>{clearTimeout(wait);wait=setTimeout(filter,300);};
$('sec').onchange=filter;
$('back').onclick=home;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
home();
function more(){
  const main=$('main'), h=list[shown];
  main.replaceChildren();
  if(!h) return;
  const a=el('article');
  a.append(el('small',`حديث رقم ${h.hadithnumber}`), el('p',h.text));
    const g=(h.grades||[]).map(x=>`${x.name}: ${x.grade}`).join(' | ');
  if(g){const s=el('small',g);s.dir='ltr';s.style.display='block';a.append(s);}
  const nav=el('div');
  nav.style.cssText='display:flex;justify-content:space-between;align-items:center;position:sticky;bottom:0;padding:10px;background:var(--bg)';
  const prev=el('button','السابق'), next=el('button','التالي');
  prev.disabled=shown===0;
  next.disabled=shown===list.length-1;
  prev.onclick=()=>{shown--;more();scrollTo(0,0);};
  next.onclick=()=>{shown++;more();scrollTo(0,0);};
  nav.append(prev, el('span',`${shown+1} / ${list.length}`), next);
  main.append(a, nav);
}
