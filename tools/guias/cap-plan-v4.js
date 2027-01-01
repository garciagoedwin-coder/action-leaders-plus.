// Capturas para la guía «Planifique su año y su mes» (Mi Año 2027 + plan v4). Uso: servidor en :8765 y node tools/guias/cap-plan-v4.js
const {chromium}=require('playwright');const path=require('path');const S=path.join(__dirname,'..','test','stub');const O=process.argv[2]||'/tmp/cap';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:430,height:900},deviceScaleFactor:2,timezoneId:'America/Tegucigalpa'});
 for(const [k,f] of [['app','app'],['auth','auth'],['firestore','fs']])await p.route(new RegExp('gstatic\\.com/firebasejs/.*firebase-'+k+'\\.js'),r=>r.fulfill({path:path.join(S,f+'.js'),contentType:'application/javascript'}));
 await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());p.on('pageerror',e=>console.log('ERR',String(e.message).slice(0,150)));
 await p.goto('http://localhost:8765/index.html');
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('alp:welok','1');localStorage.setItem('stubUser',JSON.stringify({uid:'u1',email:'carlos@prueba.com',emailVerified:true,displayName:'Carlos Mejía'}));
  const FS={"users/u1":{registro:{nombre:"Carlos Mejía",patrocinador:"Edwin García Go",plan:"Premium",fecha:"2026-09-01T10:00",inv:"carlos-mejia",whatsapp:"50499990000",rango:"Marketing Director",waOk:true},bienvenida:true},
   "users/a":{registro:{nombre:"Lucía Andrade",patrocinadorUid:"u1",linea:["u1"],plan:"Premium",fecha:"2026-10-01T10:00"}},
   "users/b":{registro:{nombre:"Mario Reyes",patrocinadorUid:"u1",linea:["u1"],plan:"Classic",fecha:"2026-10-05T10:00"}},
   "users/c":{registro:{nombre:"Sofía Castro",patrocinadorUid:"u1",linea:["u1"],plan:"Premium",fecha:"2026-11-05T10:00"}},
   "constancia/a":{nombre:"Lucía Andrade",fecha:"2027-01-01",hoy:60,cl:{id:"cl-2027-01",v:4,pm:1,rg:"md",p:1000,tt:3000,meta:3000,t:Date.now()}},
   "constancia/b":{nombre:"Mario Reyes",fecha:"2027-01-01",hoy:20},"constancia/c":{nombre:"Sofía Castro",fecha:"2027-01-01",hoy:40}};
  localStorage.setItem('stubFS',JSON.stringify(FS))});
 await p.reload();await p.waitForTimeout(4500);
 const lim=()=>p.evaluate(()=>{document.querySelectorAll('.avisoTop').forEach(x=>x.remove())});
 const shot=async n=>{await lim();await p.waitForTimeout(500);await p.screenshot({path:O+'/'+n+'.png'});console.log('ok',n)};
 await p.evaluate(()=>{try{closeSheet()}catch(e){};const s=document.getElementById('sheet');if(s)s.hidden=true});await p.waitForTimeout(400);
 await p.evaluate(()=>window.scrollTo(0,0));await shot('00_accion');
 // Mi Año
 await p.evaluate(()=>window.__y27.y27Abrir(1));await p.waitForTimeout(900);await shot('y1a');
 await p.fill('#y7Red','300');await p.fill('#y7Cr','2');await p.fill('#y7In','3000');await p.waitForTimeout(300);
 await p.evaluate(()=>{const b=document.querySelector('[data-y7r="rd"]');if(b)b.click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{const el=document.getElementById('y7Rg');el.scrollIntoView({block:'center'})});await shot('y1b');
 await p.click('#y7Nx');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#y7If button').click());await shot('y2');
 await p.click('#y7Nx');await p.waitForTimeout(500);await p.evaluate(()=>{const d=document.querySelectorAll('#y7Dj [data-y7t]');d[1].click();d[2].click();const e=document.querySelectorAll('#y7Em [data-y7t]');e[0].click();e[1].click();e[2].click()});await shot('y3');
 await p.click('#y7Nx');await p.waitForTimeout(500);await shot('y4');
 await p.click('#y7Nx');await p.waitForTimeout(500);await p.check('#y7Ok');await p.waitForTimeout(300);await shot('y5');
 await p.focus('#y7Si');await p.keyboard.press('Enter');await p.waitForTimeout(1500);await shot('y6');
 // Plan del mes
 await p.click('#y7Pm');await p.waitForTimeout(1200);await shot('m1a');
 await p.evaluate(()=>{const i=document.getElementById('p4p');if(i){i.value='1000';i.dispatchEvent(new Event('input',{bubbles:true}))}});await p.waitForTimeout(400);await shot('m1b');
 await p.click('#p4Nx');await p.waitForTimeout(600);await shot('m2a');
 await p.evaluate(()=>{const el=document.getElementById('p4Vm');if(el)el.scrollIntoView({block:'center'})});await shot('m2b');
 await p.click('#p4Nx');await p.waitForTimeout(800);await shot('m3a');
 await p.evaluate(()=>{const s=document.getElementById('sheetPanel');s.scrollTop=s.scrollHeight});await shot('m3b');
 await p.click('#p4Nx');await p.waitForTimeout(600);await p.evaluate(()=>{const l=document.getElementById('p4lib');if(l){l.value='Los 7 hábitos de la gente altamente efectiva';l.dispatchEvent(new Event('input',{bubbles:true}))}});
 try{await p.check('#p4Ok')}catch(e){}await p.waitForTimeout(300);await shot('m4');
 await p.focus('#p4Si');await p.keyboard.press('Enter');await p.waitForTimeout(1800);await shot('m5');
 try{await p.click('text=Listo',{timeout:3000})}catch(e){await p.evaluate(()=>{try{closeSheet()}catch(e){}})}await p.waitForTimeout(1200);await p.evaluate(()=>{const s=document.getElementById('sheet');if(s)s.hidden=true;window.scrollTo(0,0)});await shot('m6_card');try{await p.click('#pmCard .pmHa,#pmCard button',{timeout:3000})}catch(e){}await p.waitForTimeout(800);await shot('m7_open');
 await b.close()})();
