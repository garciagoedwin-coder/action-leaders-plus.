// 3 dic: fotos en dos tamaños. Copia la foto grande a fotoG/{id} y deja en fotos/{id}.img una miniatura de 192 px.
// Uso: DRY=1 node fotosmin.mjs (solo cuenta). Necesita jimp (npm i --no-save jimp@0.22.12). Logs: solo conteos.
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
const Jimp = (await import("jimp")).default;
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) }); const db = getFirestore();
const DRY = !!process.env.DRY, S = 192; let n = 0, hechas = 0, ya = 0, url = 0, err = 0, antes = 0, despues = 0;
for (const d of (await db.collection("fotos").get()).docs) { const x = d.data() || {}; n++; const img = x.img || "";
  if (x.g) { ya++; continue } if (!/^data:image\//.test(img)) { if (img) url++; continue }
  if (img.length < 24000) { continue }
  try { const b = Buffer.from(img.split(",")[1], "base64"); const im = await Jimp.read(b); im.cover(S, S).quality(80);
    const mi = await im.getBase64Async(Jimp.MIME_JPEG); antes += img.length; despues += mi.length;
    if (!DRY) { await db.doc("fotoG/" + d.id).set({ img, t: Date.now() }); await db.doc("fotos/" + d.id).set({ img: mi, g: 1, t: Date.now() }, { merge: true }) }
    hechas++ } catch (e) { err++ } }
console.log(DRY ? "PRUEBA" : "HECHO", "· fotos", n, "· achicadas", hechas, "· ya estaban", ya, "· enlace (sin tocar)", url, "· errores", err, "· antes", Math.round(antes / 1024), "KB · después", Math.round(despues / 1024), "KB");
process.exit(0);
