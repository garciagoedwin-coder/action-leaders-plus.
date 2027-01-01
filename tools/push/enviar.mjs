// Avisos (notificaciones push) de Action Leaders.
// Corre en Firebase (functions/reloj.js, cada 15 min, 23 nov) o en GitHub Actions a mano con el secreto FIREBASE_SA (NUNCA en el repo).
//   node enviar.mjs racha            → 7:00 p.m. HN: a quien no ha completado su rutina hoy
//   node enviar.mjs racha2           → 9:30 p.m. HN: solo racha de 3+ días que está por perderse
//   node enviar.mjs inact            → 8:30 a.m. HN: miembros con ahorro pendiente que se inactivan en ≤7 días (patrocinador + líderes TL+ arriba)
//   node enviar.mjs inc1|inc2         → incentivo (config.incentivo): 9:00 a.m. y 7:05 p.m. HN
//   node enviar.mjs act VIEJO NUEVO  → socios nuevos (compara dos versiones de data/team.json)
// DRY=1 → no manda nada, solo imprime. Nunca incluye teléfonos, notas ni dinero.
import fs from "node:fs";

const APP = "https://actionleadersplus.com/";
const ICON = APP + "icon-192.png";

// ---------- utilidades puras (se prueban sin Firebase) ----------
export const hoyHN = (ms = Date.now()) => new Date(ms - 6 * 3600e3).toISOString().slice(0, 10);
export const ayerHN = (ms = Date.now()) => hoyHN(ms - 864e5);
export const nrm = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const wsim = (x, y) => x === y || (Math.min(x.length, y.length) >= 4 && lev(x, y) <= 1);
const words = t => nrm(t).split(" ").filter(w => w.length > 1 && !["de", "del", "la", "los", "y"].includes(w));
// Mismo nombre: todas las palabras del nombre corto (mín. 2) están en el largo.
export const mismoNombre = (a, b) => { const A = words(a), B = words(b); if (A.length < 2 || B.length < 2) return false;
  const [S, L] = A.length <= B.length ? [A, B] : [B, A]; return S.every(w => L.some(v => wsim(w, v))); };
const pick = (arr, seed) => { let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return arr[(h >>> 0) % arr.length]; };
// 29 dic: config.cierreLzSig (plan del mes siguiente) reemplaza a cierreLz desde su «desde», igual que en la app (clSigFix).
export const clSig = C => { try { const g = C && C.cierreLzSig; if (g && g.id && Date.now() >= Date.parse(g.desde) && (!C.cierreLz || C.cierreLz.id !== g.id)) C.cierreLz = g; } catch (e) {} return C; };
const primer = n => { const w = String(n || "").trim().split(/\s+/)[0] || ""; return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""; };

// Estado de la rutina de hoy a partir de constancia/{uid}.
export function estadoRutina(c, hoy, ayer) {
  c = c || {}; const pts = c.fecha === hoy ? Math.round((+c.hoy || 0) / 20) : 0;
  const valida = c.fecha === hoy || (c.fecha === ayer && (+c.hoy || 0) >= 100);
  return { pts: Math.min(5, pts), racha: valida ? (+c.racha || 0) : 0 };
}

