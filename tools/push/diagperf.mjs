// Diagnóstico temporal: ¿las reglas publicadas en Firestore = respaldo/firestore.rules? (solo conteos)
import fs from "fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import crypto from "crypto";
// Análisis para el Training: todo sale CIFRADO con la llave pública PK (solo quien tiene la privada lo lee). El log público no muestra datos.
// Hábitos (20 nov): quién usa Mis hábitos. Salida CIFRADA (pk). Textos propios NO salen (privados): solo los sugeridos.

// uso (30 dic): qué funciones se usan de verdad. Solo conteos, sin nombres.
if (process.env.CODE === "uso") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const now=Date.now(), d30=now-30*864e5, d60=now-60*864e5, tms=v=>{if(!v)return 0;if(typeof v==="number")return v;if(v.toMillis)return v.toMillis();const x=Date.parse(v);return isNaN(x)?0:x};
  const cnt=async q=>{try{return (await q.count().get()).data().count}catch(e){return "err:"+String(e.code||e.message).slice(0,30)}};
  const us=(await db.collection("users").get()).docs.map(d=>({id:d.id,...d.data()})).filter(u=>(u.registro||{}).nombre);
  const act30=us.filter(u=>tms((u.actividad||{}).t)>d30).length;
  console.log("socios registrados",us.length,"· activos 30 días",act30);
  const F=k=>us.filter(u=>u[k]!=null&&u[k]!==false&&!(typeof u[k]==="object"&&!Object.keys(u[k]).length)).length;
  console.log("users con campo: metas",F("metas"),"comp",F("comp"),"viaj",F("viaj"),"sol",F("sol"),"lzG",F("lzG"),"ir",F("ir"),"irSim",F("irSim"),"ciudad",F("ciudad"));
  const refs=us.map(u=>db.doc("users/"+u.id+"/datos/perfil")); const P=[]; for(let i=0;i<refs.length;i+=100)P.push(...await db.getAll(...refs.slice(i,i+100)));
  const pf=P.map(x=>x.exists?x.data():{}); const G=f=>pf.filter(f).length;
  console.log("perfil: hábitos",G(x=>x.hab&&(x.hab.l||[]).length),"· networker",G(x=>x.np&&x.np.v&&Object.keys(x.np.v).length),"· declaración alguna vez",G(x=>x.dec),"· declaración 7 días",G(x=>x.dec&&x.dec.d>=new Date(now-7*864e5).toISOString().slice(0,10)),"· audios",G(x=>x.au),"· frase historia",G(x=>x.histFrase),"· gestiones Hoy llame",G(x=>x.gest&&Object.keys(x.gest).length),"· tutoriales",G(x=>x.tut&&Object.keys(x.tut).length),"· acción del día decA",G(x=>x.decA),"· catsP",G(x=>(x.catsP||[]).length));
  for(const k of ["suenos","sala","prospectos","citas","rsvp","lleg","llPase","crm"])console.log("grupo",k,await cnt(db.collectionGroup(k)));
  const sn=(await db.collectionGroup("suenos").select("t").get()).docs; console.log("sueños: dueños",new Set(sn.map(d=>d.ref.parent.parent.id)).size,"· nuevos 60 días",sn.filter(d=>tms(d.data().t)>d60).length);
  const ci=(await db.collectionGroup("citas").select("tipo","fecha","lz","l3","res").get()).docs.map(d=>d.data()); const ci60=ci.filter(c=>Date.parse(c.fecha||"")>d60);
  const by=(a,f)=>{const o={};a.forEach(x=>{const k=f(x);o[k]=(o[k]||0)+1});return JSON.stringify(o)};
  console.log("citas 60 días",ci60.length,by(ci60,c=>c.lz?"lanz":c.l3?"l3":(c.tipo||"?")),"· con resultado",ci60.filter(c=>c.res).length);
  const sa=(await db.collectionGroup("sala").select("t").get()).docs; const s60=sa.filter(d=>tms(d.data().t)>d60);
  console.log("sala 60 días: virtual",s60.filter(d=>d.id.startsWith("v_")).length,"· página/membresía m_",s60.filter(d=>d.id.startsWith("m_")).length,"· sala vieja",s60.filter(d=>!/^[vm]_/.test(d.id)).length);
  const pr=(await db.collectionGroup("prospectos").select("t","fecha").get()).docs; console.log("prospectos desde página: total",pr.length,"· 60 días",pr.filter(d=>tms(d.data().t||d.data().fecha)>d60).length);
  const l3=(await db.collection("llamadas3").get()).docs.map(d=>d.data()); const l60=l3.filter(x=>tms(x.t||x.creado)>d60);
  console.log("llamadas3 60 días",l60.length,by(l60,x=>x.lzT==="pres"?"presNeg":x.lz||x.lzE?"lanz":x.lzXi?"invEsp":"l3"));
  const ev=(await db.collection("agendaEv").get()).docs.map(d=>d.data()); const e60=ev.filter(x=>Date.parse(x.fecha||"")>d60&&x.fecha<"2099");
  console.log("agendaEv 60 días",e60.length,by(e60,x=>x.bx?"bx":x.tipo),"· reuniones equipo",ev.filter(x=>x.tipo==="equipo").length);
  for(const k of ["evFoto","perfiles","reservas","red","apal","invitaciones","eventoStaff","snvd","aprob"])console.log("col",k,await cnt(db.collection(k)));
  const cr=(await db.doc("team/constres").get()).data()||{}; const M=cr.j?JSON.parse(cr.j):(cr.m||{}); const C=Object.values(M);
  const H=f=>C.filter(f).length, ok=o=>o&&Object.keys(o).length;
  console.log("constancia",C.length,"· npc",H(x=>ok(x.npc)),"· npl",H(x=>ok(x.npl)),"· npLk",H(x=>x.npLk),"· aul",H(x=>ok(x.aul)),"· auc",H(x=>ok(x.auc)),"· aur",H(x=>ok(x.aur)),"· est",H(x=>x.est),"· gs",H(x=>x.gs),"· rh",H(x=>x.rh),"· cl",H(x=>x.cl),"· comp",H(x=>x.comp),"· svY",H(x=>x.svY),"· svE>0",H(x=>x.svE>0),"· tu",H(x=>x.tu),"· rc",H(x=>x.rc),"· irVal",H(x=>ok(x.irVal)),"· aud",H(x=>ok(x.aud)));
  process.exit(0) }
// aud (6 dic): por audio de la Audioteca, cuántos lo terminaron, cuántos lo llevan hoy, ❤️, 💬 y calificaciones. Solo conteos.
if (process.env.CODE === "redanc") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const q = (await db.collection("red").get()).docs.map(d => { const x = d.data(); return { n: x.n || "", sp: x.sp || "", t: x.t || "", an: x.an || [] } });
  console.log("red", q.length); const out = JSON.stringify(q); const k = crypto.randomBytes(32), iv = crypto.randomBytes(12), cc = crypto.createCipheriv("aes-256-gcm", k, iv), zz = (await import("zlib")).gzipSync(out), enc = Buffer.concat([cc.update(zz), cc.final()]), tag = cc.getAuthTag();
  const ek = crypto.publicEncrypt({ key: "-----BEGIN PUBLIC KEY-----\n" + process.env.PK + "\n-----END PUBLIC KEY-----", oaepHash: "sha256" }, k);
  const all = [ek, iv, tag, enc].map(b => b.toString("base64")).join("."); for (let i = 0; i < all.length; i += 20000) console.log("CIF" + String(i / 20000).padStart(3, "0") + ":" + all.slice(i, i + 20000)); process.exit(0) }
if (process.env.CODE === "aud") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const T = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")), A = T.config.audioDia || {}, L = A.l || [], P = A.prev || [], K = x => x.k || x.ep || x.src;
  const hoy = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);
  const U = (await db.collection("users").get()).docs; let conAu = 0; const fin = {}, cur = {};
  for (const u of U) { const pf = await db.doc("users/" + u.id + "/datos/perfil").get(); const au = pf.exists && pf.data().au; if (!au) continue; conAu++;
    let oy = Array.isArray(au.oy) ? au.oy : (au.i != null ? P.slice(0, au.i).concat(au.m5 && P[au.i] ? [P[au.i]] : []) : []);
    oy.forEach(k => fin[k] = (fin[k] || 0) + 1);
    if (au.k && au.d === hoy && !oy.includes(au.k)) cur[au.k] = (cur[au.k] || 0) + 1; }
  const C = (await db.collection("constancia").get()).docs.map(x => x.data());
  console.log("cuentas", U.length, "· con avance de audios", conAu, "· hoy", hoy);
  L.forEach((x, i) => { const k = K(x); let lk = 0, cm = 0, rt = 0; C.forEach(y => { if (y.aul && y.aul[k]) lk++; if (y.auc && y.auc[k] && y.auc[k].c && !y.auc[k].x) cm++; if (y.aur && y.aur[k]) rt++ });
    console.log(i + 1, x.t, "| terminaron", fin[k] || 0, "| lo llevan hoy sin terminar", cur[k] || 0, "| ❤️", lk, "| 💬", cm, "| calificaron", rt) });
  process.exit(0) }
