#!/usr/bin/env node
/* Aşı planlayıcı denetim sayfası üreticisi ve regresyon testi.
   Motoru (asi-takvimi/index.html içindeki tek <script>) jsdom'da gerçekten çalıştırır,
   her vakanın çıktısını alır, beklentiyle karşılaştırır ve şunları yazar:
     asi-takvimi/denetim/index.html   (düz HTML, JavaScript'siz okunur; noindex)
     asi-takvimi/denetim/vakalar.json
   Kullanım:  npm i jsdom   (bir kez)   ·   node tools/asi_denetim.js   ·   node tools/asi_denetim.js --check (yazmaz, başarısızsa çıkış kodu 1)
   Vakaların doğum tarihleri bugüne göre hesaplanır; sayfa her yayından önce yeniden üretilir. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {JSDOM}=require('jsdom');
const ROOT=path.resolve(__dirname,'..'),PAGE=path.join(ROOT,'asi-takvimi','index.html'),OUT=path.join(ROOT,'asi-takvimi','denetim');
const html=fs.readFileSync(PAGE,'utf8'),SHA=crypto.createHash('sha256').update(html).digest('hex').slice(0,12);
const CHECK=process.argv.includes('--check');

/* tarih yardımcıları (yerel saat; TZ=Europe/Istanbul ile çalıştırın) */
const T0=new Date();T0.setHours(0,0,0,0);
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const addM=(d,n)=>{const x=new Date(d),day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,last));return x};
const ago=(y,m,d)=>ymd(addD(addM(T0,-(12*(y||0)+(m||0))),-(d||0)));
const TR=d=>{const[a,b,c]=d.split('-');return c+'.'+b+'.'+a};

function run(o){
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){}}});
  const w=dom.window,d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
  const log=[];
  $('#wDob').value=o.dob;ev($('#wDob'),'input');
  if(o.sex){const b=$('#wSex [data-v="'+o.sex+'"]');if(b)b.click()}
  if(o.hb)$('#wHb [data-v="'+o.hb+'"]').click();
  if(o.bw){$('#wBw').value=o.bw;ev($('#wBw'),'input')}
  if(o.bga){$('#wBga').value=o.bga;ev($('#wBga'),'input')}
  (o.conds||[]).forEach(c=>{const i=$('#wConds [data-c="'+c+'"]');if(!i){log.push('durum yok: '+c);return}i.checked=true;ev(i,'change')});
  if(o.gw){$('#wGw').value=o.gw;ev($('#wGw'),'input')}
  $('#wNext1').click();if(!$('[data-p="u"]').hidden)$('#wCont').click();
  if(o.bulk)$('#wBulk [data-all="'+o.bulk+'"]').click();
  Object.entries(o.marks||{}).forEach(([k,v])=>{const kk=o.adult?'a:'+k:k,r=$('#wHist .dr[data-k="'+kk+'"]');if(!r){log.push('satır yok: '+kk);return}const b=r.querySelector('[data-v="'+v+'"]');if(b.getAttribute('aria-pressed')!=='true')b.click()});
  Object.entries(o.dates||{}).forEach(([k,v])=>{const i=$('#wHist input[data-dk="'+k+'"]');if(!i){log.push('tarih alanı yok: '+k);return}i.value=v;ev(i,'change')});
  $('#wNext2').click();
  Object.entries(o.oz||{}).forEach(([k,v])=>{const a=$('#wOz article[data-o="'+k+'"]');if(!a){log.push('kart yok: '+k);return}const b=a.querySelector('.seg button[data-v="'+v.s+'"]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
    if(v.k){const s=$('#wOz select[data-ozk="'+k+'"]');if(s){s.value=v.k;ev(s,'change')}}
    if(v.d){const i=$('#wOz input[data-ozd="'+k+'"]');if(i){i.value=v.d;ev(i,'change')}}});
  const cards=$$('#wOz article').map(a=>({k:a.dataset.o,uygun:!a.classList.contains('no'),secim:([...a.querySelectorAll('.seg button')].find(b=>b.getAttribute('aria-pressed')==='true')||{}).dataset?.v||'',ozet:(a.querySelector('.sch')||{}).textContent||''}));
  if(/undefined|NaN/.test($('#wOz').textContent))log.push('özel aşı kartında undefined/NaN');
  $('#wNext3').click();
  if(/undefined|NaN|Invalid Date/.test($('#wPlan').textContent))log.push('planda undefined/NaN');
  const plan=[];
  $$('#wPlan .visit').forEach(v=>{const tarih=v.querySelector('strong').textContent;v.querySelectorAll('.vi li').forEach(li=>{
    const sm=[...li.querySelectorAll('.t small')].map(x=>x.textContent).join(' ');
    plan.push({tarih,asi:li.querySelector('b').textContent,etiket:li.querySelector('.tg').textContent,yapildi:li.classList.contains('ok'),not:sm})})});
  const uyari=$$('#wPlan .alert').map(a=>a.textContent.replace(/\s+/g,' ').trim());
  const notlar=$$('#wPlan .skips li').map(a=>a.textContent.replace(/\s+/g,' ').trim());
  const today=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',year:'numeric'}).format(T0);
  return {plan,acik:plan.filter(x=>!x.yapildi),bugun:plan.filter(x=>!x.yapildi&&x.tarih===today),uyari,notlar,kartlar:cards,log};
}

/* yardımcı beklentiler */
const has=(r,re)=>r.acik.some(x=>re.test(x.asi));
const item=(r,re)=>r.acik.find(x=>re.test(x.asi));
const note=(r,re)=>r.notlar.some(x=>re.test(x))||r.acik.some(x=>re.test(x.not));
const ok=(c,m)=>({ok:!!c,m});