// "manana": 7:00 a.m. HN (11 nov, Edwin): a todos, suave, con la competencia del mes (lider = primer nombre del 1.º en volumen).
export function msgManana(uid, c, hoy, ayer, lider) {
  const n = primer(c && c.nombre), seed = uid + hoy + "m";
  return pick([
    { title: `☀️ Buenos días${n ? ", " + n : ""}`, body: `Hoy cuenta para Mi Racha y para el incentivo de viaje. Que sea un gran día.` },
    { title: `☀️ Un nuevo día${n ? ", " + n : ""}`, body: lider ? `${lider} va primero por el incentivo de viaje. Su lugar también se construye hoy.` : `Los 3 primeros de Mi Racha se llevan los Libros Go Pro. Hoy es un buen día para sumar.` },
    { title: `☀️ Buenos días${n ? ", " + n : ""}`, body: `Los 3 primeros de Mi Racha se llevan los Libros Go Pro. Empiece su día con su declaración.` }], seed);
}
// 12 nov (Edwin): el aviso de las 7 a.m. lleva el avance del compromiso del mes a quien lo hizo (sin avisos nuevos).
export const mesUTC = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 7);
export const diasMes = (ms = Date.now()) => { const d = new Date(ms); return Math.max(0, Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - ms) / 864e5)); };
export function compVol(team, nombre) { const r = (team.ranking || []).find(x => nrm(x.nombre) === nrm(nombre)) || (team.ranking || []).filter(x => mismoNombre(x.nombre, nombre)).sort((a, b) => (+b.volumen || 0) - (+a.volumen || 0))[0]; return r ? +r.volumen || 0 : 0; }
const fmtN = v => Number(v || 0).toLocaleString("en-US");
export function msgCompManana(uid, c, team, hoy, ms = Date.now()) {
  const cp = c && c.comp; if (!cp || cp.no || cp.mes !== mesUTC(ms)) return null;
  const meta = +cp.vol || (+cp.act || 0) * 200; if (!meta) return null;
  const n = primer(c.nombre), V = compVol(team, c.nombre || ""), d = diasMes(ms), dd = d === 1 ? "queda 1 día" : `quedan ${d} días`, seed = uid + hoy + "c";
  if (V >= meta) return pick([
    { title: `🏆 ¡Ya cumplió su compromiso${n ? ", " + n : ""}!`, body: `Lleva ${fmtN(V)} de ${fmtN(meta)} pts. Vaya por más: hoy también suma 🔥` },
    { title: `🏆 Compromiso cumplido${n ? ", " + n : ""}`, body: `${fmtN(V)} pts de ${fmtN(meta)}. Su ejemplo arrastra al equipo. ¡A superarlo! 💪` }], seed);
  if (!V) return pick([
    { title: `☀️ Buenos días${n ? ", " + n : ""}`, body: `Su compromiso de ${fmtN(meta)} pts empieza con una presentación hoy. ${dd[0].toUpperCase() + dd.slice(1)} 🎯` },
    { title: `🎯 Su compromiso: ${fmtN(meta)} pts`, body: `${n ? n + ", h" : "H"}oy es un gran día para su primera activación del mes. ${dd[0].toUpperCase() + dd.slice(1)}.` }], seed);
  return pick([
    { title: `☀️ Buenos días${n ? ", " + n : ""}`, body: `Su compromiso: ${fmtN(V)} de ${fmtN(meta)} pts. Le faltan ${fmtN(meta - V)} y ${dd}. ¡Hoy suma! 🎯` },
    { title: `🎯 Va en ${fmtN(V)} de ${fmtN(meta)} pts`, body: `${n ? n + ", l" : "L"}e faltan ${fmtN(meta - V)} para cumplir su compromiso y ${dd}. Una presentación hoy lo acerca 💪` }], seed);
}
// Quien cruza su compromiso en este ciclo (volumen viejo < meta ≤ volumen nuevo). C = constancia por uid.
export function compCumplidos(viejo, nuevo, C, users, ms = Date.now()) {
  const mes = mesUTC(ms), out = [];
  for (const [uid, c] of Object.entries(C || {})) {
    const cp = c && c.comp; if (!cp || cp.no || cp.mes !== mes) continue;
    const meta = +cp.vol || (+cp.act || 0) * 200; if (!meta) continue;
    const u = (users || []).find(x => x.uid === uid), nm = (u && u.registro && u.registro.nombre) || c.nombre || ""; if (!nm) continue;
    const a = compVol(viejo, nm), b = compVol(nuevo, nm);
    if (a < meta && b >= meta) out.push({ uid, nombre: nm, meta, v: b, linea: [...new Set(((u && u.registro && u.registro.linea) || []).filter(Boolean))].slice(0, 6) });
  }
  return out;
}
// 23 nov (Edwin): Compromiso de líderes (config.cierreLz). Misma cuenta que clCalc de la app.
// 25 nov (Edwin): TODO cuenta para la meta. Comprometido → personal; miembro del Sistema que YA estaba (con o sin compromiso) → personal suyo;
// quien no estaba (o entró con esa activación) → equipo del primer miembro del Sistema de su línea de arriba; nadie arriba → solo meta (k "g").
const apHu = uid => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode("alp|cu:" + uid)) { h = (h ^ b) >>> 0; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0").slice(0, 6); };
export function clSrv(team, C, users, ms = Date.now()) {
  const c = clSig(team.config || {}).cierreLz; if (!c || !c.id) return null;
  const d = Date.parse(c.desde), h = Date.parse(c.hasta); if (!(ms >= d && ms <= h + 18 * 36e5)) return null;
  const al = (team.config || {}).alias || {}, ig = (a, b) => !!(a && b) && (mismoNombre(a, b) || mismoNombre(al[a] || a, b) || mismoNombre(a, al[b] || b) || nrm(a) === nrm(b));
  const PKV = { Starter: 50, Classic: 200, Premium: 500 }, P = {}, E = {}, act = {}, lim = +(((team.config || {}).calificacion || {}).lider) || 200;
  const L = Object.entries(C || {}).filter(([, x]) => x.cl && x.cl.id === c.id && !x.cl.no && !x.cl.ns).map(([uid, x]) => { const u = (users || []).find(v => v.uid === uid) || {}, r = u.registro || {};
    return { uid, n: r.nombre || x.nombre || "", p: +x.cl.p || 0, e: +x.cl.e || 0, ns: [r.nombre, r.nombreRanking, x.nombre].filter(Boolean) }; });
  const S = new Set(L.map(x => x.uid)), ACT = (team.activaciones || []).filter(a => !a.ps && !a.sc && PKV[a.paquete] && a.patrocinador);
  const M = (team.liderazgo || []).map(l => { const ns = [l.nombre, l.nombreRanking].filter(Boolean), cm = L.find(z => z.ns.some(n => ns.some(m => ig(n, m))));
    let u = cm ? cm.uid : null; if (!u) { const f = (users || []).filter(v => v.registro && ns.some(m => ig(v.registro.nombre, m))); if (f.length === 1) u = f[0].uid; }
    return { l, ns, u, k: u || ("n:" + (l.id || l.nombre)) }; });
  const esDe = (m, s) => m.ns.some(n => ig(n, s)), MUid = new Map(M.filter(m => m.u).map(m => [m.u, m]));
  const memAt = (m, t) => { const ym = new Date(t).toISOString().slice(0, 7); if (m.l.auto !== ym) return true; const ini = Date.parse(ym + "-01T00:00:00Z");
    return ACT.reduce((a, x) => { const tx = Date.parse(x.fecha); return tx >= ini && tx < t && esDe(m, x.patrocinador) ? a + PKV[x.paquete] : a; }, 0) >= lim; };
  // 29 nov (Edwin): solo cuentan compromisos de quienes YA estaban en el Sistema al lanzar el reto; al subir por la línea se salta a los no comprometidos.
  const NO = new Set(M.filter(m => m.u && !memAt(m, d)).map(m => m.u)); for (let i = L.length - 1; i >= 0; i--) if (NO.has(L[i].uid)) { S.delete(L[i].uid); L.splice(i, 1); }
  for (const a of ACT) {
    const t = Date.parse(a.fecha); if (!(t >= d && t < h)) continue; const v = PKV[a.paquete], s = a.patrocinador, id = String(a.id || a.socio || t);
    // 27 nov (Edwin): excepción config.cierreLz.eq {idActivación: "Nombre del líder"} → cuenta al equipo de ese líder.
    const ex = (c.eq || {})[id]; if (ex) { const mE = M.find(z => esDe(z, ex)); if (mE) { const z = L.find(y => y.uid === mE.k); E[mE.k] = (E[mE.k] || 0) + v; act[id] = { u: mE.k, un: z ? z.n : mE.l.nombre, k: "e", v, sp: s }; continue; } }
    // 3 dic (Edwin): cierre apalancado confirmado (a.cu = huella de quien lo cerró) → cuenta como si lo hubiera patrocinado él
    const cuU = a.cu ? (users || []).find(u => u.registro && apHu(u.uid) === a.cu) : null;
    const pu = cuU ? [cuU] : usrPat(a, users), pU = pu.length === 1 ? pu[0] : null, ld = (pU && L.find(z => z.uid === pU.uid)) || (cuU ? null : L.find(z => z.ns.some(n => ig(n, s))));
    if (ld) { P[ld.uid] = (P[ld.uid] || 0) + v; act[id] = { u: ld.uid, un: ld.n, k: "p", v }; continue; }
    // 30 nov (Edwin): miembro del Sistema sin compromiso → sube como equipo al primer comprometido de su línea.
    const f = pU ? [pU] : (users || []).filter(u => u.registro && ig(u.registro.nombre, s)); let ok = false;
    // 4 dic (Edwin): patrocinador sin app → sube por su propia activación (quién lo patrocinó), hasta 6 niveles.
    if (!f.length && !cuU) { let sp = s; for (let k = 0; k < 6 && !f.length; k++) { const q = ACT.concat((team.activaciones || []).filter(x => !ACT.includes(x))).find(x => x.socio && x.patrocinador && ig(x.socio, sp) && !ig(x.patrocinador, sp)); if (!q) break;
      const qu = usrPat(q, users); if (qu.length === 1) { f.push(qu[0]); break; } sp = q.patrocinador; const g = (users || []).filter(u => u.registro && ig(u.registro.nombre, sp)); if (g.length === 1) { f.push(g[0]); break; } } }
    if (f.length === 1) for (const u of [f[0].uid].concat(f[0].registro.linea || [])) {
      if (S.has(u)) { const z = L.find(y => y.uid === u); E[u] = (E[u] || 0) + v; act[id] = { u, un: z ? z.n : "", k: "e", v, sp: s }; ok = true; break; }
    }
    if (!ok) act[id] = { u: null, un: "", k: "g", v, sp: s };
  }
  const meta = +c.meta || 20000, lo = Object.values(act).reduce((a, x) => a + x.v, 0);
  return { c, L, P, E, act, meta, lo };
}
export function msgCl(R, a, x) {
  const ld = R.L.find(z => z.uid === x.u), nm = (ld && ld.n) || x.un || (x.k === "g" ? x.sp : ""), w0 = String(nm || "").trim().split(/\s+/).filter(Boolean), n = (w0.length >= 4 ? [w0[0], w0[w0.length - 2]] : w0).join(" ") || "Un líder", lleva = x.u ? (R.P[x.u] || 0) + (R.E[x.u] || 0) : 0, comp = ld ? ld.p + ld.e : 0;
  const quien = x.k === "e" ? `sumó ${fmtN(x.v)} pts con su equipo` : `cerró ${fmtN(x.v)} pts`;
  const pre = comp ? `Ya lleva ${fmtN(lleva)} de ${fmtN(comp)} de su compromiso${lleva >= comp ? " 🏆" : ""}. ` : "";
  return { title: `⚔️ ${n} ${quien}`, body: `${pre}El sistema va ${fmtN(R.lo)} de ${fmtN(R.meta)} pts 🔥` };
}
export function msgCompOk(c, propio) {
  const n = primer(c.nombre);
  return propio ? { title: `🏆 ¡Cumplió su compromiso, ${n}!`, body: `Llegó a ${fmtN(c.v)} de ${fmtN(c.meta)} pts este mes. ¡Vaya por más! 🔥` }
    : { title: `🏆 ${n} cumplió su compromiso`, body: `Llegó a ${fmtN(c.v)} pts de los ${fmtN(c.meta)} que se comprometió. Felicítelo hoy 👏` };
}
// "fin": unos minutos antes de medianoche, a todos los que tienen avisos de racha.
export function msgFin(uid, c, hoy, ayer, ms = Date.now()) {
  const { pts, racha } = estadoRutina(c, hoy, ayer), n = primer(c && c.nombre);
  if (sinDecl(c, hoy)) return { title: `🗣️ ${n ? n + ", s" : "S"}olo le falta su declaración`, body: `Ya tiene sus 5 puntos. Haga su declaración de éxito antes de medianoche para cerrar el día${racha >= 1 ? " y mantener su racha" : ""} 🔥` };
  const d = new Date(ms - 6 * 3600e3), min = Math.max(1, 60 * 24 - (d.getUTCHours() * 60 + d.getUTCMinutes()));
  if (pts >= 5) return { title: `🎉 ¡Día completo${n ? ", " + n : ""}!`, body: `Su rutina de hoy quedó hecha. Mañana va por ${racha + 1} ${racha + 1 === 1 ? "día" : "días"} seguidos 🔥` };
  return { title: `⏰ Quedan ${min} minutos del día`, body: `${n ? n + ", l" : "L"}${pts ? `e ${5 - pts === 1 ? "falta 1 punto" : `faltan ${5 - pts} puntos`}` : "a rutina de hoy todavía está a tiempo"}${racha >= 1 ? ` para mantener su racha de ${racha} ${racha === 1 ? "día" : "días"}` : ""}. ¡Todavía alcanza! 🔥` };
}
// 18 nov: desde el 23 nov la declaración de éxito es requisito del día completo (no suma puntos). hoy = 99 → 5 pts sin declaración.
const sinDecl = (c, hoy) => !!c && c.fecha === hoy && +c.hoy === 99;
export function msgRacha(...a) { if (sinDecl(a[2], a[3])) { const n = primer(a[2].nombre); if (a[0] === "rc3top") return msgRacha0(...a);
    return { title: `🗣️ ${n ? n + ", s" : "S"}olo le falta su declaración`, body: "Ya tiene sus 5 puntos de hoy 💪 Haga su declaración de éxito en la app para cerrar el día completo y cuidar su racha 🔥" }; }
  const m = msgRacha0(...a); if (m) { m.title = m.title[0].toUpperCase() + m.title.slice(1); m.body = m.body[0].toUpperCase() + m.body.slice(1); } return m; }
function msgRacha0(modo, uid, c, hoy, ayer) {
  const { pts, racha } = estadoRutina(c, hoy, ayer);
  const n = primer(c && c.nombre), hola = n ? n + ", " : "", falta = 5 - pts, seed = uid + hoy + modo;
  if (modo === "racha") { // 11 nov (Edwin): 7 p.m. = «Cierre del día», suave
    if (pts >= 5) return pick([
      { title: `🌙 ¡Qué buen día${n ? ", " + n : ""}!`, body: `Completó su rutina 5 de 5. Mañana va por ${racha + 1} días seguidos.` },
      { title: `🌙 Día completo${n ? ", " + n : ""}`, body: "Así se construye un negocio: un día a la vez. Descanse, mañana va por más." }], seed);
    return pick([
      { title: `🌙 ¿Cómo le fue hoy${n ? ", " + n : ""}?`, body: `Lleva ${pts} de 5 en su rutina. ${falta === 1 ? "Un paso más" : `${falta} pasos más`} y cierra el día.` },
      { title: `🌙 Cierre del día${n ? ", " + n : ""}`, body: pts ? `Lleva ${pts} de 5. Cada paso cuenta: todavía está a tiempo.` : "Todavía está a tiempo de su rutina de hoy. Cada paso cuenta." }], seed);
  }
  if (pts >= 5) return null;
  if (modo === "racha2") {
    if (racha < 3) return null;
    return pick([
      { title: `🔥 ${n ? n + ", su" : "Su"} racha de ${racha} días está en juego`, body: `Le ${falta === 1 ? "falta 1 punto" : `faltan ${falta} puntos`} antes de medianoche. ¡Usted puede!` },
      { title: `⏰ Última llamada: ${racha} días seguidos`, body: `${hola}complete ${falta === 1 ? "su último punto" : `sus ${falta} puntos`} de hoy y no pierda su racha.` },
      { title: `🔥 No deje que se apague su racha`, body: `${racha} días de constancia. ${falta === 1 ? "Solo 1 punto más" : `${falta} puntos más`} y la mantiene viva.` }], seed);
  }
  if (pts === 0) {
    if (racha >= 1) return pick([
      { title: `🔥 ${n ? n + ", mantenga" : "Mantenga"} su racha de ${racha} ${racha === 1 ? "día" : "días"}`, body: "Su rutina de hoy le espera. Empiece por la historia del día: toma 1 minuto." },
      { title: `🔥 Vamos por el día ${racha + 1}`, body: `${hola}todavía está a tiempo de completar su rutina de hoy.` }], seed);
    return pick([
      { title: `🔥 ${n ? n + ", su" : "Su"} rutina de hoy le espera`, body: "Empiece por la historia del día: toma 1 minuto y arranca su racha." },
      { title: "💪 Hoy puede empezar su racha", body: `${hola}complete los 5 puntos de su rutina antes de medianoche.` },
      { title: "🛡️ Un paso a la vez", body: `${hola}abra su rutina y haga el primer punto. El resto sale solo.` }], seed);
  }
  return pick([
    { title: `💪 Va ${pts} de 5`, body: `${hola}le ${falta === 1 ? "falta 1" : `faltan ${falta}`} para completar su día${racha ? ` y llegar a ${racha + 1} días seguidos` : ""}.` },
    { title: `🔥 ¡Ya casi! ${pts}/5`, body: `${hola}${falta === 1 ? "un punto más" : `${falta} puntos más`} y su rutina de hoy queda completa.` }], seed);
}

// Socios nuevos: activaciones que están en NUEVO y no en VIEJO (máx. 48 h de antigüedad).
export function actNuevas(viejo, nuevo, ahora = Date.now()) {
  const ya = new Set((viejo.activaciones || []).map(a => a.id || nrm(a.socio)));
  return (nuevo.activaciones || []).filter(a => !ya.has(a.id || nrm(a.socio)) && ahora - Date.parse(a.fecha || 0) < 48 * 3600e3);
}
// 25 nov (Edwin): el patrocinador se une con su cuenta por la huella de su correo/WhatsApp (a.pek/a.pwk, las pone el buzón);
// el nombre de inCruises («Jessica yonari Cardona rauda») puede no coincidir con el de la app («Jessica Cardona»).
const hF = x => { let h = 0x811c9dc5; for (const b of Buffer.from("alp|" + x, "utf8")) { h = (h ^ b) >>> 0; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0").slice(0, 6); };
const hE = e => { e = String(e || "").trim().toLowerCase(); return e.includes("@") ? hF("e:" + e) : null; };
const hW = w => { const d = String(w || "").replace(/\D/g, ""); return d.length >= 8 ? hF("w:" + d.slice(-8)) : null; };
function usrPat0(a, users) {
  if (!a || (!a.pek && !a.pwk)) return [];
  return (users || []).filter(u => { const r = u.registro || {}; if (!r.nombre) return false;
    return (a.pek && [r.correo, u.email].some(e => hE(e) === a.pek)) || (a.pwk && hW(r.whatsapp) === a.pwk); });
}
// 28 nov: si el correo/WhatsApp coincide con varias cuentas (caso Maynor/Nuvia), desempata el nombre del patrocinador del correo.
export function usrPat(a, users) { const u = usrPat0(a, users); if (u.length < 2) return u; const m = u.filter(x => mismoNombre(x.registro.nombre, a.patrocinador)); return m.length === 1 ? m : []; }
export function destinosAct(a, users) {
  let sp = usrPat(a, users); if (sp.length !== 1) sp = users.filter(u => u.registro && mismoNombre(u.registro.nombre, a.patrocinador));
  if (sp.length !== 1) return { sp: null, arriba: [] };
  const s = sp[0], linea = Array.isArray(s.registro.linea) ? s.registro.linea : [];
  return { sp: s.uid, arriba: linea.filter(u => u && u !== s.uid) };
}
export function msgAct(a, paraSponsor) {
  const n = String(a.socio || "").trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  const p = primer(a.patrocinador);
  return paraSponsor
    ? { title: "🎉 ¡Felicidades! Tiene un socio nuevo", body: `${n} se unió a su equipo${a.paquete ? " (" + a.paquete + ")" : ""}. Dele la bienvenida.` }
    : { title: "🎉 ¡Nuevo socio en su equipo!", body: `${n} se unió con ${p}. Felicite a ${p} por su activación.` };
}

// Sistema de liderazgo: quien cruza 200 o 500 pts en este ciclo (mismo mes).
// Nuevo en liderazgo (auto = mes) → bienvenida; ya era miembro → felicitación "sigue el próximo mes".
const lzNivel = v => (v >= 500 ? 2 : v >= 200 ? 1 : 0);
// 12 nov (Edwin): reconocimientos. Índice: 1 Team Leader (nivel calculado, config.tl), 2 MD … 8 Board.
export function rkIdx(r) { r = nrm(r); return /board/.test(r) ? 8 : /executive/.test(r) ? 7 : /international/.test(r) ? 6 : /national/.test(r) ? 5 : /regional/.test(r) ? 4 : /senior|^sm |sm director|smd/.test(r) ? 3 : /marketing/.test(r) ? 2 : /team leader/.test(r) ? 1 : 0; }
export const RK_N = ["", "Team Leader", "Marketing Director", "Senior Marketing Director", "Regional Director", "National Director", "International Director", "Executive Director", "Board of Directors"];
export function tlPts(team, nombre) { const L = ((team.config || {}).tl || {}).l || []; const x = L.find(y => nrm(y.n) === nrm(nombre)) || L.find(y => mismoNombre(y.n, nombre)); return x ? +x.p || 0 : 0; }
export function recoCambios(viejo, nuevo, users) {
  const out = [], meta = +(((nuevo.config || {}).tl || {}).meta) || 500, hayTl = !!(((viejo.config || {}).tl || {}).l);
  for (const u of users || []) {
    const n = (u.registro || {}).nombre; if (!n) continue;
    const a = rkIdx(rangoUsr(u, viejo)), b = rkIdx(rangoUsr(u, nuevo));
    if (b >= 2 && b > a) { out.push({ uid: u.uid, n, rk: b, linea: (u.registro.linea || []).filter(Boolean) }); continue; }
    if (b < 2 && hayTl && tlPts(viejo, n) < meta && tlPts(nuevo, n) >= meta) out.push({ uid: u.uid, n, rk: 1, linea: (u.registro.linea || []).filter(Boolean) });
  }
  return out;
}
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const mesNom = k => MESES[+String(k).slice(5, 7) - 1] || "";
export const mesSig = k => { const [y, m] = String(k).split("-").map(Number); return m === 12 ? (y + 1) + "-01" : y + "-" + String(m + 1).padStart(2, "0"); };
// 13 nov (Edwin): Team Leader y cada rango se reconocen UNA sola vez. Al lograrlo: aviso solo a la persona (diploma ya disponible);
// el flyer y la felicitación del equipo se liberan el 1 del mes siguiente (modo "recodia").
export function msgRecoYa(c, mes) {
  const X = RK_N[c.rk], p = primer(c.n);
  return { title: `🎉 ¡Felicidades, ${p}! Llegó a ${X}`, body: `Ya puede descargar su diploma en Perfil › Mi reconocimiento 🎓 Su reconocimiento con el equipo es el 1 de ${mesNom(mesSig(mes))}.` };
}
export function msgReco(c, propio) {
  const X = RK_N[c.rk], p = primer(c.n), nivel = c.rk === 1 ? "nivel" : "rango";
  return propio ? { title: `🎉 ¡Felicidades, ${p}! Llegó a ${X}`, body: `Su nuevo ${nivel} en inCruises. Descargue su flyer y su diploma en Perfil › Mi reconocimiento 🏅` }
    : { title: `🎉 ${p} llegó a ${X}`, body: `Felicítelo hoy 👏 Su flyer y su diploma están en Perfil › Reconocimientos de mi equipo.` };
}
export function lzCambios(viejo, nuevo) {
  const cv = (viejo.config || {}).lcMesClave, cn = (nuevo.config || {}).lcMesClave;
  if (!cn || cv !== cn) return [];
  const V = {}; (viejo.ranking || []).forEach(r => { V[nrm(r.nombre)] = +r.volumen || 0; });
  const ns = l => [l.nombre].concat(String(l.nombreRanking || "").split("|")).filter(Boolean);
  const enL = (L, n) => (L || []).find(l => ns(l).some(x => mismoNombre(x, n) || nrm(x) === nrm(n)));
  const out = [];
  for (const r of nuevo.ranking || []) {
    const a = lzNivel(V[nrm(r.nombre)] || 0), b = lzNivel(+r.volumen || 0);
    if (b <= a) continue;
    const ln = enL(nuevo.liderazgo, r.nombre); if (!ln) continue;
    const nuevoSis = ln.auto === cn && !enL(viejo.liderazgo, r.nombre);
    out.push({ nombre: r.nombre, nivel: b, nuevo: nuevoSis, v: +r.volumen || 0 });
  }
  return out;
}
export function msgLz(c) {
  const n = primer(c.nombre), esp = c.nivel === 2;
  if (c.nuevo) return { title: `🎉 ¡Bienvenido/a al Sistema de liderazgo, ${n}!`, body: `${esp ? "Es Team Leader de este mes y ganó su membresía gratuita para viajar en cruceros" : "Calificó como Líder"}. Abra la app para ver sus beneficios: reunión de liderazgo de los martes, turnos y flyer del día.` };
  return esp
    ? { title: `⭐ ¡Felicidades, ${n}! Ya es Team Leader`, body: "Ganó su membresía gratuita para viajar en cruceros y sigue en el Sistema de liderazgo el próximo mes. ¡Siga así! 💪" }
    : { title: `🏅 ¡Felicidades, ${n}!`, body: "Ya calificó para seguir en el Sistema de liderazgo el próximo mes. Su constancia sostiene al equipo. ¡Siga así! 💪" };
}

// ---------- agenda del equipo ----------
// Entrenamientos y llamadas: 30 min antes. Presentaciones: 1 h antes (solo la primera del día). Liderazgo: solo miembros del sistema.
export function agendaPendientes(cal, ms = Date.now()) {
  const hn = new Date(ms - 6 * 3600e3), hoy = hn.toISOString().slice(0, 10), ahora = hn.getUTCHours() * 60 + hn.getUTCMinutes();
  const H = (cal || []).filter(e => e.fecha === hoy && !e.cancel && /^\d\d:\d\d$/.test(e.hora || "")).map(e => ({ ...e, min: +e.hora.slice(0, 2) * 60 + +e.hora.slice(3) }));
  const tipoDe = e => /liderazgo/i.test(e.titulo || "") || /líderes/i.test(e.tipo || "") ? "lid" : /presentaci/i.test(e.tipo || "") ? "pres" : /capacitaci|llamada/i.test(e.tipo || "") ? "ent" : null;
  const primPres = H.filter(e => tipoDe(e) === "pres").sort((a, b) => a.min - b.min)[0];
  const out = [];
  for (const e of H) { const t = tipoDe(e); if (!t) continue; if (t === "pres" && e !== primPres) continue; const falta = e.min - ahora;
    // 10 nov (Edwin): el Action Leaders Training se avisa 3 veces: en la mañana, 1 hora antes y 10 minutos antes (edificando a los ponentes)
    if (t === "ent" && /action leaders? training/i.test(e.titulo || "")) {
      const st = ahora >= 540 && ahora < 600 && falta > 90 ? "m" : falta >= 45 && falta <= 75 ? "1h" : falta >= 5 && falta <= 25 ? "10" : null;
      if (st) out.push({ ...e, eid: e.id, id: e.id + ":" + st, st, k: t, falta });
      continue; }
    const ant = t === "pres" ? 60 : 30; if (falta >= 5 && falta <= ant + 10) out.push({ ...e, k: t, falta }); }
  return out;
}
const h12 = h => { let [a, b] = h.split(":").map(Number); const p = a >= 12 ? "p.m." : "a.m."; a = a % 12 || 12; return `${a}:${String(b).padStart(2, "0")} ${p}`; };
const n2 = n => String(n || "").trim().split(/\s+/).slice(0, 2).join(" ");
export function msgAgenda(e, tur) {
  if (e.st) { const s = ((tur || {}).s || {})[e.eid] || {}, P = ["p", "e", "p3", "p4"].map(k => s[k]).filter(v => v && v.n && !["p", "sol", "no", "nx"].includes(v.st)).map(v => n2(v.n));
    const con = P.length ? (P.length === 1 ? P[0] : P.slice(0, -1).join(", ") + " y " + P[P.length - 1]) : "";
    const tema = s.tema || (new Date(e.fecha + "T12:00:00Z").getUTCDay() === 0 ? "Llamada de poder" : "");
    if (e.st === "m") return { title: `📣 Hoy ${h12(e.hora)}: ${e.titulo}`, body: (con ? `Nos edifica${P.length > 1 ? "n" : ""} ${con}. ` : "") + (tema ? `Tema: ${tema}. ` : "") + "¡Invite a su equipo y no se lo pierda!" };
    if (e.st === "1h") return { title: `⏰ En 1 hora: ${e.titulo}`, body: (con ? `Con ${con}. ` : "") + "Prepárese y avísele a su equipo." };
    return { title: `🔴 En ${Math.max(5, Math.round(e.falta / 5) * 5)} min: ${e.titulo}`, body: (con ? `Con ${con}. ` : "") + "Toque para ver cómo entrar." }; }
  if (e.k === "pres") return { title: `🎤 Hoy a las ${h12(e.hora)}: ${e.titulo}`, body: "¿Ya invitó a alguien? Todavía está a tiempo: un mensaje hoy puede ser un socio mañana." };
  const mi = e.falta ? Math.max(5, Math.round(e.falta / 5) * 5) : 30;
  if (e.k === "lid") return { title: `🛡️ En ${mi} min: ${e.titulo}`, body: `Empieza a las ${h12(e.hora)} · toque para ver el Zoom en la Agenda.` };
  return { title: `📚 En ${mi} min: ${e.titulo}`, body: `Empieza a las ${h12(e.hora)} · toque para ver cómo entrar.` };
}

// ---------- envío ----------

// Incentivo (config.incentivo en team.json): "inc1" 9:00 a.m. y "inc2" 7:05 p.m. HN mientras esté vigente.
export function msgInc(modo, cfg, ms = Date.now()) {
  if (!cfg || !cfg.hasta) return null; const fin = Date.parse(cfg.hasta), ini = cfg.desde ? Date.parse(cfg.desde) : 0;
  if (ms >= fin || ms < ini) return null;
  const finHN = hoyHN(fin - 1), hoy = hoyHN(ms), dias = Math.round((Date.parse(finHN) - Date.parse(hoy)) / 864e5);
  if (dias <= 0) return modo === "inc1" ? { title: "🔥 ¡Último día del incentivo!", body: "Hoy cierra a las 6:00 p.m. Cierre un Classic o un Premium y gánese el incentivo. ¡Usted puede!" } : null;
  const q = dias === 1 ? "mañana domingo" : `en ${dias} días`;
  return modo === "inc1"
    ? { title: "🔥 Hoy es buen día para cerrar", body: `Cierre un Classic o un Premium antes del domingo a las 6:00 p.m. y gánese el incentivo.` }
    : { title: `⏳ El incentivo cierra ${q}`, body: "¿A quién le presenta hoy? Un Classic o un Premium y el incentivo es suyo." };
}


// ---------- Miembros por inactivarse (ahorro pendiente con fecha de inactivación) ----------
// data/ahorro.enc (cifrado) → filas {n, s (patrocinador), x (inactivación ISO), k:[ek,wk,..]}. La clave se lee de Firestore.
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const cuandoHN = (x, ms = Date.now()) => { const h = hoyHN(ms), d = hoyHN(Date.parse(x)), n = Math.round((Date.parse(d) - Date.parse(h)) / 864e5);
  return n <= 0 ? "HOY" : n === 1 ? "mañana" : "el " + DIAS[new Date(Date.parse(x) - 6 * 3600e3).getUTCDay()]; };
const RG_TL = /team\s*leader|marketing|director|regional|national|international|executive|board/i;
export function rangoUsr(u, team) {
  const r = (u.registro || {}), n = r.nombre || ""; if (r.rango) return r.rango;
  const cr = (team.config || {}).rangos || {}; for (const k in cr) if (mismoNombre(k, n)) return cr[k];
  const L = (team.liderazgo || []).find(l => mismoNombre(l.nombre, n) || (r.nombreRanking && mismoNombre(l.nombre, r.nombreRanking))); return L ? String(L.rango || "") : "";
}
const corto = n => { const w = String(n || "").trim().split(/\s+/).filter(Boolean); return (w.length >= 4 ? [w[0], w[2]] : w.slice(0, 2)).map(x => x[0].toUpperCase() + x.slice(1).toLowerCase()).join(" "); };
// destinos: {uid: [{n,x,s,k,w,d}]}
const ADMINS = ["garciagoedwin@gmail.com", "actionleadersoficial@gmail.com", "edwing.go@gmail.com"];
export function destinosInact(rows, users, team, ms = Date.now(), todos = false) {
  const D = {}, lim = todos ? Infinity : ms + 7 * 864e5, alias = (team.config || {}).alias || {};
  const adm = users.filter(u => ADMINS.includes(String(u.email || "").toLowerCase())).map(u => u.uid);
  const add = (uid, e) => { const L = (D[uid] = D[uid] || []); const i = L.findIndex(m => (m.k || m.n) === (e.k || e.n)); if (i < 0) L.push(e); else if (e.d) L[i] = e; };
  for (const r of rows) {
    if (!r.x && !todos) continue; const t = r.x ? Date.parse(r.x) : Infinity; if (!(t > ms && t <= lim)) continue;
    const spN = alias[r.s] || r.s;
    const sp = users.filter(u => u.registro && (mismoNombre(u.registro.nombre, spN) || (u.registro.nombreRanking && mismoNombre(u.registro.nombreRanking, spN))));
    const base = { n: corto(r.n), x: r.x, g: r.g || "", s: corto(r.s), k: (r.k || [])[0] || "", w: (r.k || [])[1] || (r.k || [])[2] || "" };
    let cand = sp.filter(u => String(u.email || "").toLowerCase() !== "garciagoedwin@gmail.com");
    if (cand.length > 1) { const cnt = u => users.filter(v => (v.registro && v.registro.linea || []).includes(u.uid)).length; cand.sort((a, b) => cnt(b) - cnt(a)); cand = [cand[0]]; }
    for (const uid of adm) add(uid, { ...base, d: 0 });
    if (cand.length !== 1) { console.log("Patrocinador no encontrado en la app:", r.s, sp.length); continue; }
    const s = cand[0]; add(s.uid, { ...base, d: 1 });
    for (const uid of (s.registro.linea || [])) { const u = users.find(v => v.uid === uid); if (!u || uid === s.uid) continue;
      if (RG_TL.test(rangoUsr(u, team))) add(uid, { ...base, d: 0 }); }
  }
  for (const k in D) D[k].sort((a, b) => (Date.parse(a.x) || 9e15) - (Date.parse(b.x) || 9e15));
  return D;
}
// 6 nov: aviso de la mañana con TODOS los ahorros pendientes del equipo (s7 = cuántos se inactivan en 7 días)
export function msgAh(L, nombre, ms = Date.now()) {
  if (!L || !L.length) return null; const s7 = L.filter(m => m.x && Date.parse(m.x) - ms <= 7 * 864e5).length, f = primer(nombre || "");
  const urg = L.some(m => m.x && Date.parse(m.x) - ms < 2 * 864e5), dup = L.filter(m => m.g && Date.parse(m.g) > ms).length;
  return { title: `${urg ? "🚨" : "💰"} ${f ? f + ", t" : "T"}iene ${L.length} ${L.length === 1 ? "ahorro pendiente" : "ahorros pendientes"} en su equipo`,
    // 20 nov (Edwin): prioridad = los que todavía duplican (fecha de la factura + 5 días aún no pasa)
    body: (dup ? `🔥 ${dup} todavía ${dup > 1 ? "duplican" : "duplica"} si ${dup > 1 ? "pagan" : "paga"} a tiempo. ` : "") + (s7 ? `${s7} se inactiva${s7 > 1 ? "n" : ""} esta semana. ` : "") + "Llámelos hoy: cada llamada protege su cuenta y sus puntos dobles 📞" };
}
export function msgInact(L, ms = Date.now()) {
  if (!L || !L.length) return null; const urg = L.some(m => Date.parse(m.x) - ms < 2 * 864e5);
  if (L.length === 1) { const m = L[0], c = cuandoHN(m.x, ms);
    return { title: `${urg ? "🚨" : "⚠️"} ${m.n} se inactiva ${c}`,
      body: m.d ? `Llámele hoy para que no pierda su cuenta ni sus puntos dobles. Es de su equipo directo.`
                : `Es del equipo de ${m.s}. Llámele o apoye a ${m.s.split(" ")[0]} para que no pierda su cuenta ni sus puntos dobles.` }; }
  return { title: `${urg ? "🚨" : "⚠️"} ${L.length} de su equipo se inactivan pronto`,
    body: L.slice(0, 4).map(m => `${m.n.split(" ")[0]} (${cuandoHN(m.x, ms).replace("el ", "")})`).join(", ") + ". Llámeles hoy; la lista está en su app." };
}
// ---------- 10 dic (Edwin): ahorros pendientes que afectan el QBI ----------
// config.qbi {id, t, h:[huella del nombre]} (huella = fnv("q:" + palabras ordenadas), igual que tools/qbi.py). Sin nombres ni teléfonos en el repo.
// Destinos: patrocinador directo + su rango responsable más cercano (Marketing Director o más) + admins.
// Se guarda en push/{uid}.qbi {t, id, l:[{k, n, s, r, p, w, d}]} (privado: solo lo lee su dueño). w = WhatsApp de la red (para abrir su chat directo).
export const qFnv = s => { let h = 0x811c9dc5; for (const b of Buffer.from("alp|" + s, "utf8")) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0").slice(0, 6); };
export const qH = n => qFnv("q:" + String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(" ").filter(Boolean).sort().join(" "));
const RG_MD = /marketing|director|regional|national|international|executive|board/i;
export function destinosQbi(cfg, red, rows, users, team, seen) {
  const D = {}, Q = new Set((cfg && cfg.h) || []), nuevosVistos = [], log = { ok: 0, sinDatos: 0, pagaron: 0, sinPat: 0 };
  if (!Q.size) return { D, nuevosVistos, log };
  const alias = (team.config || {}).alias || {};
  const adm = users.filter(u => ADMINS.includes(String(u.email || "").toLowerCase())).map(u => u.uid);
  const U = uid => users.find(v => v.uid === uid);
  const porNombre = n => { const nn = alias[n] || n; const c = users.filter(u => u.registro && String(u.email || "").toLowerCase() !== "garciagoedwin@gmail.com" && (mismoNombre(u.registro.nombre, nn) || (u.registro.nombreRanking && mismoNombre(u.registro.nombreRanking, nn)))); return c.length === 1 ? c[0] : null; };
  for (const h of Q) {
    const rd = (red || []).filter(r => qH(r.n) === h).sort((a, b) => (b.t === "p") - (a.t === "p"))[0];
    const row = (rows || []).find(r => qH(r.n) === h || (rd && rd.ek && (r.k || []).includes(rd.ek)));
    if (!rd && !row) { log.sinDatos++; continue; }
    if (row) nuevosVistos.push(h); else if (seen.has(h)) { log.pagaron++; continue; }
    const nom = (rd && rd.n) || row.n, spN = (rd && rd.sp) || (row && row.s) || "";
    let cad = rd && (rd.au || []).length ? rd.au.slice() : [];
    if (!cad[0]) { const s = porNombre(spN); if (s) cad = [s.uid].concat(((s.registro || {}).linea) || []); }
    const pat = cad[0] ? U(cad[0]) : null;
    if (!pat) log.sinPat++;
    let resp = null; for (const uid of cad) { const u = uid && U(uid); if (u && String(u.email || "").toLowerCase() !== "garciagoedwin@gmail.com" && RG_MD.test(rangoUsr(u, team))) { resp = u; break; } }
    const base = { k: (rd && rd.ek) || ((row && row.k) || [])[0] || "q:" + h, h, n: corto(nom), s: corto(spN), r: resp ? corto(resp.registro.nombre) : "", p: (rd && rd.pl) || (row && row.p) || "", w: String((rd && rd.w) || "").replace(/\D/g, "") };
    const add = (uid, d) => { const L = (D[uid] = D[uid] || []); const i = L.findIndex(m => m.h === h); if (i < 0) L.push({ ...base, d }); else if (d) L[i].d = 1; };
    if (pat) add(pat.uid, 1);
    if (resp && (!pat || resp.uid !== pat.uid)) add(resp.uid, 0);
    for (const uid of adm) add(uid, pat && pat.uid === uid ? 1 : 0);
    log.ok++;
  }
  return { D, nuevosVistos, log };
}
export function msgQbi(L, nombre) {
  if (!L || !L.length) return null; const f = primer(nombre || "");
  return { title: `🏆 ${f ? f + ", t" : "T"}iene ${L.length} ${L.length === 1 ? "ahorro que afecta" : "ahorros que afectan"} el QBI`, body: (L.length === 1 ? L[0].n + " tiene su ahorro pendiente. " : L.slice(0, 3).map(m => m.n.split(" ")[0]).join(", ") + (L.length > 3 ? " y más" : "") + " tienen su ahorro pendiente. ") + "Gestiónelo hoy: en su app tiene el botón para escribirles directo 📲", v: "qbi" };
}
export function msgQbiPago(L) {
  if (!L || !L.length) return null;
  return { title: L.length === 1 ? `✅ ¡${L[0].n} ya puso su ahorro al día! 🎉` : `✅ ${L.length} ahorros del QBI ya están al día 🎉`, body: "Un ahorro menos que afecta el QBI. ¡Buena gestión!", v: "qbi" };
}
export function msgPago(L) {
  if (!L || !L.length) return null;
  if (L.length === 1) return { title: `✅ ¡${L[0].n} ya pagó! 🎉`, body: "Buena gestión: su cuenta y sus puntos dobles siguen activos." };
  return { title: `✅ ${L.length} de su equipo ya pagaron 🎉`, body: L.slice(0, 5).map(m => m.n).join(", ") + ". ¡Buena gestión!" };
}
// Une la lista nueva con la anterior: los que estaban y ya no están pendientes (y no se vencieron) = pagaron (p = fecha), se quedan 3 días.
export function unirUrg(prev, nuevo, pendKeys, ms = Date.now()) {
  const key = m => m.k || m.n, out = [...(nuevo || [])], ya = new Set(out.map(key)), pagos = [];
  for (const m of (prev || [])) { const k = key(m); if (ya.has(k)) continue;
    if (m.p) { if (ms - m.p < 3 * 864e5) { out.push(m); ya.add(k); } continue; }
    if (!pendKeys.has(k) && Date.parse(m.x) > ms) { const q = { ...m, p: ms }; out.push(q); ya.add(k); pagos.push(q); } }
  return { l: out, pagos };
}
async function leerAhorro(db) {
  const crypto = await import("node:crypto");
  const k = ((await db.doc("evento/sps26/priv/llave").get()).data() || {}).k; if (!k) throw new Error("sin llave");
  const key = Buffer.from(k.replace(/-/g, "+").replace(/_/g, "/"), "base64"), raw = Buffer.from(fs.readFileSync("../../data/ahorro.enc", "utf8").trim(), "base64");
  const dc = crypto.createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12)); dc.setAuthTag(raw.subarray(raw.length - 16));
  return JSON.parse(Buffer.concat([dc.update(raw.subarray(12, raw.length - 16)), dc.final()]).toString("utf8")).rows || [];
}

// ---------- reuniones de equipo de los líderes (9 nov) ----------
// agendaEv tipo "equipo": {cre, creN, tit, dias:[0-6], hora, zoom, extra:[{f,h}], skip:[f], act}. Aviso 30 min antes a toda la línea del líder (registro.linea).
export function eqzPendientes(Q, ms = Date.now()) {
  const hn = new Date(ms - 6 * 3600e3), hoy = hn.toISOString().slice(0, 10), ahora = hn.getUTCHours() * 60 + hn.getUTCMinutes(), wd = hn.getUTCDay(), R = [];
  for (const e of Q || []) {
    if (e.act === false || e.cancel) continue;
    const V = [];
    if ((e.dias || []).includes(wd) && !(e.skip || []).includes(hoy) && /^\d\d:\d\d$/.test(e.hora || "")) V.push(e.hora);
    for (const x of e.extra || []) if (x && x.f === hoy && /^\d\d:\d\d$/.test(x.h || "")) V.push(x.h);
    for (const h of [...new Set(V)]) { const falta = +h.slice(0, 2) * 60 + +h.slice(3) - ahora; if (falta >= 5 && falta <= 40) R.push({ ...e, hora: h, falta, key: e.id + "|" + hoy + "|" + h }); }
  }
  return R;
}
export function msgEqz(e) {
  const n = String(e.creN || "su líder").split(" ")[0], mi = Math.max(5, Math.round((e.falta || 30) / 5) * 5);
  return { title: `📞 En ${mi} min: reunión de equipo con ${n}`, body: `${e.tit || "Reunión de equipo"} · ${h12(e.hora)} hora de Honduras. Toque para ver el Zoom.` };
}

// 6 nov: a dónde lleva cada aviso al tocarlo (campanita y notificación del teléfono)
const CLRG_N = { md: "Marketing Director", smd: "Senior Marketing Director", rd: "Regional Director", nd: "National Director", id: "International Director", ed: "Executive Director", bod: "Board of Director" };
export function avDestino(modo, m) {
  if (m && m.v) return m.v;
  const t = (m && m.title) || "";
  if (/^(racha|racha2|fin|manana)$/.test(modo)) return /compromiso|pts/i.test(t + " " + ((m && m.body) || "")) && modo === "manana" ? "comp" : "rut";
  if (modo === "act" && /compromiso/i.test(t)) return "comp";
  if (modo === "act" && /llegó a /i.test(t)) return /Felicidades,/.test(t) ? "recoyo" : "reco";
  if (/^inc/.test(modo)) return "inc";
  if (modo === "agenda" || modo === "equipo") return "agenda";
  if (modo === "act") return /Sistema de liderazgo|Felicidades/i.test(t) ? "lz" : "snv";
  if (modo === "sol") return /pide un cambio/i.test(t) ? "sol" : "dt";
  if (modo === "clped") return (m && m.v) || "cl";
  if (modo === "val") return "val";
  if (modo === "apal") return "apal";
  if (modo === "curso") return "np";
  if (/^inact/.test(modo)) return /ahorros? pendientes?/i.test(t) ? "ahp" : "urg";
  if (/^lzg/.test(modo)) return /compromiso/i.test(t) ? "comp" : "lzg";
  if (modo === "viaje") return "via";
  if (modo === "tut") return "tut";
  if (modo === "cons") return "cons";
  if (modo === "y27") return "y27";
  if (modo === "crec") return "crec";
  if (modo === "lluvia") return "camp";
  if (modo === "sinapp") return "snv";
  if (modo === "rhito" || /^rc3/.test(modo)) return "rach";
  if (modo === "turnos") return "tur";
  if (modo === "pon") return "pon";
  if (modo === "salapend") return "sala";
  if (modo === "recodia") return /Hoy es su día/.test(t) ? "recoyo" : "recodia";
  if (modo === "msg" && /Llamada de liderazgo/i.test(t)) return "lz";
  if (modo === "msg" && /Presentación virtual/i.test(t)) return "pv";
  if (modo === "msg" && /tutorial/i.test(t)) return "tut";
  if (modo === "msg" && /Espartano|Inicio Rápido/i.test(t)) return "ir";
  if (modo === "msg" && /Compromiso de líderes/i.test(t)) return "cl";
  if (modo === "msg" && /Networker Pro/i.test(t)) return "np";
  if (modo === "msg" && /planificar su mes|planifique su mes/i.test(t)) return "pmg";
  if (modo === "msg" && /Materiales|Guía gratis/i.test(t)) return "mat";
  return "inicio";
}
async function main() {
  const [modo, viejoP, nuevoP] = process.argv.slice(2);
  const DRY = !!process.env.DRY;
  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const { getMessaging } = await import("firebase-admin/messaging");
  initializeApp(process.env.FIREBASE_SA ? { credential: cert(JSON.parse(process.env.FIREBASE_SA)) } : {}); // sin clave = credenciales de Firebase (reloj en Cloud Functions)
  const db = getFirestore(), fcm = getMessaging();
  const salida = []; // [uid, tk, {title, body}]
  const hist = {}; // uid → historial actual (h) para guardar los últimos 15 avisos
  let vista = modo === "act" ? "equipo" : modo === "agenda" || modo === "equipo" ? "agenda" : "inicio";

  if (modo === "racha" || modo === "racha2" || modo === "fin" || modo === "manana") {
    const hoy = hoyHN(), ayer = ayerHN();
    const P = (await db.collection("push").get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(p => p.tk && (p.pr || {}).racha !== false);
    P.forEach(p => hist[p.uid] = p.h || []);
    if (!P.length) { console.log("Nadie con avisos activos."); return; }
    const C = {}; (await db.collection("constancia").get()).docs.forEach(d => C[d.id] = d.data());
    let lider = "", TJ = {}; try { TJ = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")); const V = (TJ.ranking || []).filter(r => +r.volumen > 0).sort((a, b) => (+b.volumen) - (+a.volumen)); lider = V[0] ? primer(V[0].nombre) : ""; } catch (e) {}
    let nComp = 0;
    const ADM3 = modo === "racha2" ? new Set((await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id)) : null;
    for (const p of P) { let m = null; if (modo === "manana") { m = msgCompManana(p.uid, C[p.uid], TJ, hoy); if (m) nComp++; else m = msgManana(p.uid, C[p.uid], hoy, ayer, lider); } else m = modo === "fin" ? msgFin(p.uid, C[p.uid], hoy, ayer) : msgRacha(modo, p.uid, C[p.uid], hoy, ayer);
      // 14 nov: Mi Racha v3 — la vida del mes en el aviso de racha en peligro (por ahora solo admins)
      if (m && modo === "racha2" && ADM3 && ADM3.has(p.uid)) { const c = C[p.uid] || {}; if (c.mes === hoy.slice(0, 7)) m.body += (c.vn != null ? +c.vn > 0 : (c.vg && !c.vu)) ? " Si no llega, usará una ❤️ vida guardada." : " No tiene vidas guardadas: ¡no la pierda!"; }
      if (m) salida.push([p.uid, p.tk, m]); }
    if (modo === "manana") console.log("Con compromiso en el aviso:", nComp);
  } else if (modo === "msg") {
    // 10 nov: aviso manual a TODOS los que tienen avisos (título y texto en disparo.json)
    const D = JSON.parse(fs.readFileSync("disparo.json", "utf8"));
    if (!D.title || !D.body) { console.log("Falta título o texto."); return; }
    const P = (await db.collection("push").get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(p => p.tk);
    P.forEach(p => hist[p.uid] = p.h || []);
    // 15 nov: "sis": true → solo miembros del Sistema de liderazgo (push.sis) y los 3 admins
    const ADMS = D.sis ? new Set((await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id)) : null;
    // 1 dic: push.sis puede quedar viejo (lo pone la app); con "sis" se confirma con el claim sis de la cuenta (lo actualiza aprobar.mjs)
    let SIS = null;
    if (D.sis) { const { getAuth } = await import("firebase-admin/auth"); SIS = new Set(); const ids = P.map(p => ({ uid: p.uid }));
      for (let i = 0; i < ids.length; i += 100) { const r = await getAuth().getUsers(ids.slice(i, i + 100)); r.users.forEach(u => { if ((u.customClaims || {}).sis) SIS.add(u.uid); }); } }
    let nS = 0;
    for (const p of P) { if (ADMS && !SIS.has(p.uid) && !ADMS.has(p.uid)) continue; nS++; salida.push([p.uid, p.tk, Object.assign({ title: D.title, body: D.body }, D.v ? { v: D.v } : {})]); }
    if (ADMS) console.log("Solo sistema de liderazgo:", nS);
  } else if (modo === "recodia") {
    // 13 nov (Edwin): DÍA DE RECONOCIMIENTOS, el 1 de cada mes. Quienes llegaron por primera vez a Team Leader o a un rango el mes pasado
    // (team/reco.h[uid][rk] == mes pasado): aviso a cada uno, a su línea de arriba con rango (agrupado) y a los admins; a todos los demás, aviso general.
    vista = "recodia";
    const ant = mesUTC(Date.now() - 3 * 864e5), meta = db.doc("push_meta/recodia"), M = (await meta.get()).data() || {};
    if (M.m === ant && !DRY) { console.log("Ya se avisó este mes."); return; }
    const H = ((await db.doc("team/reco").get()).data() || {}).h || {};
    const E = Object.entries(H).map(([uid, o]) => ({ uid, rk: Math.max(...Object.entries(o || {}).filter(([, m]) => m === ant).map(([k]) => +k), 0) })).filter(e => e.rk > 0);
    console.log("Reconocidos del mes", ant + ":", E.length);
    if (!E.length) { if (!DRY) await meta.set({ m: ant, t: Date.now() }); return; }
    const users = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() }));
    let NJ = {}; try { NJ = JSON.parse(fs.readFileSync(viejoP || "../../data/team.json", "utf8")); } catch {}
    const P = {}; (await db.collection("push").get()).docs.forEach(d => { const x = d.data(); hist[d.id] = x.h || []; if (x.tk) P[d.id] = x.tk; });
    const adm = users.filter(u => ADMINS.includes(String(u.email || "").toLowerCase())).map(u => u.uid), ya = new Set(), grupo = {}, MN = mesNom(ant);
    for (const e of E) {
      const u = users.find(z => z.uid === e.uid); if (!u || !(u.registro || {}).nombre) continue; e.n = u.registro.nombre;
      if (P[e.uid]) { salida.push([e.uid, P[e.uid], { title: `🏅 ¡Hoy es su día, ${primer(e.n)}!`, body: `Hoy celebramos que llegó a ${RK_N[e.rk]} en ${MN}. Ya puede compartir su flyer 📣` }]); ya.add(e.uid); }
      const arriba = (u.registro.linea || []).filter(Boolean).slice(0, 10).filter(x => { const y = users.find(z => z.uid === x); return y && rkIdx(rangoUsr(y, NJ)) >= 2; });
      for (const x of [...new Set([...arriba, ...adm])]) { if (x === e.uid) continue; (grupo[x] = grupo[x] || []).push(e); }
    }
    for (const [x, L] of Object.entries(grupo)) { if (!P[x] || ya.has(x)) continue; ya.add(x);
      const nm = L.slice(0, 3).map(e => primer(e.n)).join(", ") + (L.length > 3 ? " y " + (L.length - 3) + " más" : "");
      salida.push([x, P[x], { title: L.length === 1 ? `🏅 Hoy se celebra: ${primer(L[0].n)} llegó a ${RK_N[L[0].rk]}` : `🏅 Hoy se celebra a ${L.length} de su equipo`, body: (L.length === 1 ? "" : nm + ". ") + "Felicítelos y comparta su flyer en sus grupos 👏" }]); }
    for (const [x, tk] of Object.entries(P)) if (!ya.has(x)) salida.push([x, tk, { title: `🏅 Ya están los reconocimientos de ${MN}`, body: `Entre a la app y celebre a los nuevos Team Leader y rangos del equipo 🎉` }]);
    if (!DRY) await meta.set({ m: ant, t: Date.now() });
  } else if (modo === "inc1" || modo === "inc2") {
    let cfg = null; try { cfg = (JSON.parse(fs.readFileSync(viejoP || "../../data/team.json", "utf8")).config || {}).incentivo; } catch {}
    const m = msgInc(modo, cfg);
    if (!m) { console.log("Sin incentivo vigente para este aviso."); return; }
    const P = (await db.collection("push").get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(p => p.tk);
    P.forEach(p => { hist[p.uid] = p.h || []; salida.push([p.uid, p.tk, m]); });
  } else if (modo === "inact" || modo === "inact-sync" || modo === "qbi") {  // qbi = solo arma la lista del QBI (sin avisos)
    vista = "inicio";
    const team = JSON.parse(fs.readFileSync("../../data/team.json", "utf8"));
    const rows = await leerAhorro(db);
    const pendKeys = new Set(); for (const r of rows) { if ((r.k || [])[0]) pendKeys.add(r.k[0]); pendKeys.add(corto(r.n)); }
    const users = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() }));
    const D = destinosInact(rows, users, team), DA = modo === "inact" ? destinosInact(rows, users, team, Date.now(), true) : {};
    const P = {}; (await db.collection("push").get()).docs.forEach(d => P[d.id] = d.data());
    // 10 dic: ahorros que afectan el QBI (config.qbi). Lee la red solo si hay lista.
    const qCfg = (team.config || {}).qbi; let QB = { D: {}, nuevosVistos: [], log: {} }, qMeta = null, qSeen = new Set();
    if (qCfg && (qCfg.h || []).length) {
      const red = (await db.collection("red").get()).docs.map(d => d.data());
      qMeta = db.doc("push_meta/qbi"); const qm = (await qMeta.get()).data() || {}; if (qm.id === qCfg.id) qSeen = new Set(qm.s || []);
      QB = destinosQbi(qCfg, red, rows, users, team, qSeen);
      console.log("QBI →", JSON.stringify(QB.log), "líderes:", Object.keys(QB.D).length);
    }
    const t = Date.now(), W = [], uids = new Set([...Object.keys(D), ...Object.keys(DA), ...Object.keys(QB.D), ...Object.keys(P).filter(u => (P[u].urg && (P[u].urg.l || []).length) || (P[u].ahp && (P[u].ahp.l || []).length) || (P[u].qbi && (P[u].qbi.l || []).length))]);
    for (const uid of uids) {
      const p = P[uid] || {}, { l, pagos } = unirUrg((p.urg || {}).l, D[uid], pendKeys, t);
      const w = { urg: { t, l } };
      if (modo === "inact") { const A = DA[uid] || []; const Ao = A.slice().sort((a, b) => ((Date.parse(b.g) > t) - (Date.parse(a.g) > t)) || ((Date.parse(a.g) > t && Date.parse(b.g) > t) ? Date.parse(a.g) - Date.parse(b.g) : 0)); w.ahp = { t, n: A.length, s7: A.filter(m => m.x && Date.parse(m.x) - t <= 7 * 864e5).length, dup: A.filter(m => m.g && Date.parse(m.g) > t).length, l: Ao.slice(0, 40) }; }
      const QL = (qCfg && QB.D[uid]) || [], qAnt = (p.qbi && p.qbi.id === (qCfg || {}).id) ? (p.qbi.l || []) : [];
      const qPag = qAnt.filter(m => !QL.some(x => x.h === m.h) && qSeen.has(m.h));
      w.qbi = { t, id: (qCfg || {}).id || "", l: QL };
      if (modo === "qbi") { W.push([uid, { qbi: w.qbi }]); continue; }
      W.push([uid, w]); hist[uid] = p.h || [];
      const ok = p.tk && (p.pr || {}).inact !== false;
      if (ok && pagos.length) salida.push([uid, p.tk, msgPago(pagos)]);
      if (ok && qPag.length) salida.push([uid, p.tk, msgQbiPago(qPag)]);
      if (ok && modo === "inact" && QL.length) { const u = users.find(v => v.uid === uid), m = msgQbi(QL, ((u || {}).registro || {}).nombre); if (m) salida.push([uid, p.tk, m]); }
      else if (ok && modo === "inact" && (DA[uid] || []).length) { const u = users.find(v => v.uid === uid), m = msgAh(DA[uid], ((u || {}).registro || {}).nombre); if (m) salida.push([uid, p.tk, m]); }
      else if (ok && modo === "inact" && D[uid]) { const m = msgInact(D[uid]); if (m) salida.push([uid, p.tk, m]); }
      if (DRY) console.log("·", uid.slice(0, 5) + "…", l.map(x => x.n + (x.p ? " ✅pagó" : " " + cuandoHN(x.x)) + (x.d ? " (directo)" : "")).join(" | "));
    }
    console.log(`Miembros por inactivarse → ${Object.keys(D).length} líderes con aviso.`);
    if (!DRY) for (const [uid, data] of W) await db.doc("push/" + uid).set(data, { merge: true });
    if (!DRY && qMeta) await qMeta.set({ id: qCfg.id, s: [...new Set([...qSeen, ...QB.nuevosVistos])], t: Date.now() });
  } else if (modo === "agenda") {
    let cal = []; try { cal = JSON.parse(fs.readFileSync(viejoP || "../../data/team.json", "utf8")).calendario || []; } catch {}
    const E = agendaPendientes(cal);
    if (!E.length) { console.log("Sin actividades próximas."); return; }
    const metaRef = db.doc("push_meta/agenda"), meta = (await metaRef.get()).data() || {}, ya = new Set(meta.sent || []);
    const nuevos = E.filter(e => !ya.has(e.id));
    if (!nuevos.length) { console.log("Ya se avisó."); return; }
    const P = (await db.collection("push").get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(p => p.tk && (p.pr || {}).agenda !== false);
    P.forEach(p => hist[p.uid] = p.h || []);
    let tur = null; if (nuevos.some(e => e.st)) { try { tur = (await db.doc("turnos/" + nuevos[0].fecha.slice(0, 7)).get()).data() || {}; } catch {} }
    for (const e of nuevos) { const m = msgAgenda(e, tur); for (const p of P) { if (e.k === "lid" && !p.sis) continue; salida.push([p.uid, p.tk, m]); } console.log("Aviso:", e.titulo, e.hora); }
    if (!DRY) await metaRef.set({ sent: [...ya, ...nuevos.map(e => e.id)].slice(-80), t: Date.now() });
  } else if (modo === "equipo") {
    const Q = (await db.collection("agendaEv").where("tipo", "==", "equipo").get()).docs.map(d => ({ id: d.id, ...d.data() }));
    const E = eqzPendientes(Q);
    if (!E.length) { console.log("Sin reuniones de equipo próximas (" + Q.length + " programadas)."); return; }
    const metaRef = db.doc("push_meta/equipo"), meta = (await metaRef.get()).data() || {}, ya = new Set(meta.sent || []);
    const nuevos = E.filter(e => !ya.has(e.key));
    if (!nuevos.length) { console.log("Ya se avisó."); return; }
    for (const e of nuevos) {
      const U = (await db.collection("users").where("registro.linea", "array-contains", e.cre).get()).docs.map(d => d.id).filter(u => u !== e.cre);
      let n = 0;
      for (const u of U) { const d = await db.doc("push/" + u).get(); const x = d.exists ? d.data() : {}; hist[u] = x.h || []; if (x.tk && (x.pr || {}).agenda !== false) { salida.push([u, x.tk, msgEqz(e)]); n++; } }
      console.log("Reunión de equipo:", U.length, "en la línea,", n, "con avisos");
    }
    if (!DRY) await metaRef.set({ sent: [...ya, ...nuevos.map(e => e.key)].slice(-200), t: Date.now() });
  } else if (modo === "act") {
    const leer = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } };
    const VJ = leer(viejoP), NJ = leer(nuevoP);
    const N = actNuevas(VJ, NJ), LZ = lzCambios(VJ, NJ);
    const subio = (NJ.ranking || []).some(r => (+r.volumen || 0) > compVol(VJ, r.nombre));
    const tlCambio = JSON.stringify(((VJ.config || {}).tl || {}).l || []) !== JSON.stringify(((NJ.config || {}).tl || {}).l || []), rgCambio = JSON.stringify([VJ.liderazgo, (VJ.config || {}).rangos]) !== JSON.stringify([NJ.liderazgo, (NJ.config || {}).rangos]);
    if (!N.length && !LZ.length && !subio && !tlCambio && !rgCambio) { console.log("Sin activaciones nuevas ni calificados nuevos."); return; }
    const users = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() }));
    let CL = null, CLN = [];
    if (N.length && clSig(NJ.config || {}).cierreLz) { // 23 nov (Edwin): aviso a los líderes comprometidos cada vez que un comprometido suma volumen
      const C = {}; (await db.collection("constancia").where("cl.id", "==", NJ.config.cierreLz.id).get()).docs.forEach(d => C[d.id] = d.data());
      CL = clSrv(NJ, C, users); if (CL) { const ids = new Set(N.map(a => String(a.id || a.socio))); CLN = Object.entries(CL.act).filter(([id]) => ids.has(id)).map(([id, x]) => ({ ...x, id })); }
      console.log("Compromiso de líderes:", CL ? CL.L.length + " comprometidos · " + CLN.length + " activaciones para avisar" : "fuera de plazo");
    }
    let RC = [];
    if (tlCambio || rgCambio) { // 13 nov: llegó a Team Leader o a un rango POR PRIMERA VEZ → se guarda el mes en team/reco.h[uid][rk] (una sola vez)
      const ref = db.doc("team/reco"), H = ((await ref.get()).data() || {}).h || {}, mes = (NJ.config || {}).recoMes || mesUTC(); // 1 dic: config.recoMes = rangos logrados el mes pasado que se cargan tarde
      RC = recoCambios(VJ, NJ, users).filter(c => !(H[c.uid] || {})[c.rk]);
      console.log("Reconocimientos nuevos:", RC.length);
      if (!DRY && RC.length) { const up = {}; RC.forEach(c => { up[c.uid] = Object.assign({}, up[c.uid], { [c.rk]: mes }); }); await ref.set({ h: up, t: Date.now() }, { merge: true }); }
      RC.forEach(c => c.mes = mes);
    }
    let CC = [];
    if (subio) { // 12 nov (Edwin): quien cumple su compromiso del mes → aviso a él y a su línea de arriba (una vez por mes)
      const C = {}; (await db.collection("constancia").where("comp.mes", "==", mesUTC()).get()).docs.forEach(d => C[d.id] = d.data());
      const meta = db.doc("push_meta/compok"), M = (await meta.get()).data() || {}, ya = new Set(M.s || []);
      CC = compCumplidos(VJ, NJ, C, users).filter(c => !ya.has(c.uid + ":" + mesUTC()));
      console.log("Compromisos cumplidos en este ciclo:", CC.length);
      if (!DRY && CC.length) await meta.set({ s: [...ya, ...CC.map(c => c.uid + ":" + mesUTC())].slice(-600), t: Date.now() }, { merge: true });
    }
    const tkDe = {}; const pushDe = async uid => { if (!(uid in tkDe)) { const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; tkDe[uid] = x.tk && (x.pr || {}).act !== false ? x.tk : null; } return tkDe[uid]; };
    for (const a of N) {
      const { sp, arriba } = destinosAct(a, users);
      console.log(`Activación: ${a.socio} · patrocinador ${a.patrocinador} → ${sp ? "encontrado" : "NO encontrado en la app"} · ${arriba.length} arriba`);
      if (!sp) continue;
      const t1 = await pushDe(sp); if (t1) salida.push([sp, t1, msgAct(a, true)]);
      for (const u of arriba) { const t = await pushDe(u); if (t) salida.push([u, t, msgAct(a, false)]); }
    }
    if (RC.length) {
      const adm = users.filter(u => ADMINS.includes(String(u.email || "").toLowerCase())).map(u => u.uid);
      for (const c of RC) {
        const d = await db.doc("push/" + c.uid).get(); const x = d.exists ? d.data() : {}; hist[c.uid] = hist[c.uid] || x.h || [];
        if (c.mes < mesUTC()) { // ya pasó su Día de reconocimientos: flyer libre, se avisa a la persona, su línea y los admins
          if (x.tk) salida.push([c.uid, x.tk, msgReco(c, true)]);
          for (const u of [...new Set([...c.linea, ...adm])]) { if (u === c.uid) continue; const t = await pushDe(u); if (t) salida.push([u, t, msgReco(c, false)]); }
          continue; }
        if (x.tk) salida.push([c.uid, x.tk, msgRecoYa(c, c.mes)]); // solo a la persona; su línea lo celebra el día 1
      }
    }
    for (const c of CC) {
      const d = await db.doc("push/" + c.uid).get(); const x = d.exists ? d.data() : {}; hist[c.uid] = hist[c.uid] || x.h || [];
      if (x.tk) salida.push([c.uid, x.tk, msgCompOk(c, true)]);
      for (const u of c.linea) { if (u === c.uid) continue; const t = await pushDe(u); if (t) salida.push([u, t, msgCompOk(c, false)]); }
    }
    if (CL && CLN.length && NJ.config.cierreLz.fly !== false) {
      // 29 nov (Edwin): el flyer del reto solo le llega al patrocinador, su línea de arriba y los admins (ya no a todo el Sistema).
      const adm = users.filter(u => ADMINS.includes(String(u.email || "").toLowerCase())).map(u => u.uid);
      for (const x of CLN) { const m = msgCl(CL, null, x); m.v = "clf_" + x.id; const a = N.find(y => String(y.id || y.socio) === x.id) || {};
        let pu = usrPat(a, users); if (pu.length !== 1) pu = users.filter(u => u.registro && mismoNombre(u.registro.nombre, a.patrocinador || x.sp || ""));
        const arr = pu.length === 1 ? [pu[0].uid, ...((pu[0].registro || {}).linea || [])] : [], dest = [...new Set([...arr, ...adm])];
        for (const u of dest) { const t = await pushDe(u); if (t) salida.push([u, t, m]); } }
    }
    for (const c of LZ) {
      const U = users.filter(u => u.registro && mismoNombre(u.registro.nombre, c.nombre));
      console.log(`Liderazgo: ${c.nombre} · ${c.nivel === 2 ? "500" : "200"} · ${c.nuevo ? "NUEVO" : "miembro"} → ${U.length === 1 ? "encontrado" : "NO encontrado"}`);
      if (U.length !== 1) continue;
      const d = await db.doc("push/" + U[0].uid).get(); const x = d.exists ? d.data() : {}; hist[U[0].uid] = hist[U[0].uid] || x.h || [];
      if (x.tk) salida.push([U[0].uid, x.tk, msgLz(c)]);
    }
  } else if (modo === "sinapp") {
    // 10 nov (Edwin): cada día, al patrocinador de cada socio activado en los últimos 30 días que aún no entra a la app (hasta que entre).
    // Logs: solo conteos (los logs de Actions son públicos).
    vista = "equipo";
    const team = JSON.parse(fs.readFileSync("../../data/team.json", "utf8"));
    const { ahKe, ahKw, claveDe } = await import("./aprobar.mjs");
    const desde = Date.now() - 30 * 864e5;
    const A = (team.activaciones || []).filter(a => Date.parse(a.fecha || "") >= desde);
    const users = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() }));
    const reg = users.filter(u => u.registro && u.registro.nombre);
    const K = new Set(); for (const u of reg) { for (const k of [ahKe(u.email), ...claveDe(u)]) if (k) K.add(k); }
    const tiene = a => (a.ek && K.has(a.ek)) || (a.wk && K.has(a.wk)) || reg.some(u => mismoNombre(u.registro.nombre, a.socio));
    const DEC = ((await db.doc("snvd/d").get()).data() || {}).c || {}; // decisiones: "c" = es cliente (no se avisa)
    const porSp = {}; let sinSp = 0, nCli = 0;
    for (const a of A) { if (tiene(a)) continue; if ((DEC[a.id || a.socio] || {}).s === "c") { nCli++; continue; } const { sp } = destinosAct(a, users); if (!sp) { sinSp++; continue; } (porSp[sp] = porSp[sp] || []).push(a); }
    const nom = a => String(a.socio || "").trim().split(/\s+/).slice(0, 1).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join("");
    for (const [sp, L] of Object.entries(porSp)) { const d = await db.doc("push/" + sp).get(); const x = d.exists ? d.data() : {}; hist[sp] = x.h || []; if (!x.tk || (x.pr || {}).act === false) continue;
      const ns = L.map(nom), lista = ns.length === 1 ? ns[0] : ns.slice(0, -1).join(", ") + " y " + ns[ns.length - 1];
      salida.push([sp, x.tk, L.length === 1
        ? { title: `📵 ${lista} aún no entra a la app`, body: (L.some(a => (DEC[a.id || a.socio] || {}).s === "t") ? "Va a trabajar: mándele hoy su enlace para que arranque su Plan de Inicio Rápido." : "¿Va a trabajar o es cliente? Márquelo en Equipo → Socios nuevos.") }
        : { title: `📵 ${L.length} socios nuevos aún no entran a la app`, body: `${lista}. ¿Van a trabajar o son clientes? Márquelos en Equipo → Socios nuevos.` }]); }
    console.log("activaciones 30 días:", A.length, "· sin app:", Object.values(porSp).reduce((t, L) => t + L.length, 0) + sinSp, "· patrocinadores a avisar:", Object.keys(porSp).length, "· sin patrocinador en la app:", sinSp, "· clientes:", nCli);
  } else if (modo === "logros") {
    // 17 nov (Edwin): 🎓 terminó el curso Networker Pro (constancia.np.n >= 8) → admins; 🛡️ se graduó del Plan de Inicio Rápido (users.ir.esp) → su línea de arriba + admins. Botón para felicitar (v fel_np_UID / fel_ir_UID).
    const ahora = Date.now(), MR = db.doc("push_meta/logros"), M = (await MR.get()).data() || {};
    if (!M.t) { console.log("Primera corrida: solo marca la hora."); if (!DRY) await MR.set({ t: ahora }); return; }
    const desde = M.t, adm = (await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id), TK = {};
    const tkDe = async uid => { if (uid in TK) return TK[uid]; const x = (await db.doc("push/" + uid).get()).data() || {}; hist[uid] = x.h || []; return TK[uid] = x.tk || null; };
    const a = async (uids, m) => { for (const u of [...new Set(uids)]) { const tk = await tkDe(u); if (tk) salida.push([u, tk, m]); } };
    const C = (await db.collection("constancia").where("np.t", ">", desde).get()).docs.filter(d => { const n = d.data().np || {}; return +n.n >= 8 && +n.t <= ahora; });
    // 2 dic (Edwin): cada aviso UNA sola vez por persona, para siempre (la app a veces quitaba y volvía a poner la graduación con hora nueva)
    const YA_N = new Set(M.n || []), YA_G = new Set(M.g || []);
    for (const d of C.filter(d => !YA_N.has(d.id))) { YA_N.add(d.id); const nm = primer(d.data().nombre || "Un socio"); await a(adm.filter(u => u !== d.id), { title: "🎓 " + nm + " terminó el curso Networker Pro", body: "Vio los 8 videos. Toque para felicitarlo 👏", v: "fel_np_" + d.id }); }
    const G = (await db.collection("users").where("ir.esp", ">", desde).get()).docs.filter(d => +((d.data().ir || {}).esp) <= ahora);
    for (const d of G.filter(d => !YA_G.has(d.id))) { YA_G.add(d.id); const r = d.data().registro || {}, nm = primer(r.nombre || "Un socio"), up = [r.patrocinadorUid, ...(Array.isArray(r.linea) ? r.linea : [])].filter(u => u && u !== d.id);
      await a(up.concat(adm).filter(u => u !== d.id), { title: "🛡️ " + nm + " se graduó del Plan de Inicio Rápido", body: "Ganó todas sus insignias y ya es Espartano ⚔️ Toque para felicitarlo.", v: "fel_ir_" + d.id }); }
    console.log("Terminaron el curso:", C.length, "· graduados del plan:", G.length);
    if (!DRY) await MR.set({ t: ahora, n: [...YA_N], g: [...YA_G] }, { merge: true });
  } else if (modo === "curso") {
    // 17 nov (Edwin): Networker Pro. Comentario nuevo → admins; like a un comentario → al autor; like al curso → admins.
    vista = "np";
    const ahora = Date.now(), MR = db.doc("push_meta/curso"), M = (await MR.get()).data() || {}, desde = M.t || ahora;
    if (!M.t) { console.log("Primera corrida: solo marca la hora."); if (!DRY) await MR.set({ t: ahora }); return; }
    const Q = (await db.collection("constancia").where("u", ">", desde - 5 * 60e3).get()).docs;
    const adm = (await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id), TK = {};
    const tkDe = async uid => { if (uid in TK) return TK[uid]; const x = (await db.doc("push/" + uid).get()).data() || {}; hist[uid] = x.h || []; return TK[uid] = x.tk || null; };
    const a = async (uids, m) => { for (const u of uids) { const tk = await tkDe(u); if (tk) salida.push([u, tk, m]); } };
    const nuevo = t => +t > desde && +t <= ahora;
    let nc = 0, nl = 0, ncu = 0;
    let AL = []; try { AL = ((JSON.parse(fs.readFileSync("../../data/team.json", "utf8")).config || {}).audioDia || {}).l || [] } catch (e) {}
    const audT = k => { const y = AL.find(z => (z.k || z.ep || z.src) === k); return y && y.t ? y.t : "de la Audioteca" };
    for (const d of Q) { const x = d.data(), nm = primer(x.nombre || "Un socio");
      for (const [n, o] of Object.entries(x.npc || {})) if (o && o.c && !o.x && nuevo(o.t)) { nc++; await a(adm.filter(u => u !== d.id), { title: "💬 " + nm + " comentó el video " + n + " del curso", body: "«" + String(o.c).slice(0, 110) + "»" }); }
      for (const [k, t] of Object.entries(x.npl || {})) if (t && nuevo(t)) { const [au, n] = k.split("_"); if (!au || au === d.id) continue; nl++; await a([au], { title: "❤️ A " + nm + " le gustó su comentario", body: "En el video " + n + " de Networker Pro. ¡Siga compartiendo lo que aprende!" }); }
      // 6 dic: Audioteca. Comentario nuevo → admins; ❤️ a un comentario → al autor.
      for (const [k, o] of Object.entries(x.auc || {})) if (o && o.c && !o.x && nuevo(o.t)) { nc++; await a(adm.filter(u => u !== d.id), { title: "💬 " + nm + " comentó el audio «" + audT(k) + "»", body: "«" + String(o.c).slice(0, 110) + "»", v: "audt" }); }
      for (const [kk, t] of Object.entries(x.aucl || {})) if (t && nuevo(t)) { const i = kk.indexOf("_"), au = kk.slice(0, i), k = kk.slice(i + 1); if (!au || au === d.id) continue; nl++; await a([au], { title: "❤️ A " + nm + " le gustó su comentario", body: "En el audio «" + audT(k) + "». ¡Siga compartiendo lo que aplica!", v: "audt" }); }
      if (x.npLk && nuevo(x.npLk)) { ncu++; await a(adm.filter(u => u !== d.id), { title: "❤️ A " + nm + " le gusta el curso Networker Pro", body: "Le dio me gusta al curso." }); }
    }
    console.log("Comentarios:", nc, "· likes a comentarios:", nl, "· likes al curso:", ncu);
    if (!DRY) await MR.set({ t: ahora }, { merge: true });
  } else if (modo === "sol") {
    // Solicitudes de cambio del Dream Team: users.solN (nueva, avisar a admins) / users.solR (respondida, avisar al socio)
    vista = "equipo";
    const K = { q: "Quitar de su Dream Team", p: "Patrocinador correcto", o: "Otro cambio" };
    const nuevas = (await db.collection("users").where("solN", "==", true).get()).docs;
    const resp = (await db.collection("users").where("solR", "==", true).get()).docs;
    if (!nuevas.length && !resp.length) { console.log("Sin solicitudes."); return; }
    const W = [], pushDe = async uid => { const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; return x.tk || null; };
    if (nuevas.length) {
      const adm = (await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id), TK = {};
      for (const u of adm) { const t = await pushDe(u); if (t) TK[u] = t; }
      for (const d of nuevas) {
        const x = d.data(), nm = corto((x.registro || {}).nombre || "Un socio"), L = Object.values(x.sol || {}).filter(s => s.st === "p" && !s.nt);
        if (L.length) { const m = { title: "📝 " + nm + " pide un cambio", body: L.map(s => (K[s.k] || "Cambio") + ": " + corto(s.n)).join(" · ").slice(0, 160) + ". Revíselo en Admin del equipo." };
          for (const u in TK) salida.push([u, TK[u], m]); console.log("Solicitud:", nm, L.length); }
        const upd = { solN: false }; L.forEach(s => upd["sol." + s.id + ".nt"] = Date.now()); W.push([d.id, upd]);
      }
    }
    for (const d of resp) {
      const x = d.data(), L = Object.values(x.sol || {}).filter(s => (s.st === "ok" || s.st === "no") && !s.rt), tk = L.length ? await pushDe(d.id) : null;
      for (const s of L) if (tk) salida.push([d.id, tk, { title: s.st === "ok" ? "✅ Su solicitud fue aprobada" : "📝 Revisamos su solicitud",
        body: (s.st === "ok" ? "Aplicamos el cambio sobre " : "No aplicamos el cambio sobre ") + corto(s.n) + (s.r ? ": " + s.r : ".") }]);
      // 13 nov: respuesta del admin SIN decidir (st sigue "p"): ra = cuándo respondió, rat = cuándo se avisó
      const L2 = Object.values(x.sol || {}).filter(s => s.st === "p" && s.ra && s.r && !(s.rat >= s.ra)), tk2 = L2.length ? (tk || await pushDe(d.id)) : null;
      for (const s of L2) if (tk2) salida.push([d.id, tk2, { title: "💬 Respuesta a su solicitud", body: "Sobre " + corto(s.n) + ": " + s.r }]);
      const upd = { solR: false }; L.forEach(s => upd["sol." + s.id + ".rt"] = Date.now()); L2.forEach(s => upd["sol." + s.id + ".rat"] = Date.now()); W.push([d.id, upd]);
    }
    if (!DRY) for (const [uid, u] of W) await db.doc("users/" + uid).update(u);
  } else if (modo === "clped") {
    // 2 dic (Edwin): compromiso de líderes v3 → aviso al líder frontal cuando alguien de arriba le pone lo que espera de él (constancia.cl.fr, sin «sil»).
    // Una sola vez por pedido y número (push_meta/clped.s = "id:de:para:N").
    vista = "cl";
    let cfg = null; try { cfg = clSig(JSON.parse(fs.readFileSync("../../data/team.json", "utf8")).config || {}).cierreLz; } catch {}
    if (!cfg || !cfg.id || !cfg.rg) { console.log("Sin compromiso de líderes v3."); return; }
    const MR = db.doc("push_meta/clped"), M = (await MR.get()).data() || {}, YA = new Set(M.s || []), nuevos = [];
    const L = (await db.collection("constancia").where("cl.id", "==", cfg.id).get()).docs;
    const TKc = {}, pushDe = async uid => { if (uid in TKc) return TKc[uid]; const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; return TKc[uid] = x.tk || null; };
    const mes = cfg.mes || "este mes";
    for (const d of L) {
      const x = d.data(), cl = x.cl || {}; if (cl.no || cl.v !== 3 || !Array.isArray(cl.fr)) continue;
      const nm = corto(x.nombre || "Su líder");
      for (const f of cl.fr) {
        if (!f || !f.u || f.sil || f.u === d.id) continue;
        const ah = Math.round((+f.am || 0) + (+f.nv || 0) * 80), E = ah + (+f.ac || 0), k = cfg.id + ":" + d.id + ":" + f.u + ":" + E;
        if (YA.has(k) || !E) continue; YA.add(k); nuevos.push(k);
        const tk = await pushDe(f.u);
        if (tk) salida.push([f.u, tk, { title: "📩 " + nm + " espera de usted " + E.toLocaleString("en-US") + " pts", body: "Ahorro " + ah.toLocaleString("en-US") + " + activaciones " + (+f.ac || 0).toLocaleString("en-US") + " en " + mes + ". Es para que lo sepa: tómelo en cuenta al planificar su mes.", v: "cl" }]);
      }
    }
    console.log("Pedidos nuevos:", nuevos.length);
    // 1 ene 2027 (Edwin): cuando alguien firma su plan del mes, aviso a su PATROCINADOR DIRECTO (una vez por plan; push_meta/clped.pl).
    // La 1.ª corrida solo marca los planes que ya existían (sin avisar) para no mandar una ola de avisos.
    const PL = new Set(M.pl || []), plNuevos = [], pl0 = !M.pl0;
    for (const d of L) {
      const x = d.data(), cl = x.cl || {}; if (cl.no || !cl.pm || !(cl.v === 4 || cl.v === 3)) continue;
      const k = cfg.id + ":" + d.id; if (PL.has(k)) continue; PL.add(k); plNuevos.push(k);
      if (pl0) continue;
      let pat = ""; try { const u = await db.doc("users/" + d.id).get(); pat = ((u.data() || {}).registro || {}).patrocinadorUid || ""; } catch {}
      if (!pat || pat === d.id) continue;
      const tk = await pushDe(pat); if (!tk) continue;
      const rg = cl.rg && (CLRG_N[cl.rg] || ""), vm = +cl.vm || +cl.meta || 0, p = +cl.p || 0;
      const meta = rg ? rg + (vm ? " · meta " + vm.toLocaleString("en-US") + " pts" : "") : (p ? p.toLocaleString("en-US") + " pts personales" : "su meta del mes");
      salida.push([pat, tk, { title: "📅 " + corto(x.nombre || "Su socio") + " ya planificó su mes", body: "Va por " + meta + ". Escríbale para felicitarlo y ayudarle a cumplirlo.", v: "pmeq" }]);
    }
    console.log("Planes nuevos:", plNuevos.length, pl0 ? "(1.ª corrida: solo se marcan)" : "");
    if (!DRY && (nuevos.length || plNuevos.length || pl0)) await MR.set({ s: [...YA].slice(-2000), pl: [...PL].slice(-3000), pl0: 1, t: Date.now() }, { merge: true });
  } else if (modo === "apal") {
    // 3 dic (Edwin): cierre apalancado. apal/{act_uid} {de, deN, cu, cn, pat, patN, n, st p|ok|no, nt, rt}. Privado: solo a los dos involucrados.
    vista = "apal";
    const pend = (await db.collection("apal").where("nt", "==", false).get()).docs;
    const resp = (await db.collection("apal").where("rt", "==", false).get()).docs;
    if (!pend.length && !resp.length) { console.log("Sin apalancados nuevos."); return; }
    const TKc = {}, pushDe = async uid => { if (!uid) return null; if (uid in TKc) return TKc[uid]; const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; return TKc[uid] = x.tk || null; };
    const W = [];
    for (const d of pend) {
      const x = d.data(); if (x.st === "p") { const tk = await pushDe(x.pat); if (tk) salida.push([x.pat, tk, { title: "🤝 " + corto(x.deN || "Su líder") + " dice que cerró a " + corto(x.n || "un socio"), body: "Y que lo puso debajo de usted. Toque para confirmarlo." }]); }
      W.push([d.id, { nt: true }]);
    }
    for (const d of resp) {
      const x = d.data(), ok = x.st === "ok", tk = await pushDe(x.cu);
      if (tk && x.por !== "admin") salida.push([x.cu, tk, ok ? { title: "✅ Cierre confirmado: " + corto(x.n || ""), body: corto(x.patN || "Su líder") + " confirmó que usted lo cerró. Ya cuenta en su ranking y su compromiso." } : { title: "✖ " + corto(x.patN || "Su líder") + " no confirmó el cierre", body: "Dice que a " + corto(x.n || "esa persona") + " la cerró él. Hable con él si hubo un error." }]);
      else if (tk && x.por === "admin" && ok) salida.push([x.cu, tk, { title: "✅ Cierre asignado: " + corto(x.n || ""), body: "Un administrador le asignó este cierre. Ya cuenta en su ranking y su compromiso." }]);
      W.push([d.id, { rt: true }]);
    }
    console.log("Apalancados · pedidos:", pend.length, "· respuestas:", resp.length);
    if (!DRY) for (const [id, u] of W) await db.doc("apal/" + id).update(u);
  } else if (modo === "val") {
    // 16 nov (Edwin): el socio pide validar su primera presentación (Inicio Rápido) → users.valN; avisar a su patrocinador directo
    vista = "equipo";
    const L = (await db.collection("users").where("valN", "==", true).get()).docs;
    if (!L.length) { console.log("Sin validaciones pedidas."); return; }
    const W = [], TKc = {}, pushDe = async uid => { if (uid in TKc) return TKc[uid]; const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; return TKc[uid] = x.tk || null; };
    for (const d of L) {
      const x = d.data(), r = x.registro || {}, sp = r.patrocinadorUid, nm = corto(r.nombre || "Un socio");
      const tk = sp ? await pushDe(sp) : null;
      if (tk) salida.push([sp, tk, { title: "✅ " + nm + " pide su validación", body: "Ya dio su primera presentación solo. Toque para validarla en su Plan de Inicio Rápido." }]);
      W.push([d.id, { valN: false, valNt: Date.now() }]);
    }
    console.log("Validaciones pedidas:", L.length);
    if (!DRY) for (const [uid, u] of W) await db.doc("users/" + uid).update(u);
  } else if (modo === "evaut") {
    // 15 nov (Edwin): Gran evento / Business Experience necesita autorización de un rango mayor del Sistema de liderazgo.
    // agendaEv.aut {st p|ok|no, nt (false = falta avisar a quienes autorizan), rt (false = falta avisar al creador), u, n, mot}. autU = quienes autorizan; sin autU → admins.
    vista = "agenda";
    const pend = (await db.collection("agendaEv").where("aut.nt", "==", false).get()).docs;
    const resp = (await db.collection("agendaEv").where("aut.rt", "==", false).get()).docs;
    if (!pend.length && !resp.length) { console.log("Sin eventos por autorizar."); return; }
    const TKc = {}, pushDe = async uid => { if (uid in TKc) return TKc[uid]; const d = await db.doc("push/" + uid).get(); const x = d.exists ? d.data() : {}; hist[uid] = x.h || []; return TKc[uid] = x.tk || null; };
    const adm = (await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id), W = [];
    const nom = e => e.bx ? (e.bxT || "Business Experience") : e.tipo === "gran" ? "un Gran evento" : "una Junta";
    const fe = f => { const [y, m, d] = String(f || "").split("-").map(Number); return d ? d + " de " + ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][m - 1] : ""; };
    for (const d of pend) {
      const e = d.data(); if ((e.aut || {}).st !== "p") { W.push([d.id, { "aut.nt": true }]); continue; }
      const dest = [...new Set([...(e.autU || []), ...adm])].filter(u => u && u !== e.cre);
      const m = { title: "📝 Evento por autorizar", body: corto(e.creN || "Un líder") + " creó " + nom(e) + " · " + fe(e.fecha) + (e.ciudad ? " · " + e.ciudad : "") + ". Revíselo en Agenda › Eventos y juntas." };
      for (const u of dest) { const t = await pushDe(u); if (t) salida.push([u, t, m]); }
      console.log("Por autorizar:", dest.length, "destinatarios"); W.push([d.id, { "aut.nt": true }]);
    }
    for (const d of resp) {
      const e = d.data(), a = e.aut || {}; if (a.st !== "ok" && a.st !== "no") { W.push([d.id, { "aut.rt": true }]); continue; }
      const t = await pushDe(e.cre);
      if (t) salida.push([e.cre, t, a.st === "ok" ? { title: "✅ Su evento fue autorizado", body: corto(a.n || "Su líder") + " autorizó " + nom(e) + " del " + fe(e.fecha) + ". Ya lo ve su equipo: ¡a invitar!" }
        : { title: "✖ Su evento no fue autorizado", body: corto(a.n || "Su líder") + (a.mot ? ": " + String(a.mot).slice(0, 120) : "") + ". Revíselo en Agenda › Eventos y juntas." }]);
      W.push([d.id, { "aut.rt": true }]);
    }
    if (!DRY) for (const [id, u] of W) await db.doc("agendaEv/" + id).update(u);
  } else if (modo === "turnos") {
    // 13 nov: turnos asignados por el admin → aviso al elegido (le confía…), recordatorio a las 24 h,
    // y al que asignó: aceptó / no puede / aún no confirma (12 h antes). Marcas en el mismo slot (nt, rr, n12, na, nk).
    vista = "agenda";
    let cal = []; try { cal = JSON.parse(fs.readFileSync(viejoP || "../../data/team.json", "utf8")).calendario || []; } catch {}
    const EV = {}; cal.forEach(e => { if (e && e.id) EV[e.id] = e; });
    const ahora = Date.now(), mes = new Date(ahora - 6 * 36e5).toISOString().slice(0, 7);
    // 29 nov: también el mes siguiente (desde el día 20 la app deja asignar turnos del próximo mes).
    const sig = (() => { let [y, m] = mes.split("-").map(Number); m++; if (m > 12) { m = 1; y++; } return y + "-" + String(m).padStart(2, "0"); })();
    const TK = {}; let n = 0, ADM = null;
    for (const mm of [mes, sig]) {
    const ref = db.doc("turnos/" + mm), d = await ref.get();
    if (!d.exists) continue;
    const S = d.data().s || {}, W = {}, CO = d.data().co || [];
    const pushDe = async uid => { if (uid in TK) return TK[uid]; const x = (await db.doc("push/" + uid).get()).data() || {}; hist[uid] = x.h || []; return TK[uid] = x.tk || null; };
    const marca = (id, k, f) => { W[id] = W[id] || {}; W[id][k] = Object.assign(W[id][k] || {}, { [f]: ahora }); };
    const rolTx = (e, k) => /action leaders training/i.test(e.titulo || "") ? "ser ponente" : k === "p" ? "presentar" : "edificar";
    const cuando = e => { const dt = new Date(e.fecha + "T12:00:00Z"); const [h, m] = String(e.hora || "00:00").split(":").map(Number); return DIAS[dt.getUTCDay()] + " " + dt.getUTCDate() + " de " + MESES[dt.getUTCMonth()] + ", " + ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? " a.m." : " p.m."); };
    for (const id in S) {
      const e = EV[id]; if (!e) continue;
      const ms = Date.parse(e.fecha + "T" + (e.hora || "00:00") + ":00-06:00"); if (ms < ahora) continue;
      for (const k of ["p", "e", "p3", "p4", "ed"]) {
        const v0 = (S[id] || {})[k]; if (!v0 || typeof v0 !== "object" || !v0.n) continue;
        // 15 dic (Edwin): quien se apunta solo (st "sol") espera que un admin o el coordinador lo autorice.
        { const v = v0, esTr0 = /action leaders training/i.test(e.titulo || "") && k !== "ed", qC = esTr0 ? "ser ponente" : k === "p" ? "presentar" : "edificar", cu0 = cuando(e);
          if (v.st === "sol" && !v.ns) { if (!ADM) ADM = (await db.collection("users").where("email", "in", ADMINS).get()).docs.map(x => x.id);
            for (const uid of new Set([...ADM, ...CO].filter(u => u && u !== v.u))) { const tk = await pushDe(uid); if (tk) salida.push([uid, tk, { title: "🙋 " + corto(v.n) + " pide " + qC, body: e.titulo + " · " + cu0 + ". Toque para autorizarlo en Turnos." }]); }
            marca(id, k, "ns"); n++; continue; }
          if (v.st === "ok" && v.sa && !v.nt && v.u) { const tk = await pushDe(v.u); if (tk) salida.push([v.u, tk, { title: "✅ ¡Su turno fue autorizado, " + primer(v.n) + "!", body: "Va a " + qC + " en " + e.titulo + " · " + cu0 + ". Ya sale en la agenda." }]); marca(id, k, "nt"); n++; continue; }
          if (v.st === "nx" && !v.nt && v.u) { const tk = await pushDe(v.u); if (tk) salida.push([v.u, tk, { title: "📅 Sobre su turno, " + primer(v.n), body: "Esta vez no se autorizó " + qC + " en " + e.titulo + ". Gracias por levantar la mano: hay más turnos en la app." }]); marca(id, k, "nt"); n++; continue; } }
        const v = v0; if (!v.a) continue;
        const rol = rolTx(e, k), cu = cuando(e), quien = corto(v.n);
        // 2 dic (Edwin): «X le ha asignado… oportunidad para crecer y mostrarse», recordatorio diario 9 a.m. HN hasta que conteste,
        // el día del evento «hoy es su turno» y 4 h antes «último aviso»; a quien asignó «aún no confirma» a las 24 h.
        // Marcas nuevas atadas a la asignación (v.t): rd = "AAAA-MM-DD|t", rc = cuántos recordatorios, r4/n24 = hora (válidas si ≥ v.t).
        const quienA = String(v.pt || "el Director Nacional Edwin García Go"), quienC = quienA.replace(/^el (director nacional|coordinador del sistema) /i, "");
        const esTr = /action leaders training/i.test(e.titulo || ""), dC = (() => { const dt = new Date(e.fecha + "T12:00:00Z"); return DIAS[dt.getUTCDay()] + " " + dt.getUTCDate(); })();
        const que = esTr ? "como ponente del " + e.titulo : k === "p" ? "para presentar " + e.titulo : "para edificar en " + e.titulo;
        const queC = esTr ? "ser ponente" : k === "p" ? "presentar" : "edificar";
        const hHN = new Date(ahora - 6 * 36e5), hoyK = hHN.toISOString().slice(0, 10), hr = hHN.getUTCHours(), vt = +v.t || 0, ok = x => +x >= vt && +x > 0;
        if (v.st === "p") {
          const nm = primer(v.n);
          if (!v.nt && v.u) { const tk = await pushDe(v.u); if (tk) salida.push([v.u, tk, { title: "🏅 ¡Felicidades, " + nm + "!", body: quienA.replace(/^el /, "El ") + " le ha asignado " + que + " · " + cu + ". Es una oportunidad para crecer como líder y mostrarse ante el equipo. Abra la app y confirme." }]); marca(id, k, "nt"); n++; }
          else if (v.nt && v.u) {
            const diaEv = e.fecha === hoyK, ntK = new Date(+v.nt - 6 * 36e5).toISOString().slice(0, 10), rdOk = String(v.rd || "") === hoyK + "|" + vt;
            if (diaEv && ms - ahora <= 4 * 36e5 && !ok(v.r4)) { const tk = await pushDe(v.u); if (tk) salida.push([v.u, tk, { title: "⚠️ Último aviso, " + nm, body: "Faltan 4 horas para " + e.titulo + ". Si no confirma, su turno podrá pasar a otro líder." }]); marca(id, k, "r4"); n++; }
            else if (hr >= 9 && hr < 20 && !rdOk && ntK !== hoyK && ms - ahora > 4 * 36e5) {
              const tk = await pushDe(v.u), rc = ok(v.t) && String(v.rd || "").endsWith("|" + vt) ? (+v.rc || 0) : 0;
              const R = [
                { title: "⏳ " + nm + ", su turno lo espera", body: quienC + " le asignó " + queC + " el " + dC + ", " + h12(e.hora || "20:00") + ". Cada vez que usted toma el micrófono, crece usted y crece su equipo. Confirme en la app." },
                { title: "🎤 " + nm + ", ¿acepta su turno?", body: "Es su oportunidad para mostrarse como líder y que el equipo lo conozca. " + quienC + " lo eligió para el " + dC + ". Toque Acepto o No puedo." },
                { title: "🌟 " + nm + ", el equipo cuenta con usted", body: quienC + " le confió " + e.titulo + " del " + dC + ". Los líderes se forman al frente. Confírmelo hoy en la app." }];
              const m = diaEv ? { title: "🔔 " + nm + ", hoy es su turno", body: e.titulo + " · hoy, " + h12(e.hora || "20:00") + ". Confirme ahora para que salga en la agenda y en el flyer." } : R[rc % 3];
              if (tk) salida.push([v.u, tk, m]); W[id] = W[id] || {}; W[id][k] = Object.assign(W[id][k] || {}, { rd: hoyK + "|" + vt, rc: rc + 1 }); n++; }
          }
          if (v.pu && !ok(v.n24) && vt && ahora - vt > 24 * 36e5 && ms - ahora > 12 * 36e5) { const tk = await pushDe(v.pu); if (tk) salida.push([v.pu, tk, { title: "⏳ " + quien + " aún no confirma", body: "Su turno para " + queC + " en " + e.titulo + " · " + cu + ". Le seguimos recordando. Toque para reasignar o esperar." }]); marca(id, k, "n24"); n++; }
          if (!v.n12 && v.pu && ms - ahora < 12 * 36e5) { const tk = await pushDe(v.pu); if (tk) salida.push([v.pu, tk, { title: "⏳ " + quien + " aún no confirma", body: "Su turno para " + queC + " en " + e.titulo + " · " + cu + ". Toque para reasignar o esperar." }]); marca(id, k, "n12"); n++; }
        } else if (v.st === "ok" && v.dir && !v.nt && v.u) { const tk = await pushDe(v.u); if (tk) salida.push([v.u, tk, { title: "🏅 ¡Felicidades, " + primer(v.n) + "!", body: quienA.replace(/^el /, "El ") + " le ha asignado " + que + " · " + cu + ". Es una oportunidad para crecer y mostrarse como líder. Ya sale en la agenda y en el flyer." }]); marca(id, k, "nt"); n++; }
        else if (v.st === "no" && !v.na && v.pu) { const tk = await pushDe(v.pu); if (tk) salida.push([v.pu, tk, { title: "✖ " + quien + " no puede " + queC, body: e.titulo + " · " + cu + (v.mot ? ". Motivo: " + v.mot : "") + ". Toque para reasignar." }]); marca(id, k, "na"); n++; }
        else if (v.st === "ok" && v.rt && !v.nk && v.pu) { const tk = await pushDe(v.pu); if (tk) salida.push([v.pu, tk, { title: "✅ " + quien + " aceptó " + queC, body: e.titulo + " del " + dC + " · ya sale en la agenda y en el flyer." }]); marca(id, k, "nk"); n++; }
      }
    }
    if (!DRY && Object.keys(W).length) await ref.set({ s: W }, { merge: true });
    }
    console.log("Turnos con aviso:", n);
  } else if (modo === "pon") {
    // 18 nov (Edwin): ponencias del Training. Un día antes: «ya está su ponencia, véala»; cuando se regenera (config.ponencias[id].act cambia): «descárguela otra vez, ya tiene los números reales».
    // Solo a los ponentes que aceptaron su lugar en Turnos. Dedupe en push_meta/pon.s (id:uid:l / id:uid:a:ACT).
    let J = {}; try { J = JSON.parse(fs.readFileSync(viejoP || "../../data/team.json", "utf8")); } catch {}
    const PON = (J.config || {}).ponencias || {}, EV = {}; (J.calendario || []).forEach(e => { if (e && e.id) EV[e.id] = e; });
    const ahora = Date.now(), mref = db.doc("push_meta/pon"), M = (await mref.get()).data() || {}, sent = new Set(M.s || []), add = [];
    const TK = {}, pushDe = async uid => { if (uid in TK) return TK[uid]; const x = (await db.doc("push/" + uid).get()).data() || {}; hist[uid] = x.h || []; return TK[uid] = x.tk || null; };
    const TD = {};
    for (const id in PON) {
      const e = EV[id], x = PON[id]; if (!e) continue;
      const ms = Date.parse(e.fecha + "T" + (e.hora || "00:00") + ":00-06:00"); if (ms < ahora || ms - ahora > 30 * 36e5) continue;
      const mes = e.fecha.slice(0, 7); if (!(mes in TD)) TD[mes] = ((await db.doc("turnos/" + mes).get()).data() || {}).s || {};
      const S = TD[mes][id] || {}, us = new Set();
      for (const k of ["p", "e", "p3", "p4"]) { const v = S[k]; if (v && typeof v === "object" && v.u && !["p", "no", "sol", "nx"].includes(v.st)) us.add(v.u + "|" + (v.n || "")); }
      const dia = e.fecha === hoyHN() ? "de hoy" : "de mañana", hr = h12(e.hora || "20:00"), tt = x.t || e.titulo;
      for (const un of us) {
        const [uid, nm] = un.split("|"), kl = id + ":" + uid + ":l", ka = id + ":" + uid + ":a:" + (x.act || "");
        const prev = [...sent].find(z => z.startsWith(kl + ":")) || (sent.has(kl) ? kl : null);
        if (!prev) {
          const tk = await pushDe(uid); if (tk) salida.push([uid, tk, { title: "🎓 " + primer(nm) + ", su ponencia " + dia + " está lista", body: "«" + tt + "» · " + hr + ". Ya puede verla y ensayar. Antes del Training le avisamos para que la descargue con los números reales del equipo.", v: "pon" }]);
          add.push(kl + ":" + (x.act || ""));
        } else if (x.act && prev !== kl + ":" + x.act && !sent.has(ka)) {
          const tk = await pushDe(uid); if (tk) salida.push([uid, tk, { title: "🔄 " + primer(nm) + ", descargue su ponencia otra vez", body: "Ya tiene los números reales del equipo para su Training de las " + hr + ". Ábrala en Inicio › Avisos de hoy.", v: "pon" }]);
          add.push(ka);
        }
      }
    }
    // 24 nov (Edwin): TEMA DEL LÍDER. 2 días antes (9 a.m.–6 p.m. HN) «¿Qué tema va a dar?» y el mismo día a partir de las 9 a.m. recordatorio,
    // solo a los ponentes aceptados que aún NO mandaron tema (turnos.s[id].tm[uid].ts). Plazo: 6:00 p.m. del día. Dedupe: id:uid:t2 / id:uid:t0.
    { const hHN = new Date(ahora - 6 * 36e5), hoyK = hHN.toISOString().slice(0, 10), hr = hHN.getUTCHours();
      const masD = (f, n) => new Date(Date.parse(f + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
      if (hr >= 9 && hr < 18) for (const e of (J.calendario || [])) {
        if (!e || !e.id || e.cancel || !/action leaders training/i.test(e.titulo || "")) continue;
        const kk = masD(e.fecha, -2) === hoyK ? "t2" : e.fecha === hoyK ? "t0" : null; if (!kk) continue;
        const mes = e.fecha.slice(0, 7); if (!(mes in TD)) TD[mes] = ((await db.doc("turnos/" + mes).get()).data() || {}).s || {};
        const S = TD[mes][e.id] || {}, TM = S.tm || {}, dw = DIAS[new Date(e.fecha + "T12:00:00Z").getUTCDay()];
        // 24 nov (Edwin): el Ponente 1 (primer lugar aceptado) es el ANFITRIÓN: abre con bienvenida, anuncios y lo que viene. Si hay más ponentes, no se le pide tema.
        const acc = ["p", "e", "p3", "p4"].map(k => S[k]).filter(v => v && typeof v === "object" && v.u && !["p", "no", "sol", "nx"].includes(v.st));
        for (const k of ["p", "e", "p3", "p4"]) { const v = S[k]; if (!v || typeof v !== "object" || !v.u || ["p", "no", "sol", "nx"].includes(v.st)) continue;
          if (TM[v.u] && TM[v.u].ts) continue; const key = e.id + ":" + v.u + ":" + kk; if (sent.has(key) || add.includes(key)) continue;
          const tk = await pushDe(v.u); add.push(key); if (!tk) continue;
          salida.push([v.u, tk, kk === "t2"
            ? { title: "🎓 " + primer(v.n) + ", le toca su Training del " + dw, body: "Elija el título de su Action Leaders Training y descargue su plantilla, su portada y el prompt para prepararlo con la IA.", v: "tema" }
            : { title: "⏰ " + primer(v.n) + ", su Training es hoy a las " + h12(e.hora || "20:00"), body: "Elija su título y descargue su plantilla en la app: portada, ranking del equipo y el prompt para la IA.", v: "tema" }]);
        }
      }
    }
    console.log("Ponencias con aviso:", add.length);
    if (!DRY && add.length) await mref.set({ s: [...sent, ...add].slice(-300), t: ahora }, { merge: true });
  } else if (modo === "salapend") {
    // Presentación virtual (13 nov): rescate a las 24 h (no terminó) y alerta cuando quedan 3 h del beneficio de 24 h (8–10 sin registrarse).
    vista = "sala";
    const ahora = Date.now(), Q = (await db.collection("salaPend").get()).docs, W = [], TK = {};
    const pushDe = async uid => { if (uid in TK) return TK[uid]; const x = (await db.doc("push/" + uid).get()).data() || {}; hist[uid] = x.h || []; return TK[uid] = x.tk || null; };
    for (const d of Q) { const x = d.data(), f = primer(x.n || "Su prospecto");
      if (ahora - (x.t0 || 0) > 4 * 864e5) { W.push([d.ref, null]); continue; }
      if (!x.fin && x.pct > 0 && !x.rs && ahora - (x.t0 || 0) > 24 * 36e5) { const tk = await pushDe(x.u); if (tk) salida.push([x.u, tk, { title: "⏰ " + f + " no terminó su presentación", body: "Se quedó en " + (x.cap ? "«" + x.cap + "» " : "") + "(" + x.pct + "%). Escríbale para que la termine hoy." }]); W.push([d.ref, { rs: ahora }]); }
      if (x.fin && x.pulso >= 8 && x.tf && !x.as && ahora - x.tf >= 21 * 36e5 && ahora - x.tf < 24 * 36e5 && x.como !== "registro") {
        let socio = false; if (x.c) { try { const c = (await db.doc("users/" + x.u + "/crm/" + x.c).get()).data() || {}; socio = c.stage === "Socio" || c.stage === "Cliente"; } catch {} }
        if (!socio) { const tk = await pushDe(x.u); if (tk) salida.push([x.u, tk, { title: "⏳ A " + f + " le quedan 3 horas de su beneficio", body: "Marcó " + x.pulso + "/10 y aún no se registra. Escríbale ahora con su link." }]); }
        W.push([d.ref, { as: ahora }]); }
    }
    console.log("Pendientes:", Q.length, "· cambios:", W.length);
    if (!DRY) for (const [r, u] of W) { if (u) await r.set(u, { merge: true }); else await r.delete(); }
  } else if (modo === "lzg" || modo === "lzg-sync") {
    // Grupo de WhatsApp del Sistema de liderazgo: quién ya se presentó (users.lzG.m == mes) → team/liderazgo.grp;
    // modo lzg además avisa a los miembros (push.sis == 1) que aún no se presentan.
    const mes = new Date().toISOString().slice(0, 7);
    const T = await db.doc("team/liderazgo").get(), G = (T.exists && T.data().grupo) || {};
    if (!(G.link || G.si) || G.m !== mes) { console.log("Sin link del grupo para", mes); return; }
    const ya = (await db.collection("users").where("lzG.m", "==", mes).get()).docs;
    const n = ya.map(d => ((d.data().registro || {}).nombre || "").trim()).filter(Boolean), yaU = new Set(ya.map(d => d.id));
    console.log("Ya se presentaron:", n.length);
    if (!DRY) await db.doc("team/liderazgo").set({ grp: { m: mes, n, t: Date.now() } }, { merge: true });
    if (modo === "lzg") {
      let J = {}; try { J = JSON.parse(fs.readFileSync(new URL("../../data/team.json", import.meta.url))); } catch (e) {}
      const no = ((J.config || {}).lzNoAuto || []);
      const P = (await db.collection("push").where("sis", "==", 1).get()).docs.filter(d => !yaU.has(d.id) && d.data().tk);
      for (const d of P) {
        const u = await db.doc("users/" + d.id).get(), ud = u.exists ? u.data() : {}, nm = (ud.registro || {}).nombre || "";
        if (!nm || no.some(x => mismoNombre(x, nm))) continue;
        const x = d.data(); hist[d.id] = x.h || [];
        const cp = ud.comp && ud.comp.mes === mes && !ud.comp.no; // 1 dic: ya no se pide el compromiso para el grupo
        if (false && !cp) { salida.push([d.id, x.tk, { title: "⚔️ " + primer(nm) + ", haga su compromiso del mes", body: "Es el primer paso para entrar al grupo de WhatsApp del Sistema de liderazgo. Hágalo en Inicio de la app 🎯" }]); continue; }
        salida.push([d.id, x.tk, pick([
          { title: "⚔️ " + primer(nm) + ", su grupo lo espera", body: "Entre al grupo del Sistema de liderazgo y preséntese con su flyer. Está en Inicio de la app 👋" },
          { title: "👋 Preséntese en el grupo del sistema", body: "El equipo quiere darle la bienvenida, " + primer(nm) + ". Abra la app y toque «Entrar al grupo»." },
          { title: "⚔️ Falta un paso, " + primer(nm), body: "Entre al grupo de WhatsApp del Sistema de liderazgo y preséntese. Lo encuentra en Inicio de la app." }], d.id + new Date().toISOString().slice(0, 10))]);
      }
    }
  } else if (modo === "rhito") {
    // 8 nov (Edwin): metas de racha 7/14/21/30. La app escribe constancia/{uid}.rh {m, ini, t} al celebrar; aquí se avisa a su línea de arriba (una vez).
    const lim = Date.now() - 30 * 3600e3, M = (await db.doc("push_meta/rhito").get()).data() || {}, sent = new Set(M.s || []), nuevos = [];
    const H = (await db.collection("constancia").where("rh.t", ">", lim).get()).docs;
    for (const d of H) {
      const rh = d.data().rh || {}, key = d.id + ":" + rh.ini + ":" + rh.m; if (!rh.m || sent.has(key)) continue;
      const u = await db.doc("users/" + d.id).get(), ud = u.exists ? u.data() : {}, nm = (ud.registro || {}).nombre || "";
      const up = [...new Set(((ud.registro || {}).linea || []).filter(Boolean))].slice(0, 6); if (!nm || !up.length) { nuevos.push(key); continue; }
      for (const uid of up) {
        const p = await db.doc("push/" + uid).get(), x = p.exists ? p.data() : {}; if (!x.tk) continue; hist[uid] = x.h || [];
        salida.push([uid, x.tk, pick([
          { title: "🔥 " + primer(nm) + " lleva " + rh.m + " días seguidos", body: "Su rutina diaria no se detiene. Felicítelo hoy desde Mi Racha 👏" },
          { title: "🔥 ¡" + rh.m + " días de racha para " + primer(nm) + "!", body: "La constancia se celebra. Mándele un mensaje desde Mi Racha 💪" }], key + uid)]);
      }
      nuevos.push(key);
    }
    if (!DRY && nuevos.length) await db.doc("push_meta/rhito").set({ s: [...sent, ...nuevos].slice(-400), t: Date.now() }, { merge: true });
  } else if (modo === "rc3" || modo === "rc3top") {
    // 14 nov (Edwin): Mi Racha v3. Ranking del mes = días completos (mesComp), empate presentaciones y puntos. Lee team/constres (1 lectura).
    // rc3 (cada 15 min tras el resumen): «⚔️ X lo acaba de pasar» (solo al superado, 1 al día), vida ganada (al socio + su línea de arriba) y vida usada.
    // rc3top (9:30 p.m.): «Así quedó el top 3 de hoy». Mientras RC3_TODOS sea false, SOLO a los admins (la pantalla nueva es solo admin).
    const RC3_TODOS = true, hoy = hoyHN(), mes = hoy.slice(0, 7);
    const S = (d0 => d0.j ? JSON.parse(d0.j) : (d0.m || {}))((await db.doc("team/constres").get()).data() || {});
    let TJ3 = {}; try { TJ3 = JSON.parse(fs.readFileSync("../../data/team.json", "utf8")); } catch (e) {}
    const L = Object.entries(S).map(([uid, x]) => ({ uid, ...x })).filter(x => x.nombre && x.mes === mes && +x.mesComp > 0)
      .map(x => { let v = 0; try { v = compVol(TJ3, x.nombre); } catch (e) {} return Object.assign(x, { _vol: v }); })
      // 23 nov (Edwin): racha del mes → volumen del mes → personas distintas presentadas (mesPres) → puntos del mes → nombre
      .sort((a, b) => ((+b.vr || 0) - (+a.vr || 0)) || (b._vol - a._vol) || ((+b.mesPres || 0) - (+a.mesPres || 0)) || ((+b.mesPts || 0) - (+a.mesPts || 0)) || String(a.nombre).localeCompare(String(b.nombre), "es"));
    L.forEach((x, i) => x.rk = i + 1);
    let aud = null; if (!RC3_TODOS) aud = new Set((await db.collection("users").where("email", "in", ADMINS).get()).docs.map(d => d.id));
    const ok = uid => !aud || aud.has(uid), pushDe = async uid => { const p = await db.doc("push/" + uid).get(), x = p.exists ? p.data() : {}; if (x.tk) hist[uid] = x.h || []; return x.tk && (x.pr || {}).racha !== false ? x.tk : null; };
    const nm2 = n => String(n || "").trim().split(/\s+/).slice(0, 2).join(" ");
    if (modo === "rc3top") {
      if (L.length < 3) { console.log("Menos de 3 en el ranking."); return; }
      const t3 = L.slice(0, 3).map((x, i) => ["👑", "2.", "3."][i] + " " + primer(x.nombre) + " " + (+x.vr || 0)).join(" · ");
      const P = (await db.collection("push").get()).docs.filter(d => d.data().tk && (d.data().pr || {}).racha !== false && ok(d.id));
      for (const d of P) { hist[d.id] = d.data().h || []; const me = L.find(x => x.uid === d.id);
        salida.push([d.id, d.data().tk, { title: "🔥 Así quedó el top 3 de hoy", body: t3 + (me ? (me.rk <= 3 ? ". ¡Usted está en el top 3! Defienda su lugar mañana." : `. Usted va #${me.rk} con ${+me.vr || 0} ${(+me.vr || 0) === 1 ? "día" : "días"} de racha del mes.`) : ". Complete su rutina mañana y entre al ranking.") }]); }
    } else {
      const ref = db.doc("push_meta/rc3"), M = (await ref.get()).data() || {}, mismo = M.m === mes, pos = mismo ? (M.pos || {}) : {}, pas = mismo ? (M.pas || {}) : {}, vg = mismo ? (M.vg || {}) : {}, vu = mismo ? (M.vu || {}) : {};
      const nPos = {}; L.forEach(x => nPos[x.uid] = x.rk);
      if (mismo) for (const x of L) {
        const antes = pos[x.uid]; if (!antes || x.rk <= antes || pas[x.uid] === hoy || !ok(x.uid)) continue;
        const sup = L.slice(0, x.rk - 1).filter(y => y.uid !== x.uid && pos[y.uid] && pos[y.uid] > antes).pop(); if (!sup) continue;
        const tk = await pushDe(x.uid); if (!tk) continue; pas[x.uid] = hoy;
        salida.push([x.uid, tk, pick([
          { title: `⚔️ ${nm2(sup.nombre)} acaba de pasarlo`, body: `Usted bajó al #${x.rk} en Mi Racha. ¡Complete su rutina hoy y recupere su lugar!` },
          { title: `⚔️ ¡${primer(sup.nombre)} lo pasó en Mi Racha!`, body: `Ahora va #${x.rk}. Un día completo más y vuelve a subir 💪` }], x.uid + hoy)]); }
      for (const x of L) {
        if (x.vg && !vg[x.uid]) { vg[x.uid] = 1; if (ok(x.uid)) { const tk = await pushDe(x.uid); if (tk) salida.push([x.uid, tk, { title: "❤️ ¡Ganó una vida!", body: `7 días seguidos 🔥 Ya tiene ${+x.vn || 1} ${(+x.vn || 1) === 1 ? "vida guardada" : "vidas guardadas"}: si un día no completa su rutina, su racha está protegida.` }]); }
          if (mismo) { const u = await db.doc("users/" + x.uid).get(), up = [...new Set((((u.exists ? u.data() : {}).registro || {}).linea || []).filter(Boolean))].slice(0, 6);
            for (const l of up) { if (!ok(l)) continue; const tk = await pushDe(l); if (tk) salida.push([l, tk, { title: `❤️ ${nm2(x.nombre)} ganó una vida`, body: "7 días seguidos con su rutina completa. Felicítelo desde Mi Racha 👏" }]); } } }
        if (x.vu && vu[x.uid] !== x.vu) { vu[x.uid] = x.vu; if (mismo && ok(x.uid)) { const tk = await pushDe(x.uid); if (tk) salida.push([x.uid, tk, { title: `🛡️ Su vida salvó su racha de ${+x.rv || 0} días`, body: +x.vn > 0 ? `Ese día no sumó en el mes. Le ${+x.vn === 1 ? "queda 1 vida guardada" : "quedan " + x.vn + " vidas guardadas"}. ¡Hoy a cumplir!` : "Ese día no sumó en el mes y ya no le quedan vidas. ¡Hoy a cumplir!" }]); } }
      }
      if (!DRY) await ref.set({ m: mes, pos: nPos, pas, vg, vu, t: Date.now() });
    }
  } else if (modo === "lluvia") {
    // 17 nov (Edwin): Lluvia de prospectos v1. Hoja «Prospectos Ilimitados» → CRM de edwing.go (📣 Campaña, Nuevo) + aviso;
    // y los que Edwin pasa con «📤 Pasar a un Action Leader» (rep/repP en el contacto) → CRM del líder + aviso.
    // LLUVIA_PRUEBA=1 → destino = cuenta de prueba (config.pruebas) y un prospecto falso; no toca la hoja ni los reales.
    const L = await import("./lluvia.mjs");
    const SA = JSON.parse(process.env.FIREBASE_SA), PRUEBA = !!process.env.LLUVIA_PRUEBA, now = Date.now(), hoy = hoyHN();
    let dest = null;
    if (PRUEBA) {
      let pr = []; try { pr = (JSON.parse(fs.readFileSync(new URL("../../data/team.json", import.meta.url))).config || {}).pruebas || []; } catch (e) {}
      const ahF = x => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode("alp|" + x)) { h = (h ^ b) >>> 0; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0").slice(0, 6); };
      const us = (await db.collection("users").get()).docs.find(d => pr.includes(ahF("e:" + String(d.data().email || "").trim().toLowerCase())));
      dest = us ? us.id : null;
      if (!dest) { const { getAuth } = await import("firebase-admin/auth"); let tok;
        do { const r = await getAuth().listUsers(1000, tok); const u = r.users.find(x => pr.includes(ahF("e:" + String(x.email || "").trim().toLowerCase()))); if (u) { dest = u.uid; break; } tok = r.pageToken; } while (tok); }
    } else { const q = await db.collection("users").where("email", "==", ADMINS[2]).limit(1).get(); dest = q.empty ? null : q.docs[0].id; } // 17 nov, 22:13 (Edwin): llegan a edwing.go, su cuenta de trabajo
    if (!dest) { console.log("No encontré la cuenta que recibe los prospectos."); return; }
    if (!PRUEBA) { // mover los que entraron primero a garciagoedwin (solo-admin) → edwing.go
      const q0 = await db.collection("users").where("email", "==", ADMINS[0]).limit(1).get(), viejo = q0.empty ? null : q0.docs[0].id;
      if (viejo && viejo !== dest) { const V = (await db.collection(`users/${viejo}/crm`).where("cat", "array-contains", "camp").get()).docs; let nm = 0;
        for (const d of V) { const t = db.doc(`users/${dest}/crm/${d.id}`); if (!DRY) { if (!(await t.get()).exists) await t.set(d.data()); await d.ref.delete(); } nm++; }
        if (nm) console.log("Movidos a la cuenta de trabajo:", nm); } }
    const meta = db.doc("push_meta/lluvia" + (PRUEBA ? "P" : "")), M = (await meta.get()).data() || {}, ids = M.ids || {};
    let leads = [];
    if (PRUEBA) leads = [{ id: "l:9990" + String(now).slice(-8), t: now, int: "las_dos", email: "", n: "prospecto de prueba", tel: "+50400000000", form: "Prueba", org: false, pl: "fb", camp: "Prueba de la app" }];
    else { try { leads = L.prospectos(await L.leerHoja(SA)); } catch (e) { if (e.sinPermiso) { console.log("SIN PERMISO: comparta la hoja «Prospectos Ilimitados» como Lector con la cuenta de servicio."); return; } throw e; } }
    const DESDE = Date.parse("2026-11-17T19:25:00-06:00");
    const nuevos = leads.filter(p => !ids[p.id] && (p.t || now) >= DESDE && !/test/i.test(p.st));
    console.log("Filas en la hoja:", leads.length, "· nuevas:", nuevos.length);
    const ok = [];
    if (nuevos.length) {
      const crm = (await db.collection(`users/${dest}/crm`).get()).docs.map(d => ({ id: d.id, ...d.data() }));
      for (const p of nuevos) {
        const c = L.contactoDe(p, now), id = L.idDoc(p.id), d8 = L.dig8(c.phone);
        const ya = crm.find(x => x.id === id) || (d8.length === 8 && crm.find(x => L.dig8(x.phone) === d8)) || null;
        if (!DRY) {
          if (!ya) { await db.doc(`users/${dest}/crm/${id}`).set(c); crm.push({ id, ...c }); }
          else if (ya.id !== id) await db.doc(`users/${dest}/crm/${ya.id}`).set({ note: (ya.note ? ya.note + " · " : "") + c.note, cat: [...new Set([...(Array.isArray(ya.cat) ? ya.cat : []), "camp"])], camp: c.camp, updated: now }, { merge: true });
          ids[p.id] = now;
        }
        if (!ya || ya.id !== id) ok.push({ c, ya: !!ya });
      }
      console.log("Al CRM:", ok.filter(x => !x.ya).length, "nuevos ·", ok.filter(x => x.ya).length, "ya estaban (se agregó la nota)");
      const P = (await db.doc("push/" + dest).get()).data() || {};
      if (ok.length && P.tk && (P.pr || {}).camp !== false) { hist[dest] = P.h || [];
        const n1 = ok[0].c, it = (n1.camp || {}).int;
        salida.push([dest, P.tk, ok.length === 1
          ? { title: "📣 Nuevo prospecto de la campaña", body: primer(n1.name) + (it ? " · le interesa: " + it : "") + ". Escríbale ya: el primer contacto rápido es el que más funciona.", v: "camp" }
          : { title: `📣 ${ok.length} prospectos nuevos de la campaña`, body: ok.slice(0, 4).map(x => primer(x.c.name)).join(", ") + (ok.length > 4 ? " y " + (ok.length - 4) + " más" : "") + ". Están en su CRM con la etiqueta 📣 Campaña.", v: "camp" }]); }
      else if (ok.length) console.log("La cuenta que recibe no tiene avisos activados.");
    }
    if (!DRY) { const K = Object.entries(ids).sort((a, b) => b[1] - a[1]).slice(0, 3000); await meta.set({ ids: Object.fromEntries(K), t: now }); }
    // Reparto: contactos que Edwin pasó a un Action Leader
    const R = (await db.collection(`users/${dest}/crm`).where("repP", "==", true).get()).docs;
    let nR = 0;
    for (const d of R) {
      const x = d.data(), r = x.rep || {}; if (!r.u || r.u === dest) continue;
      const tgt = db.doc(`users/${r.u}/crm/${d.id}`), ex = await tgt.get(), cp = x.camp || {}, de = r.dn || "su líder";
      if (!DRY) {
        if (!ex.exists) {
          const c = { name: x.name || "Prospecto", phone: x.phone || "", cc: x.cc || "", stage: "Nuevo", stT: now,
            note: "📣 Campaña · se lo pasó " + de + " el " + new Date(now).toLocaleDateString("es-HN", { day: "numeric", month: "short", timeZone: "America/Tegucigalpa" }) + (cp.int ? " · Le interesa: " + cp.int : ""),
            next: hoy, cat: ["camp"], camp: { ...cp, de: dest, dn: de }, creado: now, updated: now };
          if (x.email) c.email = x.email;
          await tgt.set(c);
        }
        await d.ref.set({ repP: false, rep: { ...r, st: "ok", ok: now, chk: now + 3 * 36e5 } }, { merge: true });
      }
      nR++;
      const P = (await db.doc("push/" + r.u).get()).data() || {};
      if (P.tk && !ex.exists) { hist[r.u] = P.h || []; salida.push([r.u, P.tk, { title: "📣 " + primer(de) + " le pasó un prospecto", body: primer(x.name) + (cp.int ? " · le interesa: " + cp.int : "") + ". Ya está en su CRM con la etiqueta 📣 Campaña. ¡Escríbale hoy!", v: "camp" }]); }
    }
    if (nR) console.log("Pasados a Action Leaders:", nR);
  } else if (modo === "crec") {
    // 26 nov (Edwin): resumen PRIVADO de la semana de «Mi crecimiento» (1 % diario). users/{uid}/datos/crec.p = un carácter 0–5 por día.
    const fC = ch => (+ch > 0 ? 1 + 0.01 * (+ch) / 5 : 0.99);
    const P = (await db.collection("push").get()).docs.filter(d => d.data().tk);
    for (const d of P) {
      const c = (await db.doc("users/" + d.id + "/datos/crec").get()).data();
      if (!c || !c.ini || !c.p || String(c.p).length < 3) continue;
      const p = String(c.p); let f = 1; for (const ch of p) f *= fC(ch);
      let g = 1; for (const ch of p.slice(-7)) g *= fC(ch);
      const pc = (g - 1) * 100, x = "×" + (f >= 10 ? f.toFixed(1) : f.toFixed(2)), ps = Math.abs(pc).toFixed(1).replace(".0", "") + " %";
      const x2 = d.data(); hist[d.id] = x2.h || [];
      salida.push([d.id, x2.tk, pc >= 0
        ? { title: "📈 Esta semana creció +" + ps, body: "Ya va en " + x + " desde que empezó. Mañana empieza otra semana: ¡un 1 % más cada día!" }
        : { title: "📉 Esta semana bajó " + ps, body: "Va en " + x + ". Lo importante es levantarse: mañana complete su rutina y vuelva a crecer." }]);
    }
  } else if (modo === "viaje") {
    // 8 nov (Edwin): invitar a llenar el formulario de testimonios de viaje (cada semana) a quien NO ha respondido
    // (users.viaj = "Ya lo hice"/"No me interesa") y NO tiene testimonio publicado (data/hist.json tx[].n).
    let tx = []; try { tx = Object.values(JSON.parse(fs.readFileSync(new URL("../../data/hist.json", import.meta.url))).tx || {}).map(x => x && x.n).filter(Boolean); } catch (e) {}
    const resp = new Set((await db.collection("users").where("viaj.t", ">", 0).get()).docs.map(d => d.id));
    const P = (await db.collection("push").get()).docs.filter(d => d.data().tk && !resp.has(d.id));
    for (const d of P) {
      const u = await db.doc("users/" + d.id).get(), ud = u.exists ? u.data() : {}, nm = (ud.registro || {}).nombre || "";
      if (!nm || /garciagoedwin@gmail\.com/i.test(ud.email || "") || tx.some(x => mismoNombre(x, nm))) continue;
      const x = d.data(); hist[d.id] = x.h || [];
      salida.push([d.id, x.tk, pick([
        { title: "✈️ " + primer(nm) + ", ¿ya viajó con inCruises?", body: "Comparta sus fotos y su experiencia: puede salir en la historia del día de todo el equipo. Toque aquí 📸" },
        { title: "📸 Su viaje puede inspirar al equipo", body: primer(nm) + ", si ya viajó con inCruises, suba sus fotos y cuéntenos cómo le fue. Es rápido." },
        { title: "🌴 ¡Queremos ver sus fotos de viaje!", body: "Si ya disfrutó su membresía, " + primer(nm) + ", compártala con el equipo desde la app." }], d.id + new Date().toISOString().slice(0, 10))]);
    }
  } else if (modo === "tut") {
    // 6 dic (Edwin): recordatorio semanal (miércoles 10 a.m. HN) a quien tiene tutoriales pendientes (constancia.tu.n < config.tut).
    let M = 0; try { M = ((JSON.parse(fs.readFileSync(new URL("../../data/team.json", import.meta.url))).config || {}).tut || []).filter(x => x && x.k && x.yt).length; } catch (e) {}
    if (!M) { console.log("Sin tutoriales"); } else {
      const C = {}; (await db.collection("constancia").get()).docs.forEach(d => { C[d.id] = d.data(); });
      const P = (await db.collection("push").get()).docs.filter(d => d.data().tk);
      let n0 = 0;
      for (const d of P) { const c = C[d.id]; if (!c || !c.nombre) continue; const n = Math.min(M, (c.tu && +c.tu.n) || 0), f = M - n; if (f <= 0) continue;
        const x = d.data(); hist[d.id] = x.h || []; n0++;
        salida.push([d.id, x.tk, { title: "📚 " + primer(c.nombre) + ", tiene " + (f === 1 ? "1 tutorial pendiente" : f + " tutoriales pendientes"), body: "Son cortos y le ayudan a usar la app y la plataforma. Véalos en Academia › Tutoriales.", v: "tut" }]); }
      console.log("Con tutoriales pendientes:", n0);
    }
  } else if (modo === "cons") {
    // 29 dic (Edwin): lunes 8 a.m. HN · al patrocinador, sus directos que van en 0 días la semana pasada o que bajaron mucho.
    // No salen: nuevos de menos de 7 días, clientes (sin abrir la app en 14 días), ahorro pendiente. Guarda push/{pat}.cons {t, l} (privado).
    const hn = new Date(Date.now() - 6 * 36e5); hn.setUTCHours(0, 0, 0, 0);
    const lun = new Date(hn.getTime() - ((hn.getUTCDay() + 6) % 7) * 864e5), wk0 = lun.toISOString().slice(0, 10), wk1 = new Date(lun.getTime() - 7 * 864e5).toISOString().slice(0, 10);
    const C = {}; (await db.collection("constancia").get()).docs.forEach(d => { C[d.id] = d.data(); });
    const users = (await db.collection("users").get()).docs.map(d => ({ uid: d.id, ...d.data() }));
    const { claveDe } = await import("./aprobar.mjs");
    const pend = new Set(); try { for (const r of await leerAhorro(db)) for (const k of r.k || []) if (k) pend.add(k); } catch (e) { console.log("sin ahorro.enc"); }
    let pr = []; try { pr = ((JSON.parse(fs.readFileSync(new URL("../../data/team.json", import.meta.url))).config || {}).pruebas) || []; } catch (e) {}
    const G = {}, ms = Date.now(); let n0 = 0, nb = 0;
    for (const u of users) {
      const R = u.registro || {}, pat = R.patrocinadorUid, nm = R.nombre || ""; if (!pat || !nm || u.soloAdm || ADMINS.includes(String(u.email || "").toLowerCase())) continue;
      if (R.fecha && ms - Date.parse(R.fecha) < 7 * 864e5) continue;
      const ks = claveDe(u); if (ks.some(k => pend.has(k) || pr.includes(k))) continue;
      const c = C[u.uid]; if (!c || !(+c.u > ms - 14 * 864e5)) continue; // cliente o inactivo hace mucho: fuera
      let k = "";
      if ((c.wk || "") < wk1) k = "0";
      else if (c.wk === wk1) { if (!(+c.semComp)) k = "0"; else if ((+c.pSemPts || 0) >= 15 && (+c.semPts || 0) <= (+c.pSemPts) * 0.4) k = "b"; }
      else if (c.wk === wk0 && c.pwk === wk1 && c.pSemPts === 0) k = "0";
      if (!k) continue; k === "0" ? n0++ : nb++;
      (G[pat] = G[pat] || []).push({ u: u.uid, n: nm, k, a: +c.pSemPts || 0, b: c.wk === wk1 ? (+c.semPts || 0) : 0, d: c.wk === wk1 ? (+c.semComp || 0) : 0 });
    }
    const P = {}; (await db.collection("push").get()).docs.forEach(d => P[d.id] = d.data());
    for (const [pat, L] of Object.entries(G)) {
      if (!DRY) await db.doc("push/" + pat).set({ cons: { t: ms, w: wk1, l: L.slice(0, 40) } }, { merge: true });
      const x = P[pat]; if (!x || !x.tk) continue; hist[pat] = x.h || [];
      const nms = L.slice(0, 3).map(z => primer(z.n)).join(", "), N = L.length;
      salida.push([pat, x.tk, pick([
        { title: `📉 ${N === 1 ? "1 de sus directos necesita" : N + " de sus directos necesitan"} una llamada esta semana`, body: `${nms}${N > 3 ? " y " + (N - 3) + " más" : ""}. Una llamada a tiempo cambia la semana. Toque para escribirles.`, v: "cons" },
        { title: `📞 Esta semana llame a ${nms}${N > 3 ? " y " + (N - 3) + " más" : ""}`, body: `${N === 1 ? "Bajó" : "Bajaron"} su constancia la semana pasada. Toque para ver la lista con su mensaje listo.`, v: "cons" }], pat + wk0)]);
    }
    console.log("Constancia → patrocinadores:", Object.keys(G).length, "· en 0:", n0, "· bajaron:", nb);
  } else if (modo === "y27") {
    // 29 dic (Edwin): 31 dic 9:00 p.m. HN se abre Mi Año 2027 para todos → aviso a todos con token.
    const P = (await db.collection("push").get()).docs.filter(d => d.data().tk);
    for (const d of P) { const x = d.data(); hist[d.id] = x.h || [];
      salida.push([d.id, x.tk, pick([
        { title: "🚀 Ya puede planificar su 2027", body: "Su año empieza con una decisión. Abra la app, firme su Mi Año 2027 y planifique su mes de enero.", v: "y27" },
        { title: "🎆 ¡Su 2027 empieza hoy!", body: "Entre a la app y haga su Mi Año 2027: su meta, su rango y su ruta. Después, su plan de enero.", v: "y27" }], d.id)]); }
  } else { console.log("Modo desconocido:", modo); process.exit(1); }

  console.log(`${salida.length} avisos para enviar${DRY ? " (prueba, no se envían)" : ""}.`);
  if (DRY || !salida.length) { if (modo !== "sinapp" && modo !== "cons") { const P2 = new Map(); salida.forEach(([, , m]) => { const k = m.title.replace(/,\s*[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/, ", [nombre]"); P2.set(k, (P2.get(k) || 0) + 1); }); [...P2].slice(0, 15).forEach(([t, c]) => console.log("·", c, "×", t)); } return; } // logs públicos: sin nombres ni textos personales
  for (let i = 0; i < salida.length; i += 400) {
    const lote = salida.slice(i, i + 400);
    const r = await fcm.sendEach(lote.map(([, tk, m]) => ({ token: tk,
      webpush: { notification: { title: m.title, body: m.body, icon: ICON, badge: ICON }, fcmOptions: { link: APP + (APP.includes("?") ? "&" : "?") + "av=" + avDestino(modo, m) } } })));
    r.responses.forEach((x, j) => { if (!x.success) { const code = (x.error && x.error.code) || "";
      console.log("Falló", lote[j][0].slice(0, 5) + "…", code);
      if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code)) db.doc("push/" + lote[j][0]).set({ tk: FieldValue.delete() }, { merge: true }).catch(() => {}); } });
    console.log(`Enviados: ${r.successCount} · fallidos: ${r.failureCount}`);
    // Historial para el Centro de avisos de la app (últimos 15 por persona)
    const t = Date.now();
    await Promise.all(lote.map(([uid, , m], j) => r.responses[j].success ? db.doc("push/" + uid).set({ h: (hist[uid] || []).concat([{ t, ti: m.title, b: m.body, v: avDestino(modo, m) }]).slice(-30) }, { merge: true }).catch(() => {}) : null));
  }
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