// Pierna (4 dic): cierres del mes cuyo patrocinador no se encuentra en fotos (no suman a la línea de arriba). Solo índices y banderas.
if (process.env.CODE === "pierna") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const T = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")), d0 = Date.parse((T.config.cierreLz || {}).desde || "2026-12-01T00:00:00Z");
  const N = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(w => w.length > 1);
  const same = (a, b) => { const A = N(a), B = N(b); if (A.length < 2 || B.length < 2) return A.join(" ") === B.join(" "); const [s, l] = A.length <= B.length ? [A, B] : [B, A]; return s.every(w => l.includes(w)) };
  const F = (await db.collection("fotos").get()).docs.map(x => ({ id: x.id, ...x.data() })), al = T.config.alias || {};
  const acts = (T.activaciones || []).filter(a => Date.parse(a.fecha) >= d0 && !a.ps && !a.sc);
  const R = (await db.collection("red").get()).docs.map(x => x.data());
  acts.forEach((a, i) => { const sp = a.patrocinador, ks = [a.pek, a.pwk].filter(Boolean);
    const fn = F.filter(z => [z.invNombre, z.nombre, z.rk].some(n => n && (same(n, sp) || (al[n] && same(al[n], sp)) || (al[sp] && same(n, al[sp])))));
    const fk = F.filter(z => z.pk && ks.includes(z.pk));
    const rd = R.filter(r => same(r.n, sp));
    console.log("cierre", i, "· cu", a.cu ? 1 : 0, "· huella pat", ks.length, "· fotos por nombre", fn.length, "· con linea", fn.filter(z => (z.linea || []).length).length, "· fotos por huella", fk.length, "· en red", rd.length, "· red au", rd.map(r => (r.au || []).length).join("/")) });
  process.exit(0) }
// zleg (5 dic): ¿qué cierres de diciembre caen en la pierna de un líder (Q = nombre)? Solo índices y banderas.
if (process.env.CODE === "zleg") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const T = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")), d0 = Date.parse((T.config.cierreLz || {}).desde || "2026-12-01T00:00:00Z");
  const N = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(w => w.length > 1);
  const same = (a, b) => { const A = N(a), B = N(b); if (A.length < 2 || B.length < 2) return A.join(" ") === B.join(" "); const [s, l] = A.length <= B.length ? [A, B] : [B, A]; return s.every(w => l.includes(w)) };
  const F = (await db.collection("fotos").get()).docs.map(x => ({ id: x.id, ...x.data() })), q = process.env.Q || "";
  const Z = F.filter(z => [z.invNombre, z.nombre, z.rk].some(n => n && same(n, q))); console.log("líder en fotos:", Z.length, "· con linea", Z.map(z => (z.linea || []).length).join("/"));
  const zu = new Set(Z.map(z => z.id));
  const U = (await db.collection("users").get()).docs.map(d => ({ id: d.id, ...d.data() })); const zU = U.filter(u => same((u.registro || {}).nombre, q)); zU.forEach(u => zu.add(u.id)); console.log("líder en users:", zU.length);
  const R = (await db.collection("red").get()).docs.map(x => x.data());
  const acts = (T.activaciones || []).filter(a => Date.parse(a.fecha) >= d0 && !a.ps && !a.sc);
  acts.forEach((a, i) => { const sp = a.patrocinador, ks = [a.pek, a.pwk].filter(Boolean);
    const fn = F.filter(z => [z.invNombre, z.nombre, z.rk].some(n => n && same(n, sp))).concat(F.filter(z => z.pk && ks.includes(z.pk)));
    const uf = U.filter(u => same((u.registro || {}).nombre, sp));
    const enF = fn.some(z => zu.has(z.id) || (z.linea || []).some(x => zu.has(x)));
    const enU = uf.some(u => zu.has(u.id) || ((u.registro || {}).linea || []).some(x => zu.has(x)));
    const rp = R.filter(r => same(r.n, sp) || (r.ek && ks.includes(r.ek)) || (r.wk && ks.includes(r.wk)));
    const enR = rp.some(r => (r.an || []).some(n => same(n, q)) || (r.au || []).some(x => zu.has(x)));
    const rs = R.filter(r => (a.ek && r.ek === a.ek) || (a.wk && r.wk === a.wk)); const enRs = rs.some(r => (r.an || []).some(n => same(n, q)));
    console.log("cierre", i, "· pat en fotos", fn.length, "· en users", uf.length, "· pierna por fotos", enF ? 1 : 0, "· por users", enU ? 1 : 0, "· pat en red", rp.length, "· pierna por red", enR ? 1 : 0, "· socio nuevo en red", rs.length, "· su cadena incluye al líder", enRs ? 1 : 0) });
  process.exit(0) }
// Peso (3 dic): cuánto pesan los datos que baja la app. Solo tamaños y conteos, sin nombres.
if (process.env.CODE === "sala") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore(), now = Date.now(), H = t => t ? Math.round((now - t) / 3600000 * 10) / 10 + " h" : "-";
  const sp = (await db.collection("salaPend").orderBy("t", "desc").limit(8).get()).docs.map(d => d.data());
  console.log("salaPend últimos:", sp.map(x => H(x.t) + (x.fin ? " fin" : "") + " pct" + (x.pct||0)).join(" | "));
  const pu = (await db.collection("push").get()).docs; let ult = 0, n24 = 0; pu.forEach(d => (d.data().h || []).forEach(h => { if (h.v === "sala") { ult = Math.max(ult, h.t || 0); if (now - (h.t||0) < 86400000) n24++ } }));
  console.log("avisos sala en historial: último hace", H(ult), "· en 24 h", n24);
  const V = {}; let tk = 0, tk24 = 0; pu.forEach(d => { const x = d.data(); if (x.tk) { tk++; if (now - (x.t||0) < 86400000) tk24++ } (x.h || []).forEach(h => { if (now - (h.t||0) < 86400000) V[h.v||"?"] = (V[h.v||"?"]||0) + 1 }) });
  console.log("push docs", pu.length, "· con token", tk, "· token renovado 24 h", tk24, "· avisos 24 h por destino", JSON.stringify(V));
  for (const em of ["edwing.go@gmail.com","garciagoedwin@gmail.com"]) { const q = await db.collection("users").where("email","==",em).limit(1).get(); if (q.empty) continue; const x = ((await db.doc("push/"+q.docs[0].id).get()).data()) || {}; const sl = (await db.collection("users/"+q.docs[0].id+"/sala").orderBy("t","desc").limit(6).get()).docs.map(d => d.id.slice(0,2) + " " + H(d.data().t) + " pct" + (d.data().pct||0) + (d.data().c==="yo"?" yo":"")); console.log(em.slice(0,8), "sala:", sl.join(" | ")); const hs = (x.h||[]).slice(-6).map(h => H(h.t) + " " + (h.v||"?")); console.log(em.slice(0,8), "tk", x.tk ? "sí" : "NO", "· token guardado hace", H(x.t), "· pr", JSON.stringify(x.pr||{}), "· últimos", hs.join(" | ")); }
  process.exit(0); }
