// Mide cuánto trabaja el teléfono con la app quieta (Inicio y CRM). Uso: node tools/test/medir.js [shot] (servidor en :8765)
const {chromium}=require('playwright');const path=require('path');const S=path.join(__dirname,'stub');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:430,height:900},timezoneId:'America/Tegucigalpa',colorScheme:process.env.DARK?'dark':'light'});
 for(const [k,f] of [['app','app'],['auth','auth'],['firestore','fs']])await p.route(new RegExp('gstatic\\.com/firebasejs/.*firebase-'+k+'\\.js'),r=>r.fulfill({path:path.join(S,f+'.js'),contentType:'application/javascript'}));
 await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());const errs=[];p.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
 await p.goto('http://localhost:8765/index.html');
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('alp:welok','1');localStorage.setItem('stubUser',JSON.stringify({uid:'u1',email:'socio@prueba.com',emailVerified:true,displayName:'Prueba'}));
  localStorage.setItem('stubFS',JSON.stringify({"users/u1":{registro:{nombre:"Socio Prueba",patrocinador:"X",plan:"Premium",fecha:"2026-10-01T10:00",inv:"socio-prueba-x",whatsapp:"50400000000"},bienvenida:true}}))});
 await p.reload();await p.waitForTimeout(6000);await p.evaluate(()=>{const s=document.getElementById('sheet');if(s)s.hidden=true;document.querySelectorAll('.avisoTop').forEach(x=>x.remove())});
 const c=await p.context().newCDPSession(p);await c.send('Performance.enable');
 const M=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 const med=async(t)=>{const a=await M();await p.waitForTimeout(20000);const z=await M();console.log(t,'script',(z.ScriptDuration-a.ScriptDuration).toFixed(3)+'s','layouts',z.LayoutCount-a.LayoutCount,'estilos',z.RecalcStyleCount-a.RecalcStyleCount,'tareas',(z.TaskDuration-a.TaskDuration).toFixed(3)+'s')};
 await med('Inicio 20s');if(process.argv[2])await p.screenshot({path:process.argv[2]+'-inicio.png',fullPage:false});
 await p.evaluate(()=>{document.getElementById('sheet').hidden=true;document.querySelector('[data-v="crm"]').click()});await p.waitForTimeout(800);await med('CRM 20s');
 await p.evaluate(()=>{document.getElementById('sheet').hidden=true;document.querySelector('[data-v="inicio"]').click()});await p.waitForTimeout(1500);if(process.argv[2])await p.screenshot({path:process.argv[2]+'-inicio2.png'});
 console.log(errs.length?'ERRORES '+errs.join(' | '):'sin errores');await b.close()})();