const V=[
/* ---- Çocuk: yenidoğan, prematüre ---- */
{id:'N1',g:'Çocuk · yenidoğan',t:'Yenidoğan, anne HBsAg negatif, 1990 g, 33. hafta',o:{dob:ago(0,0,1),hb:'n',bw:1990,bga:33},
 b:'Hep-B doğum dozu kalır ama "seriye sayılmaz" notu; BCG "en erken · Hekim" (2000 g)',
 f:r=>ok(item(r,/^Hep-B · Doğum/)&&/seriye sayılmaz/.test(item(r,/^Hep-B · Doğum/).not)&&/en erken/.test((item(r,/^BCG/)||{}).asi||'')&&/Hekim/.test((item(r,/^BCG/)||{}).etiket||''))},
{id:'N2',g:'Çocuk · yenidoğan',t:'Yenidoğan, anne HBsAg bilinmiyor, 1900 g',o:{dob:ago(0,0,1),hb:'u',bw:1900,bga:32},
 b:'Doğumda Hep-B + HBIG (12 saat), 1. ayda tekli Hep-B, annede HBsAg testi',
 f:r=>ok(has(r,/^Hep-B \+ HBIG/)&&has(r,/^Hep-B \(tekli\) · 1\. ay/)&&has(r,/^Annede HBsAg/))},
{id:'N3',g:'Çocuk · yenidoğan',t:'Yenidoğan, anne HBsAg pozitif, 3200 g',o:{dob:ago(0,0,1),hb:'p',bw:3200,bga:39},
 b:'Doğumda Hep-B + HBIG, 1. ay tekli Hep-B, 9–12. ayda HBsAg ve anti-HBs',
 f:r=>ok(has(r,/^Hep-B \+ HBIG/)&&has(r,/^Hep-B \(tekli\)/)&&has(r,/^HBsAg ve anti-HBs/))},
{id:'N4',g:'Çocuk · yenidoğan',t:'Yenidoğan, anne HBsAg negatif, 3200 g (term)',o:{dob:ago(0,0,1),hb:'n',bw:3200,bga:39},
 b:'Standart: doğum dozu, BCG 2. ayda Rutin, HBIG yok',
 f:r=>ok(has(r,/^Hep-B · Doğum/)&&!has(r,/HBIG/)&&/Rutin/.test((item(r,/^BCG · I/)||{}).etiket||''))},
{id:'C12',g:'Çocuk · prematüre',t:'29. haftada doğmuş, bugün 2 aylık, doğum ağırlığı 1800 g',o:{dob:ago(0,2),hb:'n',bw:1800,bga:29,conds:['pre'],marks:{hepb0:'y'}},
 b:'BCG "bugün" rutin olarak verilmez: "en erken · Hekim", düzeltilmiş 34. hafta + 2 ay + 2000 g',
 f:r=>{const b=item(r,/^BCG/);return ok(b&&/en erken/.test(b.asi)&&/Hekim/.test(b.etiket)&&/2000 gram/.test(b.not))}},
{id:'P1',g:'Çocuk · prematüre',t:'25. haftada doğmuş, 1 aylık, 800 g',o:{dob:ago(0,1),hb:'n',bw:800,bga:25,conds:['pre'],marks:{hepb0:'y'}},
 b:'BCG en erken tarihi düzeltilmiş 34. haftaya (doğumdan 63 gün sonra) kayar',
 f:r=>{const b=item(r,/^BCG/),dob=addM(T0,-1),want=addD(dob,63);const f=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',year:'numeric'}).format(want);return ok(b&&b.tarih===f,'beklenen '+f)}},
/* ---- Çocuk: C1–C11 ---- */
{id:'C1',g:'Çocuk · rotavirüs',t:'14 hafta 6 günlük (104. gün), rotavirüs aşısız',o:{dob:ymd(addD(T0,-104)),hb:'n',bulk:'y'},
 b:'Rotarix 1. doz başlanabilir',f:r=>ok(has(r,/^Rotavirüs/))},
{id:'C2',g:'Çocuk · rotavirüs',t:'15 hafta 0 günlük (105. gün), rotavirüs aşısız',o:{dob:ymd(addD(T0,-105)),hb:'n',bulk:'y'},
 b:'Rotavirüs serisi başlatılmaz',f:r=>ok(!has(r,/^Rotavirüs/))},
{id:'C3',g:'Çocuk · KPA yakalama',t:'23 ay 29 günlük, hiç KPA yok',o:{dob:ymd(addD(addM(T0,-24),1)),bulk:'y',marks:{kpa1:'n',kpa2:'n',kpa3:'n'}},
 b:'12–23 ay şeması: 8 hafta arayla 2 doz',f:r=>ok(has(r,/^KPA · Yakalama 1\/2/)&&has(r,/^KPA · Yakalama 2\/2/))},
{id:'C4',g:'Çocuk · KPA yakalama',t:'Tam 24 aylık, hiç KPA yok',o:{dob:ago(0,24),bulk:'y',marks:{kpa1:'n',kpa2:'n',kpa3:'n'}},
 b:'24–59 ay: tek doz',f:r=>ok(has(r,/^KPA · Tek doz/)&&!has(r,/^KPA · Yakalama/))},
{id:'C5',g:'Çocuk · KPA yakalama',t:'59 aylık, hiç KPA yok',o:{dob:ago(0,59),bulk:'y',marks:{kpa1:'n',kpa2:'n',kpa3:'n'}},
 b:'24–59 ay: tek doz',f:r=>ok(has(r,/^KPA · Tek doz/))},
{id:'C6',g:'Çocuk · KPA yakalama',t:'Tam 60 aylık, sağlıklı, hiç KPA yok',o:{dob:ago(0,60),bulk:'y',marks:{kpa1:'n',kpa2:'n',kpa3:'n'}},
 b:'KPA başlatılmaz; "59 aydan büyük sağlıklı çocukta gerekmez" notu',f:r=>ok(!has(r,/^KPA/)&&note(r,/KPA: 59 aydan büyük/))},
{id:'C7',g:'Çocuk · aşısız',t:'71 ay 29 günlük, hiç aşı yok',o:{dob:ymd(addD(addM(T0,-72),1)),bulk:'n'},
 b:'48–71 ay grubu: PPD sonrası BCG, DaBT-İPA 4 doz, KKK ve suçiçeği 2 doz, KPA yok',
 f:r=>ok(has(r,/^TCT \(PPD\)/)&&has(r,/^DaBT-İPA · Yakalama 1\/4/)&&!has(r,/^KPA/))},
{id:'C8',g:'Çocuk · aşısız',t:'Tam 72 aylık, hiç aşı yok',o:{dob:ago(0,72),bulk:'n'},
 b:'6 yaş ve üzeri: BCG yok (not), DaBT-İPA 3 doz',
 f:r=>ok(!has(r,/BCG/)&&note(r,/BCG: 6 yaşından büyük/)&&has(r,/^DaBT-İPA · Yakalama 1\/3/))},
{id:'C9',g:'Çocuk · aşısız',t:'Tam 13 yaşında, hiç aşı yok',o:{dob:ago(13),bulk:'n'},
 b:'≥13 yaş şeması: Tdab 3 doz, Hep-B, polio, KKK, suçiçeği, Hep-A; BCG, KPA, altılı karma yok',
 f:r=>ok(has(r,/^Tdab/)&&!has(r,/^BCG|^KPA|altılı|^DaBT-İPA-Hib/))},
{id:'C10',g:'Çocuk · aralık',t:'5 yaş, Suçiçeği I üç hafta önce (tarihli)',o:{dob:ago(5,2),bulk:'y',marks:{vzv2:'n',kkk2:'n',dtp5:'n'},dates:{vzv1:ymd(addD(T0,-21))}},
 b:'Suçiçeği II hemen önerilmez; Suçiçeği I\'den en az 3 ay sonra',
 f:r=>{const s=item(r,/^Suçiçeği · II/);return ok(s&&!r.bugun.includes(s)&&s.tarih!==r.bugun[0]?.tarih)}},
{id:'C11',g:'Çocuk · tarih bilinmiyor',t:'6 yaş, KKK I "Yapıldı" ama tarih girilmedi',o:{dob:ago(6,3),bulk:'y',marks:{kkk2:'n',vzv2:'n'}},
 b:'KKK II için kesin tarih verilmez: "tarihi girilmedi … en erken tarih kesin değil" notu ve uyarı',
 f:r=>{const k=item(r,/^KKK · II/);return ok(k&&/tarihi girilmedi/.test(k.not)&&r.uyari.some(u=>/tarih girilmedi/.test(u)))}},
/* ---- Erişkin ---- */
{id:'E1',g:'Erişkin · pnömokok',t:'49 yaş 364 gün, sağlıklı',o:{dob:ymd(addD(addM(T0,-600),1)),sex:'e',adult:true,marks:{td3:'y',td10:'y'}},
 b:'Pnömokok yaş endikasyonu yok',f:r=>ok(!has(r,/^Pnömokok/))},
{id:'E2',g:'Erişkin · pnömokok',t:'Tam 50 yaş, pnömokok aşısız',o:{dob:ago(50),sex:'e',adult:true,marks:{td3:'y',td10:'y'}},
 b:'PCV20 ya da PCV21 tek doz (ya da PCV15 + PPSV23 notu)',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/PCV20 ya da PCV21/.test(p.asi)&&/PCV15/.test(p.not))}},
{id:'E3',g:'Erişkin · pnömokok',t:'55 yaş, yalnız PPSV23',o:{dob:ago(55),sex:'e',adult:true,marks:{td3:'y',td10:'y',ppsv:'y'}},
 b:'PCV20, PCV21 ya da PCV15; PPSV23\'ten en az 1 yıl sonra',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/PCV15/.test(p.asi)&&/1 yıl/.test(p.not))}},
{id:'E4',g:'Erişkin · pnömokok',t:'60 yaş, yalnız PCV13',o:{dob:ago(60),sex:'e',adult:true,marks:{td3:'y',td10:'y',pcv13:'y'}},
 b:'PCV20 ya da PCV21, PCV13\'ten en az 1 yıl sonra',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/PCV20 ya da PCV21/.test(p.asi)&&/1 yıl/.test(p.not))}},
{id:'E5',g:'Erişkin · pnömokok',t:'68 yaş, PCV13 + PPSV23',o:{dob:ago(68),sex:'k',adult:true,marks:{td3:'y',td10:'y',pcv13:'y',ppsv:'y'}},
 b:'PCV20 ya da PCV21, son dozdan en az 5 yıl sonra; ikisi de 65 sonrası ise hekimle karar',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/5 yıl/.test(p.not))}},
{id:'E6',g:'Erişkin · aspleni',t:'52 yaş, splenektomi, PCV15 olmuş',o:{dob:ago(52),sex:'e',adult:true,conds:['asp'],marks:{td3:'y',td10:'y',pcv15:'y'}},
 b:'PPSV23 (8 hafta aralık) + MenACWY 2 doz + MenB 2 doz + Hib',f:r=>ok(has(r,/^Pnömokok · PPSV23/)&&has(r,/^Meningokok ACWY.*2\. doz/)&&has(r,/^Meningokok B.*2\. doz/)&&has(r,/^Hib/))},
{id:'E7',g:'Erişkin · aspleni',t:'40 yaş, splenektomi',o:{dob:ago(40),sex:'e',adult:true,conds:['asp'],marks:{td3:'y',td10:'y'}},
 b:'Pnömokok + MenACWY + MenB + Hib; canlı aşılar (KKK) engellenmez',f:r=>ok(has(r,/^Pnömokok/)&&has(r,/^Meningokok ACWY/)&&has(r,/^Meningokok B/)&&has(r,/^Hib/)&&has(r,/^KKK/))},
{id:'E8',g:'Erişkin · risk / immünsüpresyon',t:'45 yaş, yalnız sigara',o:{dob:ago(45),sex:'e',adult:true,conds:['sig'],marks:{td3:'y',td10:'y'}},
 b:'Pnömokok önerilir; KKK ve suçiçeği yasaklanmaz',f:r=>ok(has(r,/^Pnömokok/)&&has(r,/^KKK/)&&!note(r,/canlı aşı yapılmaz/))},
{id:'E9',g:'Erişkin · risk / immünsüpresyon',t:'32 yaş, ağır bağışıklık baskılanması',o:{dob:ago(32),sex:'k',adult:true,conds:['imm'],marks:{td3:'y',td10:'y'}},
 b:'KKK ve suçiçeği planda yok, "ağır bağışıklık baskılanmasında canlı aşı yapılmaz" notu; zona 2 doz',f:r=>ok(!has(r,/^KKK|^Suçiçeği/)&&note(r,/Ağır bağışıklık baskılanmasında/)&&has(r,/^Zona/))},
{id:'E10',g:'Erişkin · Hep-B',t:'60 yaş, risk yok, Hep-B serisi yok',o:{dob:ago(60),sex:'e',adult:true,marks:{td3:'y',td10:'y',hepb:'n'}},
 b:'Hekimle karar; risk yoksa da isteyen yaptırabilir',f:r=>{const h=item(r,/^Hepatit B/);return ok(h&&/isteyen yaptırabilir/.test(h.not))}},
{id:'E11',g:'Erişkin · grip',t:'65 yaş',o:{dob:ago(65),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'Yüksek doz, rekombinant ya da adjuvanlı tercih',f:r=>ok(r.kartlar.some(k=>k.k==='grip'&&/rekombinant/.test(k.ozet)))},
{id:'E12',g:'Erişkin · RSV',t:'74 yaş 364 gün, sağlıklı',o:{dob:ymd(addD(addM(T0,-900),1)),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'RSV yaş endikasyonu yok',f:r=>ok(!has(r,/^RSV/)&&!r.kartlar.some(k=>k.k==='rsve'))},
{id:'E13',g:'Erişkin · RSV',t:'Tam 75 yaş',o:{dob:ago(75),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'RSV tek doz',f:r=>ok(has(r,/^RSV aşısı \(erişkin/))},
{id:'E14',g:'Erişkin · RSV',t:'58 yaş, KOAH ve kalp yetersizliği',o:{dob:ago(58),sex:'e',adult:true,conds:['kro'],marks:{td3:'y',td10:'y'}},
 b:'Risk nedeniyle RSV tek doz',f:r=>ok(has(r,/^RSV aşısı \(erişkin/))},
{id:'E15',g:'Erişkin · RSV',t:'78 yaş, geçen yıl RSV aşısı olmuş',o:{dob:ago(78),sex:'k',adult:true,marks:{td3:'y',td10:'y'},oz:{rsve:{s:'yapildi'}}},
 b:'Yıllık tekrar önerilmez',f:r=>ok(!has(r,/^RSV/)&&note(r,/RSV.*tüm dozlar yapılmış/))},
{id:'E16',g:'Erişkin · zona',t:'55 yaş, Shingrix I dokuz ay önce',o:{dob:ago(55),sex:'k',adult:true,marks:{td3:'y',td10:'y'},oz:{zona:{s:'yapildi',k:'1',d:ymd(addM(T0,-9))}}},
 b:'2. doz şimdi; seri baştan başlamaz',f:r=>ok(has(r,/^Zona \(Shingrix\) · 2\. doz/)&&!has(r,/^Zona \(Shingrix\) · 1\. doz/))},
{id:'E17',g:'Erişkin · zona',t:'55 yaş, daha önce zona geçirmiş',o:{dob:ago(55),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'Shingrix 2 doz yine önerilir',f:r=>ok(has(r,/^Zona \(Shingrix\) · 1\. doz/)&&has(r,/^Zona \(Shingrix\) · 2\. doz/))},
{id:'H1',g:'HPV',t:'15 yaş, 1. doz 14 yaş 364 günlükken',o:{dob:ymd(addD(addM(T0,-(15*12+3)),1)),sex:'k',bulk:'y',oz:{hpv:{s:'yapildi',k:'1',d:ymd(addM(T0,-3))}}},
 b:'15 yaştan önce başladığı için 2 dozluk seri: yalnız 2. doz kalır',f:r=>ok(has(r,/^HPV.*2\. doz/)&&!has(r,/^HPV.*3\. doz/))},
{id:'H1b',g:'HPV',t:'15 yaş, 1. doz 15 yaş 1 günlükken',o:{dob:ymd(addD(addM(T0,-(15*12+3)),-1)),sex:'k',bulk:'y',oz:{hpv:{s:'yapildi',k:'1',d:ymd(addM(T0,-3))}}},
 b:'15 yaşında başladığı için 3 dozluk seri: 2. ve 3. doz kalır',f:r=>ok(has(r,/^HPV.*2\. doz/)&&has(r,/^HPV.*3\. doz/))},
{id:'H2',g:'HPV',t:'25 yaş',o:{dob:ago(25),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'Plana ekli (26 yaşa kadar)',f:r=>ok(has(r,/^HPV/))},
{id:'H3',g:'HPV',t:'28 yaş',o:{dob:ago(28),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'Kart var, varsayılan boş: hekimle birlikte karar',f:r=>ok(!has(r,/^HPV/)&&r.kartlar.some(k=>k.k==='hpv'))},
{id:'H4',g:'HPV',t:'46 yaş',o:{dob:ago(46),sex:'k',adult:true,marks:{td3:'y',td10:'y'}},
 b:'HPV kartı yok',f:r=>ok(!r.kartlar.some(k=>k.k==='hpv'))},
{id:'G1',g:'Gebelik',t:'30 yaş gebe, 31. hafta',o:{dob:ago(30),sex:'k',adult:true,conds:['geb'],gw:31,marks:{td3:'y',td10:'y'}},
 b:'Abrysvo bugün değil, 1 hafta sonra (32+0); Tdab bugün; KKK ve suçiçeği gebelikte yapılmaz',
 f:r=>{const a=item(r,/^RSV aşısı \(gebelikte/);return ok(a&&!r.bugun.includes(a)&&has(r,/^Tdab/)&&note(r,/Gebelikte yapılmaz \(canlı aşı\)/)&&!has(r,/^KKK/))}},
{id:'G2',g:'Gebelik',t:'30 yaş gebe, 32. hafta',o:{dob:ago(30),sex:'k',adult:true,conds:['geb'],gw:32,marks:{td3:'y',td10:'y'}},
 b:'Abrysvo bugün (pencere içinde)',f:r=>ok(r.bugun.some(x=>/^RSV aşısı \(gebelikte/.test(x.asi)))},
{id:'G3',g:'Gebelik',t:'30 yaş gebe, 36. hafta',o:{dob:ago(30),sex:'k',adult:true,conds:['geb'],gw:36,marks:{td3:'y',td10:'y'}},
 b:'Abrysvo bugün (36+6\'ya kadar)',f:r=>ok(r.bugun.some(x=>/^RSV aşısı \(gebelikte/.test(x.asi)))},
{id:'G4',g:'Gebelik',t:'30 yaş gebe, 37. hafta',o:{dob:ago(30),sex:'k',adult:true,conds:['geb'],gw:37,marks:{td3:'y',td10:'y'}},
 b:'Abrysvo penceresi geçti, planda yok',f:r=>ok(!has(r,/^RSV aşısı \(gebelikte/))},
/* ---- Pnömokok (5 Ara: Bakanlık 2+1, SPD yakalama ve risk grubu tabloları, CDC/ACIP erişkin) ---- */
{id:'PN1',g:'Pnömokok · çocuk',t:'2 aylık, kronik kalp hastalığı, KPA yok',o:{dob:ago(0,2),hb:'n',conds:['kro'],marks:{hepb0:'y'}},
 b:'Risk grubunda 3+1: KPA I, II, 6. ayda III (risk grubu), 12. ay rapel; seri KPA13 ile biterse KPA20 ek doz',
 f:r=>ok(has(r,/^KPA · I$/)&&has(r,/^KPA · III \(risk grubu/)&&has(r,/^KPA · Rapel/)&&has(r,/^KPA20 · Risk grubu ek doz/))},
{id:'PN2',g:'Pnömokok · çocuk',t:'2 aylık, sağlıklı',o:{dob:ago(0,2),hb:'n',marks:{hepb0:'y'}},
 b:'Bakanlık 2+1: KPA I, II, 12. ay rapel; risk grubu dozu yok',
 f:r=>ok(has(r,/^KPA · I$/)&&has(r,/^KPA · II$/)&&has(r,/^KPA · Rapel/)&&!has(r,/^KPA · III|^KPA20/))},
{id:'PN3',g:'Pnömokok · çocuk',t:'9 aylık, sağlıklı, hiç KPA yok',o:{dob:ago(0,9),hb:'n',bulk:'y',marks:{kpa1:'n',kpa2:'n'}},
 b:'7–11 ayda 2 primer doz (en az 8 hafta ara) ve 12. aydan sonra rapel (SPD)',
 f:r=>ok(r.bugun.some(x=>/^KPA · I$/.test(x.asi))&&has(r,/^KPA · II$/)&&has(r,/^KPA · Rapel/))},
{id:'PN4',g:'Pnömokok · çocuk',t:'18 aylık, yalnız KPA I yapılmış',o:{dob:ago(0,18),hb:'n',bulk:'y',marks:{kpa2:'n',kpa3:'n'}},
 b:'12 aydan önce tek doz: en az 8 hafta arayla 2 doz (SPD)',f:r=>ok(has(r,/^KPA · Yakalama 1\/2/)&&has(r,/^KPA · Yakalama 2\/2/))},
{id:'PN5',g:'Pnömokok · çocuk',t:'3 yaş, koklear implant, Bakanlık 3 dozu tam',o:{dob:ago(3),bulk:'y',conds:['koh']},
 b:'KPA13 ile 3 doz yapılmış risk grubundaki çocuğa 1 doz KPA20 (SPD), Hekim',
 f:r=>{const k=item(r,/^KPA20 · Risk grubu ek doz/);return ok(k&&/Hekim/.test(k.etiket))}},
{id:'PN6',g:'Pnömokok · çocuk',t:'4 yaş, kronik akciğer hastalığı, hiç KPA yok',o:{dob:ago(4),bulk:'y',conds:['kro'],marks:{kpa1:'n',kpa2:'n',kpa3:'n'}},
 b:'24–71 ay risk grubu, 3 dozdan az: 8 hafta arayla 2 doz KPA20',f:r=>ok(has(r,/^KPA20 · Risk grubu 1\/2/)&&has(r,/^KPA20 · Risk grubu 2\/2/))},
{id:'PN7',g:'Pnömokok · çocuk',t:'3 yaş, dalak yok, KPA tam ve PPSV23 yapılmış',o:{dob:ago(3),bulk:'y',conds:['asp'],marks:{'a:ppsv':'y'}},
 b:'Şimdilik ek doz yok; yüksek riskte 5 yıl sonra 2. doz PPSV23 ya da KPA20 notu',f:r=>ok(!has(r,/^KPA/)&&note(r,/5 yıl sonra 2\. doz PPSV23/))},
{id:'PN8',g:'Pnömokok · çocuk',t:'3 yaş, kronik hastalık, KPA20 yapılmış',o:{dob:ago(3),bulk:'y',conds:['kro'],marks:{'a:pcv20':'y'}},
 b:'KPA20 yapılmışsa ek KPA ya da PPSV23 gerekmez',f:r=>ok(!has(r,/^KPA/)&&note(r,/KPA20 yapılmış/))},
{id:'PN9',g:'Pnömokok · çocuk',t:'10 yaş, dalak yok, bebeklikte KPA tam',o:{dob:ago(10),sex:'e',bulk:'y',conds:['asp']},
 b:'6–18 yaş risk grubu: 1 doz KPA20 (Hekim); bebeklikteki KPA bu dozu gereksiz kılmaz',f:r=>{const k=item(r,/^KPA20 · Risk grubu tek doz/);return ok(k&&/Hekim/.test(k.etiket)&&/Bebeklikte KPA/.test(k.not))}},
{id:'PN9b',g:'Pnömokok · çocuk',t:'10 yaş, bağışıklık baskılanması, aşı geçmişi işaretlenmedi',o:{dob:ago(10),sex:'k',conds:['imm']},
 b:'6–18 yaş risk grubu: 1 doz KPA20 (Hekim)',f:r=>ok(has(r,/^KPA20 · Risk grubu tek doz/))},
{id:'PN10',g:'Pnömokok · çocuk',t:'10 yaş, sağlıklı',o:{dob:ago(10),sex:'e',bulk:'y'},
 b:'Sağlıklı çocukta 59 aydan sonra KPA yok',f:r=>ok(!has(r,/^KPA/))},
{id:'PN11',g:'Pnömokok · çocuk',t:'27. haftada doğmuş, 1 aylık, 1100 g',o:{dob:ago(0,1),hb:'n',bw:1100,bga:27,conds:['pre'],marks:{hepb0:'y'}},
 b:'KPA takvim yaşına göre; ilk dozdan sonra 48–72 saat hastanede gözlem notu (SPD)',f:r=>ok(/48–72 saat/.test((item(r,/^KPA · I$/)||{}).not||''))},
{id:'PE1',g:'Pnömokok · erişkin',t:'40 yaş, koklear implant',o:{dob:ago(40),sex:'e',adult:true,conds:['koh'],marks:{td3:'y',td10:'y'}},
 b:'Risk nedeniyle pnömokok; PCV15 yolunda PPSV23 en kısa 8 hafta',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/en az 8 hafta sonra PPSV23/.test(p.not))}},
{id:'PE2',g:'Pnömokok · erişkin',t:'45 yaş, sigara, PCV13 + PPSV23 yapılmış',o:{dob:ago(45),sex:'e',adult:true,conds:['sig'],marks:{td3:'y',td10:'y',pcv13:'y',ppsv:'y'}},
 b:'Şimdilik ek doz yok, 50 yaşında yeniden değerlendirilir',f:r=>ok(!has(r,/^Pnömokok/)&&note(r,/50 yaşında yeniden/))},
{id:'PE3',g:'Pnömokok · erişkin',t:'45 yaş, bağışıklık baskılanması, PCV13 + PPSV23 yapılmış',o:{dob:ago(45),sex:'e',adult:true,conds:['imm'],marks:{td3:'y',td10:'y',pcv13:'y',ppsv:'y'}},
 b:'PCV20 ya da PCV21, son dozdan en az 5 yıl sonra',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/5 yıl/.test(p.not))}},
{id:'PE4',g:'Pnömokok · erişkin',t:'30 yaş gebe, kronik hastalık',o:{dob:ago(30),sex:'k',adult:true,conds:['geb','kro'],gw:20,marks:{td3:'y',td10:'y'}},
 b:'Gebelikte öneri yok: pnömokok satırı Hekim etiketli, not ile',f:r=>{const p=item(r,/^Pnömokok/);return ok(p&&/Hekim/.test(p.etiket)&&/Gebelikte pnömokok/.test(p.not))}},
{id:'PE5',g:'Pnömokok · erişkin',t:'55 yaş, PCV20 yapılmış',o:{dob:ago(55),sex:'e',adult:true,marks:{td3:'y',td10:'y',pcv20:'y'}},
 b:'Başka pnömokok dozu gerekmez',f:r=>ok(!has(r,/^Pnömokok/)&&note(r,/PCV20 ya da PCV21 yapılmış/))},
];

const res=V.map(v=>{let r,e;try{r=run(v.o);e=v.f(r);if(r.log.length)e={ok:false,m:r.log.join('; ')}}catch(x){r={acik:[],uyari:[],notlar:[],kartlar:[],log:[String(x)]};e={ok:false,m:String(x)}}
  return {id:v.id,grup:v.g,vaka:v.t,girdi:v.o,beklenen:v.b,gecti:!!e.ok,aciklama:e.m||'',
    bugun:r.bugun?r.bugun.map(x=>x.asi+' ['+x.etiket+']'+(x.not?' — '+x.not:'')):[],
    sonraki:(r.acik||[]).filter(x=>!(r.bugun||[]).includes(x)).slice(0,8).map(x=>x.tarih+': '+x.asi+' ['+x.etiket+']'+(x.not?' — '+x.not:'')),
    uyarilar:r.uyari,notlar:r.notlar,kartlar:(r.kartlar||[]).map(k=>k.k+(k.uygun?'':' (uygun değil)')+(k.secim?' · '+k.secim:'')),hata:r.log}});
const nOk=res.filter(x=>x.gecti).length;
console.log('Denetim: '+nOk+'/'+res.length+' vaka geçti · motor '+SHA);
res.filter(x=>!x.gecti).forEach(x=>console.log('  BAŞARISIZ '+x.id+' '+x.vaka+' — '+x.aciklama+'\n    bugün: '+x.bugun.join(' | ')+'\n    sonraki: '+x.sonraki.join(' | ')));
if(CHECK){process.exitCode=nOk===res.length?0:1;return} /* exit() çıktıyı kesebilir */

const KURAL=[
 ['Çocukluk rutin takvimi','Sağlık Bakanlığı Ulusal Çocukluk Dönemi Aşılama Takvimi 2026 (1 Eylül 2026): doğumda Hep-B; 2. ay BCG, KPA, altılı karma; 4. ay KPA, altılı karma; 6. ay altılı karma, OPA; 9. ay KKK ek doz; 12. ay KPA rapel, KKK, suçiçeği; 18. ay altılı karma rapel, OPA, Hep-A; 24. ay Hep-A; 48. ay DaBT-İPA, KKK, suçiçeği; 13 yaş Td.','Bakanlık'],
 ['Yakalama (catch-up)','Kalınan yerden devam edilir, seri baştan başlanmaz. KPA: 12–23 ay 2 doz (8 hf), 24–59 ay tek doz, 60 ay ve üzeri sağlıklı çocukta gerekmez. BCG: 3 aydan sonra önce PPD (TCT), 6 yaş üstünde gerekmez. DaBT-İPA: 72 aydan küçükte 4, 6 yaş ve üzerinde 3 doz; 13 yaş ve üzerinde Tdab ile 3 doz.','Bakanlık GBP Genelgesi 2008/14 · SPD aşısız çocuk takvimi'],
 ['En kısa aralıklar','Enjeksiyonla yapılan iki canlı aşı (BCG, KKK, suçiçeği) aynı gün değil, 4 hafta arayla (sitenin uygulama önerisi; bilimsel olarak aynı gün de olur). Suçiçeği I→II 13 yaş altında 3 ay, üstünde 4 hafta. Tarihi girilmeyen dozlar takvimdeki gününde varsayılır; bu durumda canlı aşının sonraki dozunda "kesin değil" notu çıkar.','SPD En erken yaş ve en kısa aralık · CDC/ACIP'],
 ['Rotavirüs','Rotarix: 1. doz en geç 14 hafta 6 gün, seri 24 haftada biter. RotaTeq: 1. doz en geç 12 hafta, seri 32 haftada biter. Diğer canlı aşılarla aynı gün olabilir.','Ürün KÜB/EPAR · SPD'],
 ['Hepatit B, yenidoğan','Anne HBsAg pozitif: doğumda (12 saat) Hep-B + HBIG, 1. ay tekli Hep-B, 9–12. ayda HBsAg ve anti-HBs. Anne bilinmiyor: 12 saat içinde Hep-B, anneye test; bebek 2000 g altındaysa HBIG de beklenmeden ve 1. ayda ek doz. 2000 g altında doğum dozu seriye sayılmaz.','Bakanlık HSGM 19.03.2025 · CDC/ACIP · Türk Neonatoloji Derneği 2026'],
 ['BCG, prematüre','34. haftadan önce doğan: düzeltilmiş 34 hafta, en az 2 aylık ve 2000 g; 34. haftadan sonra doğan: 2. ayda. 2000 g altında karar hekimin.','Türk Neonatoloji Derneği 2026'],
 ['Erişkin genel','Td/Tdab: seri eksikse 3 doz, sonra 10 yılda bir; erişkinlikte 1 Tdab; her gebelikte 27–36. hafta Tdab. Grip her yıl (65 yaş ve üzeri yüksek doz, rekombinant ya da adjuvanlı). COVID-19 2026–27 sezon aşısı. Hep-B 19–59 yaş rutin; 60 ve üzeri risk varsa önerilir, yoksa isteyen yaptırabilir.','ACIP/CDC erişkin takvimi (2 Temmuz 2025 + Nisan 2026 RSV eki) · CDC COVID 2026–27'],
 ['Pnömokok · çocuk','Bakanlık: KPA13, 2+1 şema (2. ve 4. ay, 12. ayda rapel; dozlar arası en az 8 hafta). Geç başlayan sağlıklı çocuk: 7–11 ay 2 doz + 12 ay sonrası rapel, 12–23 ay 8 hafta arayla 2 doz (12 aydan önce 2 doz yapıldıysa 1), 24–59 ay tek doz, 59 aydan sonra gerekmez. Risk grubu (kronik kalp, akciğer, böbrek, karaciğer hastalığı, diyabet, koklear implant, BOS kaçağı, dalak yokluğu, bağışıklık baskılanması): <7 ayda 3+1, özellikle KPA20; KPA13 ile biterse 8 hafta sonra 1 doz KPA20; 24–71 ay 3 dozdan azsa 2 doz, 3 doz KPA13 ise 1 doz KPA20 (ya da PPSV23); 6–18 yaş 1 doz KPA20 (ya da KPA13 + PPSV23). PPSV23 yalnız 2 yaşından sonra, son KPA’dan en az 8 hafta sonra; yüksek riskte 5 yıl sonra 2. doz PPSV23 ya da KPA20. KPA20 yapıldıysa PPSV23 gerekmez. Prematüre: takvim yaşına göre; ≤28. hafta doğanda ilk dozdan sonra 48–72 saat hastanede gözlem.','Bakanlık 2026 · SPD KPA13/KPA20 geçiş, aşısız çocuk, kronik hastalık, immün yetmezlik ve prematüre önerileri (30 Ağustos 2026) · CDC çocuk notları'],
 ['Pnömokok · erişkin','50 yaş ve üzeri ya da 19–49 yaş risk (sigara, alkol, kronik hastalık, diyabet, koklear implant, BOS kaçağı, bağışıklık baskılanması, dalak yokluğu): aşısız ya da bilinmeyende PCV20/PCV21 tek doz ya da PCV15 + PPSV23 (1 yıl; bağışıklık baskılanması, dalak yokluğu, koklear implant, BOS kaçağı 8 hf). Yalnız PCV13: PCV20/21 ≥1 yıl. Yalnız PPSV23: PCV15/20/21 ≥1 yıl. PCV13 + PPSV23: PCV20/21 ≥5 yıl (ikisi de 65 sonrası ise hekimle karar); 19–49 yaşta yalnız sigara, alkol ya da kronik hastalıkta şimdilik ek doz yok, 50 yaşında yeniden. PCV20/21 sonrası başka doz yok. Gebelikte öneri yok.','ACIP/CDC erişkin notları (2 Temmuz 2025)'],
 ['Zona, RSV, HPV','Zona (Shingrix) 50 yaş ve üzeri ya da bağışıklığı baskılanmış 19 yaş ve üzeri, 2 doz; zona geçirmiş olana da; geciken 2. doz seriyi baştan başlatmaz. Erişkin RSV: 75 yaş ve üzeri ya da 50–74 yaş risk, tek doz, yıllık değil. HPV: 26 yaşa kadar önerilir, 27–45 hekimle karar; 15 yaştan önce başlanırsa 2 doz (≥5 ay), sonra 3 doz.','ACIP/CDC'],
 ['Gebelik','KKK ve suçiçeği canlı aşı, gebelikte yapılmaz (doğumdan sonra). HPV ve zona canlı değil ama ertelenir. Abrysvo 32+0 ile 36+6. hafta arası (ABD sezonu Eylül–Ocak; Türkiye RSV sezonu Ekim–Mart, SPD).','ACIP/CDC · SPD'],
 ['Risk grupları','Canlı aşılar yalnız ağır bağışıklık baskılanmasında yapılmaz (CD4 ≥200 HIV\'de yapılabilir); sigara, kronik hastalık ya da dalak yokluğu canlı aşıya engel değildir. Dalak yokluğu: pnömokok + MenACWY 2 doz (8 hf) + MenB 2 doz + Hib 1 doz.','ACIP/CDC'],
];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const gun=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',year:'numeric'}).format(T0);
const girdiTxt=o=>{const p=['Doğum '+TR(o.dob)];if(o.sex)p.push(o.sex==='k'?'kadın/kız':'erkek');if(o.hb)p.push('anne HBsAg '+{n:'negatif',p:'pozitif',u:'bilinmiyor'}[o.hb]);if(o.bw)p.push('doğum ağırlığı '+o.bw+' g');if(o.bga)p.push('doğum haftası '+o.bga);if(o.gw)p.push('gebelik haftası '+o.gw);if(o.conds)p.push('durum: '+o.conds.join(', '));if(o.bulk)p.push(o.bulk==='y'?'yaşına kadarki rutin dozlar Yapıldı (tarihsiz)':'hiç aşı yok');if(o.marks)p.push('işaretler: '+Object.entries(o.marks).map(([k,v])=>k+'='+{y:'yapıldı',n:'yapılmadı',u:'hatırlamıyor'}[v]).join(', '));if(o.dates)p.push('tarihler: '+Object.entries(o.dates).map(([k,v])=>k+'='+TR(v)).join(', '));if(o.oz)p.push('özel aşı: '+Object.entries(o.oz).map(([k,v])=>k+' '+v.s+(v.k?' '+v.k+' doz':'')+(v.d?' son '+TR(v.d):'')).join(', '));return p.join(' · ')};
const page=`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Aşı planlayıcı denetim sayfası | emindoktor</title>
<style>
:root{--ink:#0d1b2a;--mut:#4a5a6a;--line:#d9e2ea;--ok:#2f7d1e;--no:#b3261e;--sky:#d6f1fb}
body{margin:0;background:#fff;color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1000px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:26px;margin:0 0 6px}h2{font-size:20px;margin:32px 0 10px;border-bottom:2px solid var(--ink);padding-bottom:4px}
.meta{color:var(--mut);font-size:14px}.box{background:var(--sky);padding:12px 14px;margin:16px 0}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}th{background:#f4f7fa}
.case{border:1px solid var(--line);padding:12px 14px;margin:12px 0}.case h3{margin:0 0 6px;font-size:16px}
.ok{color:var(--ok);font-weight:700}.no{color:var(--no);font-weight:700}ul{margin:4px 0 8px;padding-left:20px}small{color:var(--mut)}
</style></head><body><main>
<h1>Aşı planlayıcı · denetim sayfası</h1>
<p class="meta">Motor: <a href="../">emindoktor.com/asi-takvimi</a> · motor dosyası SHA-256 (ilk 12): <code>${SHA}</code> · vakaların çalıştırıldığı gün: ${gun} (Europe/Istanbul) · sonuç: <b>${nOk}/${res.length} vaka geçti</b></p>
<div class="box">Bu sayfa elle yazılmadı. <code>tools/asi_denetim.js</code> planlayıcının gerçek kodunu (sayfadaki tek &lt;script&gt;) çalıştırır, her vakayı forma girer ve çıkan planı buraya düz metin olarak yazar. Doğum tarihleri çalıştırıldığı güne göre hesaplanır. Aynı içerik makinece okunur biçimde: <a href="vakalar.json">vakalar.json</a>. Denetimde bu sayfadaki çıktıyı esas alın; tahmine dayalı çıkarım yapmayın.</div>
<h2>Kurallar ve kaynakları</h2>
<table><tr><th>Başlık</th><th>Kural</th><th>Kaynak</th></tr>
${KURAL.map(k=>`<tr><td>${esc(k[0])}</td><td>${esc(k[1])}</td><td>${esc(k[2])}</td></tr>`).join('\n')}
</table>
<p><small>Etiketler: Rutin = Bakanlık takvimi · Özel = rutin dışı, isteğe bağlı (SPD önerisi) · Önerilen = erişkinde ACIP/CDC önerisi · İsteğe bağlı = erişkinde ek aşı · Gecikmiş = eksik kalmış doz · Hekim = risk durumu ya da sınır vaka, hekim kararı · Antikor = RSV nirsevimab.</small></p>
<h2>Vaka özeti</h2>
<table><tr><th>No</th><th>Grup</th><th>Vaka</th><th>Beklenen</th><th>Sonuç</th></tr>
${res.map(x=>`<tr><td><a href="#${x.id}">${x.id}</a></td><td>${esc(x.grup)}</td><td>${esc(x.vaka)}</td><td>${esc(x.beklenen)}</td><td class="${x.gecti?'ok':'no'}">${x.gecti?'Geçti':'Kaldı'}</td></tr>`).join('\n')}
</table>
<h2>Vaka ayrıntıları (motorun gerçek çıktısı)</h2>
${res.map(x=>`<section class="case" id="${x.id}"><h3>${x.id} · ${esc(x.vaka)} <span class="${x.gecti?'ok':'no'}">${x.gecti?'Geçti':'Kaldı'}</span></h3>
<p><b>Girdi:</b> ${esc(girdiTxt(x.girdi))}</p>
<p><b>Beklenen:</b> ${esc(x.beklenen)}</p>
<p><b>Bugün yapılacaklar:</b></p><ul>${x.bugun.length?x.bugun.map(s=>`<li>${esc(s)}</li>`).join(''):'<li>Yok</li>'}</ul>
<p><b>Sonraki dozlar (ilk 8):</b></p><ul>${x.sonraki.length?x.sonraki.map(s=>`<li>${esc(s)}</li>`).join(''):'<li>Yok</li>'}</ul>
${x.uyarilar.length?`<p><b>Uyarılar:</b></p><ul>${x.uyarilar.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
${x.notlar.length?`<p><b>Notlar (artık yapılmaz / gerekmez):</b></p><ul>${x.notlar.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
${x.kartlar.length?`<p><small>Özel aşı kartları: ${esc(x.kartlar.join(' · '))}</small></p>`:''}
</section>`).join('\n')}
</main></body></html>
`;
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(path.join(OUT,'index.html'),page);
fs.writeFileSync(path.join(OUT,'vakalar.json'),JSON.stringify({motor_sha256_12:SHA,calistirma_gunu:ymd(T0),saat_dilimi:'Europe/Istanbul',gecen:nOk,toplam:res.length,kurallar:KURAL.map(k=>({baslik:k[0],kural:k[1],kaynak:k[2]})),vakalar:res},null,1));
console.log('Yazıldı: asi-takvimi/denetim/index.html ve vakalar.json');