if (process.env.CODE === "peso") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const B = x => Buffer.byteLength(JSON.stringify(x || {})), K = x => Math.round(x / 1024), st = a => { a = a.slice().sort((x, y) => x - y); const q = f => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))] : 0; return `n ${a.length} · prom ${K(a.reduce((s, x) => s + x, 0) / (a.length || 1))} KB · p90 ${K(q(.9))} KB · máx ${K(a[a.length - 1] || 0)} KB · total ${K(a.reduce((s, x) => s + x, 0))} KB` };
  const campos = (docs, t) => { const S = {}; docs.forEach(d => Object.entries(d || {}).forEach(([k, v]) => S[k] = (S[k] || 0) + B(v))); console.log(t, Object.entries(S).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + " " + K(v) + "KB").join(" · ")) };
  for (const d of ["team/constres", "team/liderazgo", "team/prem", "team/redMeta", "team/evCancel", "team/reco", "team/lluvia", "team/dreamteam", "team/sisU", "snvd/d", "push_meta/reloj"]) { const x = (await db.doc(d).get()).data(); console.log(d, x ? K(B(x)) + " KB" : "-") }
  const cr = (d0 => d0.j ? JSON.parse(d0.j) : (d0.m || {}))((await db.doc("team/constres").get()).data() || {}); const cd = Object.values(cr); console.log("constres docs", st(cd.map(B))); campos(cd, "constres campos:");
  const now = new Date(Date.now() - 6 * 36e5), mes = now.toISOString().slice(0, 7); for (const m of [mes]) { const x = (await db.doc("turnos/" + m).get()).data(); console.log("turnos/" + m, x ? K(B(x)) + " KB" : "-") }
  const F = (await db.collection("fotos").get()).docs.map(d => d.data()); console.log("fotos", st(F.map(B)), "· con t", F.filter(x => x.t).length);
  const U = (await db.collection("users").get()).docs; console.log("users", st(U.map(d => B(d.data())))); campos(U.map(d => d.data()), "users campos:");
  const reg = U.filter(d => (d.data().registro || {}).nombre);
  const P = []; const refs = reg.map(d => db.doc("users/" + d.id + "/datos/perfil")); for (let i = 0; i < refs.length; i += 100) P.push(...await db.getAll(...refs.slice(i, i + 100)));
  const PD = P.filter(x => x.exists).map(x => x.data()); console.log("perfil", st(PD.map(B))); campos(PD, "perfil campos:");
  const C = (await db.collectionGroup("crm").get()).docs; const por = {}; C.forEach(d => { const u = d.ref.parent.parent.id; por[u] = (por[u] || 0) + B(d.data()) });
  const cnt = {}; C.forEach(d => { const u = d.ref.parent.parent.id; cnt[u] = (cnt[u] || 0) + 1 });
  console.log("crm docs", st(C.map(d => B(d.data())))); console.log("crm por socio (KB)", st(Object.values(por))); console.log("crm por socio (contactos)", (a => { a.sort((x, y) => x - y); return `prom ${Math.round(a.reduce((s, x) => s + x, 0) / a.length)} · p90 ${a[Math.floor(a.length * .9)]} · máx ${a[a.length - 1]}` })(Object.values(cnt)));
  campos(C.map(d => d.data()), "crm campos:");
  const R = (await db.collectionGroup("datos").get()).docs.filter(d => d.id.startsWith("rutina-")); console.log("rutinas", st(R.map(d => B(d.data()))));
  const S = (await db.collectionGroup("sala").get()).docs; console.log("sala", st(S.map(d => B(d.data()))));
  const pu = (await db.collection("push").get()).docs; console.log("push", st(pu.map(d => B(d.data())))); campos(pu.map(d => d.data()), "push campos:");
  const ci = (await db.collectionGroup("citas").get()).docs; console.log("citas", st(ci.map(d => B(d.data()))));
  for (const c of ["red", "agendaEv", "evFoto", "llamadas3", "constancia"]) { const q = (await db.collection(c).get()).docs; console.log(c, st(q.map(d => B(d.data())))) }
  process.exit(0) }
if (process.env.CODE === "clh") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const U = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() })), n = x => String(x || "").toLowerCase();
  const h = U.filter(u => u.registro && /henr/.test(n(u.registro.nombre)) && /mu[nñ]oz/.test(n(u.registro.nombre))), j = U.filter(u => u.registro && /granados/.test(n(u.registro.nombre)));
  const ju = j.map(x => x.uid); console.log("henrry cuentas", h.length, "· juan carlos cuentas", j.length);
  for (const x of h) { const L = x.registro.linea || [], c = (await db.doc("constancia/" + x.uid).get()).data() || {}, f = (await db.doc("fotos/" + x.uid).get()).data() || {};
    console.log("linea", L.length, "· JC en linea pos", L.findIndex(u => ju.includes(u)), "· fotos.linea JC", (f.linea || []).findIndex(u => ju.includes(u)), "· cl", c.cl ? (c.cl.no ? "no" : "si") : "-"); }
  for (const x of j) { const c = (await db.doc("constancia/" + x.uid).get()).data() || {}; console.log("JC cl", c.cl ? (c.cl.no ? "no" : "si " + c.cl.e) : "-"); }
  process.exit(0); }
if (process.env.CODE === "hab") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const SUG=["💧 Tomar 8 vasos de agua","🏃 Hacer ejercicio 30 minutos","🥗 Comer saludable","📖 Leer 10 páginas","🙏 Orar o meditar","😴 Dormir antes de las 11","📵 Sin redes la primera hora","🧘 Estirarme 10 minutos","🚶 Caminar 20 minutos","📝 Escribir 3 cosas por las que agradezco"];
  const us=(await db.collection("users").get()).docs.filter(d=>(d.data().registro||{}).nombre); const refs=us.map(d=>db.doc("users/"+d.id+"/datos/perfil"));
  const P=[]; for(let i=0;i<refs.length;i+=100)P.push(...await db.getAll(...refs.slice(i,i+100)));
  const hoy=new Date(Date.now()-6*36e5).toISOString().slice(0,10), d7=new Date(Date.now()-6*36e5-6*864e5).toISOString().slice(0,10); const R=[];
  P.forEach((p,i)=>{const h=(p.exists&&p.data().hab)||null; if(!h||!(h.l||[]).length)return; const D=h.d||{}, dias=Object.keys(D).filter(k=>(D[k]||[]).length).sort();
    R.push({n:us[i].data().registro.nombre,h:h.l.length,sug:h.l.map(x=>x.t).filter(t=>SUG.includes(t)),prop:h.l.filter(x=>!SUG.includes(x.t)).length,dias:dias.length,d7:dias.filter(k=>k>=d7).length,hoy:(D[hoy]||[]).length,ini:dias[0]||"",ult:dias[dias.length-1]||"",marcas:dias.reduce((a,k)=>a+D[k].length,0)})});
  console.log("socios",us.length,"con hábitos",R.length);
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  const all=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all.slice(i,i+20000)); process.exit(0) }
// SISU (1 ene 2027): filas del Sistema sin cuenta (team/sisU.sin) y mes del link del grupo. Nombres CIFRADOS (pk).
if (process.env.CODE === "sisu") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const su=(await db.doc("team/sisU").get()).data()||{}, g=(await db.doc("sisPriv/grupo").get()).data()||{};
  console.log("sisU.n",su.n,"sin",(su.sin||[]).length,"grupo mes",g.m||"-","link",!!g.link);
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(su.sin||[])),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k); console.log("CIF000:"+[ek,iv,tag,enc].map(x=>x.toString("base64")).join("."));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// RGS (1 ene 2027): cuentas con rango puesto a mano (registro.rango). Salida CIFRADA (pk).
if (process.env.CODE === "rgs") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const R=(await db.collection("users").get()).docs.map(d=>({u:d.id,n:(d.data().registro||{}).nombre||"",r:(d.data().registro||{}).rango||""})).filter(x=>x.r);
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  console.log("con rango",R.length); const all=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all.slice(i,i+20000));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// ICDIC (1 ene 2027): IC de diciembre de cada socio desde sus rutinas diarias (puntos 0-5 por día ÷ 155). Salida CIFRADA (pk).
if (process.env.CODE === "icdic") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const K=["historia","audio","contactos","presentaciones","seguimientos"]; const us=(await db.collection("users").get()).docs.filter(d=>(d.data().registro||{}).nombre);
  const R=[]; await Promise.all(us.map(async d=>{ const ds=await db.collection("users").doc(d.id).collection("datos").where("__name__",">=","rutina-2026-12-01").where("__name__","<=","rutina-2026-12-31").get();
    let pts=0,full=0,dias=0; ds.docs.forEach(x=>{const v=x.data(),n=K.reduce((a,k)=>a+Math.min(+v[k]||0,1),0); pts+=n; if(n>0)dias++; if(n===5&&(v.decl||x.id<"rutina-2026-11-23"))full++});
    R.push({u:d.id,n:(d.data().registro||{}).nombre,pts,ic:Math.round(pts*1000/155)/10,dias,full}) }));
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  console.log("socios",R.length); const all=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all.slice(i,i+20000));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// PRESAN (1 ene): análisis de presentaciones de UNA persona en diciembre (cifrado)
if (process.env.CODE === "presan") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("coinciden",us.length);
  const R=[]; for(const d of us){ const ds=await db.collection("users").doc(d.id).collection("datos").where("__name__",">=","rutina-2026-12-01").where("__name__","<=","rutina-2026-12-31").get();
    const dias=ds.docs.map(x=>{const v=x.data(); return {d:x.id.slice(7),pres:v.presentaciones??null,presL:(v.presL||[]).map(p=>({c:p.cid||"",n:p.n||"",f:p.f||""})),cont:v.contactos??null,conL:(v.conL||[]).length,seg:v.seguimientos??null,segL:(v.segL||[]).length,upd:v.updated||v.t||null}});
    const cs=(await db.collection("users").doc(d.id).collection("crm").get()).docs.map(x=>{const c=x.data(); return {id:x.id,n:c.name||"",st:c.stage||"",tel:!!c.phone,cr:c.creado||null,up:c.updated||null,pres:c.pres||null,pf:c.pf||null,seg:(c.seg||[]).length,cat:c.cat||null,presD:c.presD||null}});
    const co=(await db.doc("constancia/"+d.id).get()).data()||{};
    R.push({n:(d.data().registro||{}).nombre,co:{mesPres:co.mesPres,mesPresT:co.mesPresT,mesComp:co.mesComp,vr:co.vr},dias,cs}) }
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  const all=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all.slice(i,i+20000));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// LINEA (1 ene): línea de arriba de UNA persona (nombres cifrados)
if (process.env.CODE === "linea") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const all=(await db.collection("users").get()).docs; const M={}; all.forEach(x=>M[x.id]=x.data().registro||{});
  const R=all.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))).map(x=>{const r=x.data().registro||{}; return {n:r.nombre,pat:r.patrocinador,patExt:r.patExt||"",linea:(r.linea||[]).map(u=>({n:(M[u]||{}).nombre||"?",rg:(M[u]||{}).rango||""}))}});
  console.log("coinciden",R.length);
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  const all2=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all2.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all2.slice(i,i+20000));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// Y27 (1 ene): banderas de Mi Año 2027 de UNA persona (sin datos)
if (process.env.CODE === "y27") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w)));
  for(const d of us){const c=(await db.collection("users").doc(d.id).collection("datos").doc("crec").get()).data()||{};const y=c.y27||null;
    console.log("cuenta",us.indexOf(d),"y27",!!y,"firmado",!!(y&&y.f),"f",y&&y.f?new Date(y.f).toISOString():"-","id",!!(y&&y.id),"rg",!!(y&&y.rg),"red",!!(y&&+y.red>0),"ing",!!(y&&+y.ing>0),"t",y&&y.t?new Date(y.t).toISOString():"-")}
  process.exit(0) }
// ACCH (1 ene): estado de cuentas por HUELLA del correo (ahKe), sin pasar el correo
if (process.env.CODE === "acch") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const {ahKe}=await import("./aprobar.mjs"); const H=String(process.env.Q||"").trim(); const T=JSON.parse((await import("fs")).readFileSync("../../data/team.json","utf8"));
  console.log("activaciones con esa huella",(T.activaciones||[]).filter(a=>a.ek===H).length,"en config.ahorro",!!((T.config||{}).ahorro||{}).k&&JSON.stringify((T.config.ahorro||{})).includes(H));
  let n=0,tok;do{const lst=await getAuth().listUsers(1000,tok);tok=lst.pageToken;for(const u of lst.users){const d=(await db.doc("users/"+u.uid).get()).data()||{};const r=d.registro||{};
    if(ahKe(u.email)!==H&&ahKe(r.correo)!==H)continue;n++;
    console.log("cuenta",n,"coincide por",ahKe(u.email)===H?"correo de la cuenta":"correo de inCruises","proveedor",u.providerData.map(p=>p.providerId).join("+")||"-","verificado",u.emailVerified,"desactivada",u.disabled,"creada",u.metadata.creationTime,"ultimoAcceso",u.metadata.lastSignInTime,"claims",JSON.stringify(u.customClaims||{}),"registrado",!!r.nombre,"apE",d.apE||"-","apX",d.apX||"-")}}while(tok);
  console.log("cuentas encontradas",n); process.exit(0) }
// VERIF (1 ene, Edwin): marca como confirmado el correo de UNA cuenta de contraseña, buscada por HUELLA (ahKe), solo si es única
if (process.env.CODE === "verif") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
  const {ahKe}=await import("./aprobar.mjs"); const H=String(process.env.Q||"").trim(); const M=[]; let tok;
  do{const lst=await getAuth().listUsers(1000,tok);tok=lst.pageToken;lst.users.forEach(u=>{if(ahKe(u.email)===H)M.push(u)})}while(tok);
  console.log("coinciden",M.length);
  if(M.length===1&&!M[0].emailVerified&&M[0].providerData.some(p=>p.providerId==="password")){await getAuth().updateUser(M[0].uid,{emailVerified:true});console.log("correo confirmado",true)}else console.log("sin cambios");
  process.exit(0) }
// PRESDIA (1 ene): de dónde salieron las presentaciones de UN día de UNA persona (cifrado). q = "palabras|AAAA-MM-DD"
if (process.env.CODE === "presdia") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const [qw,dia]=String(process.env.Q||"").split("|"); const qs=nz(qw).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("coinciden",us.length);
  const R=[]; for(const d of us){const v=(await db.collection("users").doc(d.id).collection("datos").doc("rutina-"+dia).get()).data()||{};
    const pl=[];for(const p of (v.presL||[])){const c=p.cid?((await db.collection("users").doc(d.id).collection("crm").doc(p.cid).get()).data()||{}):{};
      const sala=p.cid?(await db.collection("users").doc(d.id).collection("sala").where("c","==",p.cid).get()).docs.map(x=>{const s=x.data();return{id:x.id.slice(0,2),pct:s.pct,fin:s.motivo,pulso:s.pulso,t:s.t}}):[];
      pl.push({n:p.n,f:p.f||"",cid:!!p.cid,st:c.stage,camp:!!c.camp,rep:c.rep?{u:!!c.rep.u,st:c.rep.st}:null,cr:c.creado||null,pres:c.pres||null,pf:c.pf||null,seg:(c.seg||[]).slice(-4).map(e=>({k:e.k,t:e.t})),sala})}
    R.push({n:(d.data().registro||{}).nombre,pres:v.presentaciones,presL:pl})}
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify(R)),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);
  const all=[ek,iv,tag,enc].map(b=>b.toString("base64")).join("."); for(let i=0;i<all.length;i+=20000)console.log("CIF"+String(i/20000).padStart(3,"0")+":"+all.slice(i,i+20000));
  await new Promise(r=>process.stdout.write("",r)); process.exit(0) }
// PRESFIX (1 ene, Edwin «Corrige»): quita de la rutina de UN día las presentaciones de UNA forma (p. ej. v) que se sumaron por error. q = "palabras|AAAA-MM-DD|forma"
if (process.env.CODE === "presfix") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const [qw,dia,fo]=String(process.env.Q||"").split("|"); const qs=nz(qw).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("coinciden",us.length);
  if(us.length===1&&dia&&fo){const u=us[0].id,ref=db.collection("users").doc(u).collection("datos").doc("rutina-"+dia),v=(await ref.get()).data()||{};
    const L=v.presL||[],quita=L.filter(p=>(p.f||"")===fo),queda=L.filter(p=>(p.f||"")!==fo);
    await ref.set({presL:queda,presentaciones:queda.length},{merge:true});let n=0;
    for(const p of quita){if(!p.cid)continue;const cr=db.collection("users").doc(u).collection("crm").doc(p.cid),c=(await cr.get()).data()||{};if(c.pf&&c.pf[fo]===dia){const pf=Object.assign({},c.pf);delete pf[fo];await cr.update({pf});n++}}
    console.log("quitadas",quita.length,"quedan",queda.length,"contactos corregidos",n)}
  process.exit(0) }
// IC (20 nov): puntos de rutina por día del mes, solo números (personas como A, B…)
if (process.env.CODE === "ic") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const Qs=String(process.env.Q||"").split("|").map(nz).filter(Boolean);
  const K=["historia","audio","contactos","presentaciones","seguimientos"]; const us=await db.collection("users").get(); let L="A";
  for(const q of Qs){const d=us.docs.find(x=>nz((x.data().registro||{}).nombre).includes(q)); if(!d){console.log(L,"no encontrado");L=String.fromCharCode(L.charCodeAt(0)+1);continue}
    const c=(await db.collection("constancia").doc(d.id).get()).data()||{}; const ds=await db.collection("users").doc(d.id).collection("datos").where("__name__",">=","rutina-2026-11-01").where("__name__","<=","rutina-2026-11-30").get();
    const M={}; ds.docs.forEach(x=>{const v=x.data(); M[x.id.slice(-2)]=K.map(k=>Math.min(+v[k]||0,1)).join("")});
    let tot=0,full=0,line=[]; for(let i=1;i<=20;i++){const k=String(i).padStart(2,"0"),s=M[k]||"00000",n=[...s].reduce((a,b)=>a+ +b,0); if(i<20){tot+=n; if(n===5)full++} line.push(k+":"+s)}
    console.log(L,"const mesPts",c.mesPts,"mesComp",c.mesComp,"mesDias",c.mesDias,"rv",c.rv,"vr",c.vr,"hoy",c.hoy,"fecha",c.fecha,"| días 1-19: pts",tot,"de 95 =",Math.round(tot*100/95)+"%","completos",full);
    console.log(L,line.join(" ")); L=String.fromCharCode(L.charCodeAt(0)+1)} process.exit(0) }
// AUP (19 dic): audio del día de UNA persona (solo índices, fechas y banderas)
if (process.env.CODE === "aup") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const T = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")), L = (T.config.audioDia||{}).l||[], K=x=>x.k||x.ep||x.src, ix=k=>L.findIndex(x=>K(x)===k)+1;
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("coinciden",us.length);
  for(const d of us){ const pf=(await db.doc("users/"+d.id+"/datos/perfil").get()).data()||{}; const au=pf.au||{};
    console.log("au audioHoy#",ix(au.k),"d",au.d,"m5",!!au.m5,"f",!!au.f,"i",au.i??"-","escuchados#",(au.oy||[]).map(ix).join(" "));
    const c=(await db.doc("constancia/"+d.id).get()).data()||{}; const ap=c.aup||{};
    console.log("constancia aup#",ix(ap.k),"p",ap.p,"d",ap.d,"auo#",Object.keys(c.auo||{}).map(ix).join(" "));
    for(const dia of ["2026-12-16","2026-12-17","2026-12-18"]){const r=(await db.doc("users/"+d.id+"/datos/rutina-"+dia).get()).data()||{}; console.log("rut",dia,"audio",r.audio??"-","t",r.t?new Date(r.t).toISOString().slice(0,16):"-","upd",r.updated?new Date(r.updated).toISOString().slice(0,16):"-")}
    const pu=pf.updated||pf.t; console.log("perfil upd",pu?new Date(pu).toISOString().slice(0,16):"-") }
  process.exit(0) }
// RUT (8 dic): rutina de una persona por día (solo números y banderas)
if (process.env.CODE === "declfix") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  // 2 ene 2027: la app quitaba la declaración si el servidor aún no la tenía. Repara días con declaración real (perfil.dec) y rutina en 0.
  const go=(process.env.Q||"")==="go"; const us=(await db.collection("users").get()).docs; let rev=0,fix1=0,fix2=0,comp=0;
  for(const u of us){ const pf=(await db.doc("users/"+u.id+"/datos/perfil").get()).data()||{}; const dc=pf.dec||{}; if(!dc.d||dc.d<"2027-01-01")continue; rev++;
    const dias=[]; if(dc.d==="2027-01-01")dias.push("2027-01-01"); if(dc.d==="2027-01-02"){dias.push("2027-01-02"); if((+dc.r||0)>=2)dias.push("2027-01-01");}
    for(const f of dias){ const ref=db.doc("users/"+u.id+"/datos/rutina-"+f); const sn=await ref.get(); if(!sn.exists)continue; const v=sn.data(); if(v.decl===1)continue;
      const full=(v.historia?1:0)+(v.audio?1:0)+((v.contactos||0)>0?1:0)+((v.presentaciones||0)>0?1:0)+((v.seguimientos||0)>0?1:0)===5; if(full)comp++;
      if(f==="2027-01-01")fix1++; else fix2++; if(go)await ref.set({decl:1,updated:Date.now()},{merge:true}); } }
  console.log("modo",go?"go":"prueba","con declaracion en enero",rev,"reparados 1 ene",fix1,"reparados 2 ene",fix2,"de ellos con los 5 puntos",comp); process.exit(0) }
if (process.env.CODE === "rut") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("coinciden",us.length);
  for(const d of us){const c=(await db.doc("constancia/"+d.id).get()).data()||{}; {const pf=(await db.doc("users/"+d.id+"/datos/perfil").get()).data()||{};const au=pf.au||{};console.log("au k",au.k,"d",au.d,"m5",au.m5,"f",au.f,"oy",(au.oy||[]).length,"r",au.r,"dec",(pf.dec||{}).d,"np.d",JSON.stringify((pf.np||{}).d||{}).slice(-60))} console.log("const hoy",c.hoy,"fecha",c.fecha,"rr",c.rr,"rv",c.rv,"vr",c.vr,"vn",c.vn,"vu",JSON.stringify(c.vu||null),"mesComp",c.mesComp);
    const ds=await db.collection("users").doc(d.id).collection("datos").where("__name__",">=","rutina-"+new Date(Date.now()-5*864e5).toISOString().slice(0,10)).where("__name__","<=","rutina-2099").get();
    ds.docs.forEach(x=>{const v=x.data(); console.log(x.id.slice(7),"hist",v.historia??"-","hAtr",v.hAtr??"-","hFly",v.hFly??"-","audio",v.audio??"-","cont",v.contactos??"-","conL",(v.conL||[]).length,"pres",v.presentaciones??"-","presL",(v.presL||[]).length,"seg",v.seguimientos??"-","segL",(v.segL||[]).length,"decl",v.decl??"-","upd",v.updated?new Date(v.updated).toISOString().slice(0,16):(v.t?new Date(v.t).toISOString().slice(0,16):"-"))})}
  process.exit(0) }
if (process.env.CODE === "rutfix" || process.env.CODE === "rutfixd") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  // Marca a mano contactos/presentación/seguimiento en la rutina de UN día de UNA persona.
  // Q = "palabras,del,socio|AAAA-MM-DD|c:h1.h2|p:h1.h2|s:h1.h2" (h = sha256 de cada palabra del prospecto, 10 hex): sin nombres en el log.
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); const hw=w=>crypto.createHash("sha256").update(w).digest("hex").slice(0,10);
  const [uq,dia,...ps]=String(process.env.Q||"").split("|"); const qs=nz(uq).split(",").filter(Boolean);
  const us=(await db.collection("users").get()).docs.filter(x=>qs.every(w=>nz((x.data().registro||{}).nombre).includes(w))); console.log("socio coinciden",us.length); if(us.length!==1||!/^\d{4}-\d{2}-\d{2}$/.test(dia))process.exit(0);
  const uid=us[0].id, crm=(await db.collection("users").doc(uid).collection("crm").get()).docs;
  const ref=db.doc("users/"+uid+"/datos/rutina-"+dia), cur=(await ref.get()).data()||{}; const up={};
  // "n:BASE64" = crear el contacto (sin teléfono) en etapa Presentación con fecha de ese día, presentado 1 a 1; luego se puede usar en c/p/s por sus palabras.
  const t0=Date.parse(dia+"T20:00:00Z");
  for(const p of ps.filter(x=>x.startsWith("n:"))){const nm=Buffer.from(p.slice(2),"base64").toString("utf8").trim().slice(0,60); if(!nm)continue;
    const W=nz(nm).split(/\s+/); if(crm.some(d=>{const X=nz(d.data().name).split(/\s+/);return W.every(w=>X.includes(w))})){console.log("ya existía");continue}
    const r=db.collection("users").doc(uid).collection("crm").doc(); const doc={name:nm,phone:"",cc:"",stage:"Presentación",note:"",next:"",creado:t0,updated:t0,stT:t0,presD:dia,pf:{u:dia},pres:{t:t0,como:"u"},seg:[{t:t0,k:"st",n:"Etapa: Presentación (marcado a mano)"}]};
    if(process.env.CODE==="rutfix"){await r.set(doc);console.log("contacto creado")} crm.push({id:r.id,data:()=>doc}); }
  // "a:1" = marcar el audio del día (rutina + perfil.au del audio que tenía ese día).
  const aK=(ps.find(x=>x.startsWith("a:"))||"").slice(2); if(aK){up.audio=1; const pr=db.doc("users/"+uid+"/datos/perfil"), pf=(await pr.get()).data()||{}, au={...(pf.au||{})};
    console.log("audio del día", au.d===dia?"sí":"no", "terminado", !!au.f);
    if(aK!=="1"){au.k=aK;au.d=dia} if(au.d===dia&&au.k){au.m5=true;au.f=true;au.oy=Array.isArray(au.oy)?au.oy:[];if(!au.oy.includes(au.k))au.oy.push(au.k);
      if(process.env.CODE==="rutfix"){await pr.set({au},{merge:true});console.log("perfil audio guardado")}}}
  for(const p of ps.filter(x=>!x.startsWith("n:")&&!x.startsWith("a:"))){const [k,hs]=p.split(":"); const H=(hs||"").split(".").filter(Boolean);
    const m=crm.filter(d=>{const W=nz(d.data().name).split(/\s+/).map(hw);return H.length&&H.every(h=>W.includes(h))}); console.log("punto",k,"contactos que coinciden",m.length); if(m.length!==1)continue;
    const c=m[0], it={cid:c.id,n:String(c.data().name||"").slice(0,60)};
    if(k==="c"){const L=(cur.conL||[]).filter(x=>x.cid!==c.id).concat([it]);up.conL=L;up.contactos=Math.max(cur.contactos||0,L.length)}
    if(k==="p"){const L=(cur.presL||[]).filter(x=>x.cid!==c.id).concat([{...it,f:"u"}]);up.presL=L;up.presentaciones=Math.max(cur.presentaciones||0,L.length)}
    if(k==="s"){const L=(cur.segL||[]).filter(x=>x.cid!==c.id).concat([it]);up.segL=L;up.seguimientos=Math.max(cur.seguimientos||0,L.length)}}
  console.log("campos a guardar",Object.keys(up).join(","));
  if(process.env.CODE==="rutfix"&&Object.keys(up).length){await ref.set(up,{merge:true});console.log("guardado")}
  process.exit(0)}
if (process.env.CODE === "pwx") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
  // Pone una contraseña nueva a UNA cuenta (palabras en Q). La contraseña sale SOLO cifrada con PK.
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  if(!process.env.PK||qs.length<2){console.log("falta pk o q");process.exit(0)}
  const lst=(await getAuth().listUsers(1000)).users; const hit=lst.filter(u=>qs.every(w=>nz(u.email+" "+(u.displayName||"")).includes(w)));
  console.log("coinciden",hit.length); if(hit.length!==1)process.exit(0);
  const A="abcdefghjkmnpqrstuvwxyz",D="23456789",rb=crypto.randomBytes(16);let pw="";for(let i=0;i<5;i++)pw+=A[rb[i]%A.length];pw=pw[0].toUpperCase()+pw.slice(1);for(let i=5;i<9;i++)pw+=D[rb[i]%D.length];
  await getAuth().updateUser(hit[0].uid,{password:pw}); const u2=await getAuth().getUser(hit[0].uid); console.log("listo","proveedores",u2.providerData.map(p=>p.providerId).join("+"),"verificado",u2.emailVerified);
  const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(JSON.stringify({pw})),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();
  const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);console.log("CIF000:"+[ek,iv,tag,enc].map(x=>x.toString("base64")).join("."));
  process.exit(0)}
if (process.env.CODE === "apx") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const lst=(await getAuth().listUsers(1000)).users; const adm=lst.find(u=>nz(u.email)==="edwing.go@gmail.com");
  const hit=lst.filter(u=>{const c=u.customClaims||{};return c.ap===false&&c.nr&&qs.every(w=>nz(u.email+" "+(u.displayName||"")).includes(w))});
  console.log("coinciden",hit.length); if(hit.length===1){await db.doc("aprob/"+hit[0].uid).set({ok:true,por:adm.uid,t:Date.now()});console.log("aprobada a mano")}
  process.exit(0)}
if (process.env.CODE === "nrc") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const lst=await getAuth().listUsers(1000), d3=Date.parse("2026-12-03T16:46:00Z"); let n=0,n3=0,ent=0;
  for(const u of lst.users){const c=u.customClaims||{}; if(!(c.ap===false&&c.nr))continue; n++; if(Date.parse(u.metadata.lastSignInTime||0)>d3){n3++;}}
  console.log("sin registro bloqueadas (nr)",n,"entraron despues del 3 dic",n3); process.exit(0)}
if (process.env.CODE === "ahc") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  // ¿Esta persona sale como ahorro pendiente en la app? Solo banderas, sin datos personales.
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const {ahKe,ahKw}=await import("./aprobar.mjs"); const T=JSON.parse((await import("fs")).readFileSync("../../data/team.json","utf8")); const A=(T.config||{}).ahorro||{}, K=A.k||{};
  console.log("lista ahorro actualizada",A.v||"-","cuantos",Object.keys(K).length);
  const lst=await getAuth().listUsers(1000);
  for(const u of lst.users){const d=(await db.doc("users/"+u.uid).get()).data()||{}; const r=d.registro||{};
    if(![u.email,u.displayName,r.nombre].some(x=>qs.every(w=>nz(x).includes(w))))continue;
    const ks={cuenta:ahKe(u.email),regCorreo:ahKe(r.correo),wa:ahKw(r.whatsapp)};
    console.log("persona",JSON.stringify(Object.fromEntries(Object.entries(ks).map(([k,v])=>[k,v?(K[v]!==undefined?("PENDIENTE "+JSON.stringify(K[v]).slice(0,40)):"no esta"):"sin dato"]))));}
  process.exit(0)}
if (process.env.CODE === "acc") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const qs=nz(process.env.Q).split(",").filter(Boolean);
  const {ahKe,ahKw}=await import("./aprobar.mjs"); const T=JSON.parse((await import("fs")).readFileSync("../../data/team.json","utf8")); const C=T.config||{};
  const acts=(T.activaciones||[]).filter(a=>qs.every(w=>nz(a.socio||a.nombre||a.n).includes(w)));
  console.log("activaciones que coinciden",acts.length,acts.map(a=>JSON.stringify({f:(a.fecha||a.t||"").slice(0,16),pq:a.paquete||a.plan||"-",ek:!!a.ek,wk:!!a.wk,ps:!!a.ps,sc:!!a.sc})).join(" "));
  const AK=new Set(acts.flatMap(a=>[a.ek,a.wk].filter(Boolean)));
  let i=0; const lst=await getAuth().listUsers(1000);
  for(const u of lst.users){const d=(await db.doc("users/"+u.uid).get()).data()||{}; const r=d.registro||{};
    const hay=[u.email,u.displayName,r.nombre,r.correo].some(x=>qs.every(w=>nz(x).includes(w))); if(!hay)continue; i++;
    const prov=u.providerData.map(p=>p.providerId).join("+");
    const ks={cuenta:ahKe(u.email),regCorreo:ahKe(r.correo),wa:ahKw(r.whatsapp)};
    console.log("cuenta",i,"proveedor",prov,"correoVerificado",u.emailVerified,"desactivada",u.disabled,"creada",u.metadata.creationTime,"ultimoAcceso",u.metadata.lastSignInTime,
      "claims",JSON.stringify(u.customClaims||{}),"docUsers",!!Object.keys(d).length,"registrado",!!r.nombre,"apE",d.apE||"-","apX",d.apX||"-","apSH",JSON.stringify(d.apSH||null),"apRe",!!d.apRe,"del",!!d.del,
      "invId",!!r.invId,"planPor",r.planPor||"-","plan",r.plan||"-","patUid",!!r.patrocinadorUid,"regCorreo=cuenta",nz(r.correo)===nz(u.email),
      "huellaEnActivacion",JSON.stringify(Object.fromEntries(Object.entries(ks).map(([k,v])=>[k,v?AK.has(v):"sin dato"]))));
    const ap=(await db.doc("aprob/"+u.uid).get()).data(); console.log("  aprob pendiente",!!ap);
  }
  console.log("cuentas",i); process.exit(0)}
if (process.env.CODE === "persona") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const q=nz(process.env.Q);
  const us=await db.collection("users").get(); let i=0;
  for(const d of us.docs){const r=d.data().registro||{}; if(!nz(r.nombre).includes(q)&&!nz(d.data().email).includes(q))continue; i++;
    const c=(await db.collection("constancia").doc(d.id).get()).data()||{}; const a=d.data().actividad||{};
    console.log("cuenta",i,"apE",d.data().apE||"-","registrado",!!r.nombre,"patrocinadorUid",!!r.patrocinadorUid,"linea",(r.linea||[]).length,"plan",r.plan||"-",
      "constancia",!!Object.keys(c).length,"mes",c.mes||"-","mesPts",c.mesPts??"-","mesComp",c.mesComp??"-","vr",c.vr??"-","hoy",c.hoy??"-",
      "diasSinApp",a.t?Math.round((Date.now()-a.t)/864e5):"-","fotosOculto",!!((await db.collection("fotos").doc(d.id).get()).data()||{}).oculto);
    try{const {ahKe,ahKw}=await import("./aprobar.mjs");const T=JSON.parse((await import("fs")).readFileSync("../../data/team.json","utf8"));const K=((T.config||{}).ahorro||{}).k||{};
      const ks=[["correoCuenta",ahKe(d.data().email)],["correoInc",ahKe(r.correo)],["whatsapp",ahKw(r.whatsapp)]];
      console.log("  ahorro",ks.map(([n,k])=>n+":"+(k?(K[k]?"PENDIENTE gracia "+K[k].slice(0,10):"al dia"):"sin dato")).join(" | "),"rango",r.rango||"-","apE",d.data().apE||"-");}catch(e){console.log("  ahorro err",e.message)}}
  const rd=await db.collection("red").get(); let j=0; rd.docs.forEach(x=>{const v=x.data(); if(nz(v.n).includes(q)){j++;console.log("red",j,"tipo",v.t,"plan",v.pl||"-","enApp",!!v.u)}});
  console.log("cuentas",i,"red",j); process.exit(0)}
if (process.env.CODE === "sis") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const nz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); const q=nz(process.env.Q); const mes=new Date(Date.now()).toISOString().slice(0,7);
  const g=(await db.doc("sisPriv/grupo").get()).data()||{}, gl=((await db.doc("team/liderazgo").get()).data()||{}).grupo||{};
  console.log("mesUTC",mes,"sisPriv.grupo m",g.m||"-","link",!!g.link,"team.liderazgo.grupo m",gl.m||"-");
  for(const d of (await db.collection("users").get()).docs){const x=d.data()||{},r=x.registro||{}; if(!nz(r.nombre).includes(q))continue;
    let cl={}; try{cl=(await getAuth().getUser(d.id)).customClaims||{}}catch(e){cl={err:e.code}}
    const c=(await db.doc("constancia/"+d.id).get()).data()||{};
    console.log("cuenta","apE",x.apE||"-","claims",JSON.stringify({ap:cl.ap,sis:cl.sis,pv:!!cl.pv,rv:!!cl.rv}),"comp",JSON.stringify({mes:(x.comp||{}).mes,no:(x.comp||{}).no,vol:(x.comp||{}).vol}),"constComp",JSON.stringify({mes:(c.comp||{}).mes,no:(c.comp||{}).no}),"lzG",JSON.stringify(x.lzG||null),"mesPts",c.mesPts??"-","mesComp",c.mesComp??"-","diasMes",new Date().getUTCDate()); const nn=nz(r.nombre); console.log("palabras",nn.split(/\s+/).length,"tiene:",["odett","isaguirre","aguirre","aguilar"].map(w=>w+"="+nn.includes(w)).join(" "),"fecha",r.fecha||"-"); if(process.env.PK){const out=JSON.stringify({n:r.nombre||"",nr:r.nombreRanking||""});const k=crypto.randomBytes(32),iv=crypto.randomBytes(12),cc=crypto.createCipheriv("aes-256-gcm",k,iv),zz=(await import("zlib")).gzipSync(out),enc=Buffer.concat([cc.update(zz),cc.final()]),tag=cc.getAuthTag();const ek=crypto.publicEncrypt({key:"-----BEGIN PUBLIC KEY-----\n"+process.env.PK+"\n-----END PUBLIC KEY-----",oaepHash:"sha256"},k);console.log("CIF000:"+[ek,iv,tag,enc].map(x=>x.toString("base64")).join("."))}}
  { const su=(await db.doc("team/sisU").get()).data()||{}; console.log("sisU.n",su.n,"sin",(su.sin||[]).length,"ellaEnSin",(su.sin||[]).some(n=>nz(n).includes(q)||nz(n).includes("isaguirre")),"sisU.t",su.t?new Date(su.t).toISOString():"-"); }
  process.exit(0)}
if (process.env.CODE === "salayo") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore(); const q = (process.env.Q||"").toLowerCase();
  const us = await db.collection("users").get(); let i = 0;
  for (const u of us.docs) { const n = ((u.data().registro||{}).nombre||"").toLowerCase(); if (!q || !n.includes(q)) continue; i++;
    const sd = await db.collection("users/"+u.id+"/sala").get(); const all = sd.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.t||0)-(a.t||0));
    const yo = all.map((x,k)=>({k,x})).filter(o=>o.x.c==="yo"); const c = (await db.doc("constancia/"+u.id).get()).data()||{};
    console.log("persona", i, "docs sala", all.length, "yo", yo.length, yo.map(o=>"[pos "+o.k+" pct "+(o.x.pct||0)+" fin "+(o.x.motivo==="fin"?1:0)+" pulso "+(o.x.pulso?1:0)+"]").join(" "), "svY", c.svY||null); }
  process.exit(0); }
if (process.env.CODE === "fotos") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const Q = (process.env.Q || "mayckol,nancy").split(","), o = {};
  for (const d of (await db.collection("fotos").get()).docs) { const x = d.data() || {}, n = String(x.invNombre || x.nombre || x.rk || "").toLowerCase(); if (Q.some(q => n.includes(q)) && x.img) { let im = x.img; if (x.g) { const g = (await db.doc("fotoG/" + d.id).get()).data(); if (g && g.img) im = g.img } o[n] = im } }
  const out = JSON.stringify(o), k = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", k, iv), zz = (await import("zlib")).gzipSync(out), enc = Buffer.concat([c.update(zz), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: "-----BEGIN PUBLIC KEY-----\n" + process.env.PK + "\n-----END PUBLIC KEY-----", oaepHash: "sha256" }, k);
  console.log("fotos", Object.keys(o).length); const all = [ek, iv, tag, enc].map(b => b.toString("base64")).join("."); for (let i = 0; i < all.length; i += 20000) console.log("CIF" + String(i / 20000).padStart(3, "0") + ":" + all.slice(i, i + 20000));
  await new Promise(r => process.stdout.write("", r)); process.exit(0) }
// 24 nov: TEMA DEL LÍDER. Solo fechas (nada personal): por Training próximo, la hora más reciente en que algún ponente mandó o cambió su tema.
if (process.env.CODE === "tema") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const mA = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 7), mB = new Date(Date.now() + 4 * 864e5 - 6 * 36e5).toISOString().slice(0, 7), hoy = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);
  for (const m of [...new Set([mA, mB])]) { const S = ((await db.doc("turnos/" + m).get()).data() || {}).s || {};
    for (const id in S) { if (id.slice(0, 10) < hoy || !/action-leaders-training/.test(id)) continue; const T = S[id].tm || {}; let mx = 0, n = 0;
      for (const u in T) { const x = T[u] || {}; if (x.ts) n++; mx = Math.max(mx, +x.ts || 0, +x.camT || 0); }
      console.log("TEMA", id, "ponentes_con_tema", n, "ultimo", mx); } }
  process.exit(0) }
if (process.env.CODE === "lzc") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const U = (await db.collection("users").get()).docs.map(d => { const x = d.data() || {}, r = x.registro || {}, a = x.actividad || {};
    return { u: d.id, n: r.nombre || "", pl: r.plan || "", pp: r.planPor || "", f: r.fecha || "", rg: r.rango || "", li: r.linea || [], pu: r.patrocinadorUid || "", ap: x.apE || "", at: a.t || 0, sa: x.soloAdm || 0, ir: (x.ir || {}).p || null, irm: (x.ir || {}).med || null } });
  const cr = (d0 => d0.j ? JSON.parse(d0.j) : (d0.m || {}))((await db.doc("team/constres").get()).data() || {});
  const lid = (await db.doc("team/liderazgo").get()).data() || {};
  const red = (await db.collection("red").get()).docs.map(d => { const x = d.data() || {}; return { k: d.id, n: x.n, t: x.t, pl: x.pl, lv: x.lv, sp: x.sp, u: x.u || "", ek: x.ek || "", wk: x.wk || "", an: x.an || [], au: x.au || [], dp: x.dp || "", in: x.in || "" } });
  const out = JSON.stringify({ U, cr, lid: { L: lid.L || {}, asis: lid.asis || null }, red, t: Date.now() });
  const k = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", k, iv), zz = (await import("zlib")).gzipSync(out), enc = Buffer.concat([c.update(zz), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: "-----BEGIN PUBLIC KEY-----\n" + process.env.PK + "\n-----END PUBLIC KEY-----", oaepHash: "sha256" }, k);
  console.log("usuarios", U.length, "constancia", Object.keys(cr).length, "red", red.length);
  const all = [ek, iv, tag, enc].map(b => b.toString("base64")).join("."); for (let i = 0; i < all.length; i += 20000) console.log("CIF" + String(i / 20000).padStart(3, "0") + ":" + all.slice(i, i + 20000));
  await new Promise(r => process.stdout.write("", r)); process.exit(0) }
if (process.env.CODE === "analisis") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const U = (await db.collection("users").get()).docs.map(d => { const x = d.data() || {}, r = x.registro || {}, a = x.actividad || {}, ir = x.ir || {};
    return { u: d.id, n: r.nombre || "", pl: r.plan || "", f: r.fecha || "", rg: r.rango || "", ap: x.apE || "", a: { hoy: a.hoy, racha: a.racha, dias7: a.dias7, semana: a.semana, t: a.t, emb: a.emb ? a.emb.c : null, crm: a.crm }, ir: ir.p || null, sa: x.soloAdm || 0 } });
  const crD = (await db.doc("team/constres").get()).data() || {}; crD.b = crD.bt || crD.b; let cr = crD.j ? JSON.parse(crD.j) : (crD.m || {});
  // 27 dic: si el resumen tiene más de 6 h (constres con error), lee la colección completa.
  if (!(+crD.b > Date.now() - 6 * 36e5)) { cr = {}; (await db.collection("constancia").get()).docs.forEach(d => cr[d.id] = d.data()); console.log("constancia directa (resumen viejo)"); }
  const mA = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 7), mB = new Date(Date.now() + 9 * 864e5 - 6 * 36e5).toISOString().slice(0, 7), tu = { s: {} };
  for (const m of [...new Set([mA, mB])]) Object.assign(tu.s, ((await db.doc("turnos/" + m).get()).data() || {}).s || {});
  const out = JSON.stringify({ U, cr, tu: { s: tu.s || {} }, t: Date.now() });
  const k = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", k, iv), zz = (await import("zlib")).gzipSync(out), enc = Buffer.concat([c.update(zz), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: "-----BEGIN PUBLIC KEY-----\n" + process.env.PK + "\n-----END PUBLIC KEY-----", oaepHash: "sha256" }, k);
  console.log("usuarios", U.length, "constancia", Object.keys(cr).length);
  const all = [ek, iv, tag, enc].map(b => b.toString("base64")).join("."); for (let i = 0; i < all.length; i += 20000) console.log("CIF" + String(i / 20000).padStart(3, "0") + ":" + all.slice(i, i + 20000));
  await new Promise(r => process.stdout.write("", r)); process.exit(0) }
if (process.env.CODE === "agenda") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  // Solo CONTEOS de uso de la agenda en los últimos 30 días (nada personal en el log)
  const d30 = Date.now() - 30 * 864e5, f30 = new Date(d30).toISOString().slice(0, 10), C = {}, inc = (k, n = 1) => C[k] = (C[k] || 0) + n, quien = {};
  const ts = x => { const v = x.t || x.creado || x.updated || x.t0 || 0; return typeof v === "number" ? v : (v && v.toMillis ? v.toMillis() : Date.parse(v) || 0) };
  for (const d of (await db.collectionGroup("citas").get()).docs) { const x = d.data() || {}, u = d.ref.parent.parent.id, f = x.fecha || ""; if (f < f30 && ts(x) < d30) continue;
    const k = x.lz ? (x.lzT === "pres" ? "cita_presentacion_negocios" : "cita_lanzamiento") : x.l3 ? "cita_llamada3" : "cita_" + (x.tipo || "otra"); inc(k); (quien[k] = quien[k] || new Set()).add(u) }
  for (const d of (await db.collection("llamadas3").get()).docs) { const x = d.data() || {}; if (ts(x) < d30) continue; const k = x.lz ? (x.lzT === "pres" ? "sol_presentacion_negocios" : "sol_lanzamiento") : "sol_llamada3"; inc(k); (quien[k] = quien[k] || new Set()).add(x.de || "") }
  for (const d of (await db.collection("agendaEv").get()).docs) { const x = d.data() || {}; if ((x.fecha || "") < f30 && ts(x) < d30) continue; const k = "ev_" + (x.tipo === "gran" ? (x.bx ? "business" : "evento") : x.tipo || "otro"); inc(k); (quien[k] = quien[k] || new Set()).add(x.cre || "") }
  for (const d of (await db.collectionGroup("sala").get()).docs) { if (!d.id.startsWith("v_")) continue; const x = d.data() || {}; if (ts(x) < d30) continue; const u = d.ref.parent.parent.id; if (x.c === "yo") continue; inc("pv_abierta"); (quien.pv_abierta = quien.pv_abierta || new Set()).add(u) }
  for (const k of Object.keys(C).sort((a, b) => C[b] - C[a])) console.log("USO", k.padEnd(28), String(C[k]).padStart(5), "socios", quien[k] ? quien[k].size : 0);
  process.exit(0) }
if (process.env.CODE === "decl") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  for (const em of ["edwing.go@gmail.com","garciagoedwin@gmail.com"]) { try { const u = await getAuth().getUserByEmail(em); const p = (await db.doc("users/"+u.uid+"/datos/perfil").get()).data() || {};
    console.log(em.slice(0,4), "dec", JSON.stringify(p.dec||null), "decA.d", (p.decA||{}).d||null, "decG", p.decG||null) } catch (e) { console.log(em.slice(0,4), "err", e.code||e.message) } }
  process.exit(0) }
if (process.env.CODE === "camp") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
  const u = (await db.collection("users").where("email", "==", "edwing.go@gmail.com").limit(1).get()).docs[0];
  const C = (await db.collection(`users/${u.id}/crm`).where("cat", "array-contains", "camp").get()).docs.map(d => d.data()).sort((a, b) => (a.creado || 0) - (b.creado || 0));
  const h = t => t ? new Date(t - 6 * 36e5).toISOString().slice(5, 16).replace("T", " ") : "-";
  C.forEach((c, i) => console.log("#" + (i + 1), "etapa:", c.stage, "· gc.p:", (c.gc || {}).p ?? "-", "· gc pasos:", Object.keys((c.gc || {}).t || {}).join(",") || "-", "· fl:", Object.keys((c.fl || {}).h || {}).join(",") || "-", "· seg:", (c.seg || []).length, "· ultSeg:", c.ultSeg || "-", "· rep:", (c.rep || {}).st || "-", "· creado:", h(c.creado), "· upd:", h(c.updated)));
  process.exit(0); }
if (process.env.CODE === "rep") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore(), now = Date.now();
  for (const mail of ["edwing.go@gmail.com", "garciagoedwin@gmail.com"]) { const q = await db.collection("users").where("email", "==", mail).limit(1).get(); if (q.empty) { console.log(mail[0], "sin cuenta"); continue; }
    const uid = q.docs[0].id, C = (await db.collection(`users/${uid}/crm`).where("cat", "array-contains", "camp").get()).docs;
    const cnt = {}; let rp = 0; for (const d of C) { const r = d.data().rep; cnt[r ? (r.st || "?") : "sin"] = (cnt[r ? (r.st || "?") : "sin"] || 0) + 1; if (d.data().repP === true) rp++; }
    console.log("cuenta", mail[0], "camp", C.length, "repP", rp, JSON.stringify(cnt));
    const A = (await db.collection(`users/${uid}/crm`).orderBy("updated", "desc").limit(4).get()).docs.map(d => { const x = d.data(); return Math.round((now - (x.updated || 0)) / 60000) + "m/" + (x.stage || "") + "/camp:" + (Array.isArray(x.cat) && x.cat.includes("camp") ? 1 : 0) + "/rep:" + (x.rep ? x.rep.st : "-") + "/id:" + d.id.slice(0, 2); });
    const U = (await db.doc(`users/${uid}`).get()).data() || {}, at = (U.actividad || {}).t, cs = ((await db.doc(`constancia/${uid}`).get()).data() || {}).u;
    console.log(" crm ultimos cambios hace (min)", A.join(","), "· actividad hace", at ? Math.round((now - at) / 60000) : "-", "· constancia hace", cs ? Math.round((now - cs) / 60000) : "-");
    const rec = C.map(d => ({ id: d.id, ...d.data() })).filter(x => x.rep && now - (x.rep.t || 0) < 864e5).sort((a, b) => b.rep.t - a.rep.t);
    for (const x of rec.slice(0, 15)) { let ex = "-", st = ""; if (x.rep.u) { const t = await db.doc(`users/${x.rep.u}/crm/${x.id}`).get(); ex = t.exists ? "si" : "NO"; st = t.exists ? (t.data().stage || "") : ""; }
      console.log(" hace", Math.round((now - x.rep.t) / 60000), "min · st", x.rep.st, "· repP", x.repP, "· upd hace", Math.round((now - (x.updated || 0)) / 60000), "min · copia", ex, st); } }
  process.exit(0); }
if (process.env.CODE === "reloj") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore(); const m = (await db.doc("push_meta/reloj").get()).data() || {}, c = (await db.doc("team/constres").get()).data() || {}; console.log("reloj hace", m.u ? Math.round((Date.now() - m.u) / 60000) + " min" : "-", "· estados", JSON.stringify(m.e || {}), "· diarios", JSON.stringify(m.d || {}), "· constres hace", (c.bt||c.b) ? Math.round((Date.now() - (c.bt||c.b)) / 60000) + " min" : "-"); process.exit(0); }
if (process.env.CODE === "lluvia") { initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const m = (await getFirestore().doc("push_meta/lluvia").get()).data() || {}; console.log("lluvia fx:", JSON.stringify(m.fx || null), "· hace", m.fx ? Math.round((Date.now() - m.fx.t) / 60000) + " min" : "-"); process.exit(0); }
const sa = JSON.parse(process.env.FIREBASE_SA), tk = (await cert(sa).getAccessToken()).access_token, H = { Authorization: "Bearer " + tk };
const B = "https://firebaserules.googleapis.com/v1/";
const rel = await (await fetch(B + "projects/" + sa.project_id + "/releases/cloud.firestore", { headers: H })).json();
const rs = await (await fetch(B + rel.rulesetName, { headers: H })).json();
const prod = ((rs.source || {}).files || [])[0]?.content || "", resp = fs.readFileSync("../../respaldo/firestore.rules", "utf8");
const n = t => t.replace(/\s+/g, " ").trim();
console.log("Publicadas:", rel.updateTime, "· líneas:", prod.split("\n").length);
console.log("Iguales al respaldo:", n(prod) === n(resp));
console.log("Tiene lleg:", prod.includes("/lleg/"), "· lectura del invitador:", prod.includes("resource.data.get('de', '') == request.auth.uid"));
