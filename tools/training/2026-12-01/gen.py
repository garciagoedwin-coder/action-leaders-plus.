#!/usr/bin/env python3
# Diciembre Sin Límites · Action Leaders Training 1 dic 2026 (parte de Edwin). Genera deck.html.
import json, os, re, unicodedata, html
AQ = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(AQ, '..', '..', '..'))
T = json.load(open(os.path.join(R, 'data/team.json'), encoding='utf-8'))
M = json.load(open(os.path.join(AQ, 'fotos/map.json'), encoding='utf-8'))
M.update({'Edwin Garcia Go': 'f-edwin.jpg', 'Mayckol Turcios': 'f-mayckol.jpg', 'Yeny Castellanos': 'f-yeny.jpg',
          'Yeny mildred Castellanos castellanos': 'f-yeny.jpg', 'Jessica yonari Cardona rauda': 'f-jessica.jpg',
          'Jessica Yonari Cardona Rauda': 'f-jessica.jpg'})
e = html.escape
PART = {'de', 'del', 'la', 'los', 'las', 'y'}

def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

def bonito(s):
    return ' '.join(w if w.lower() in PART else w[:1].upper() + w[1:].lower() for w in s.split())

def corto(s):
    w = bonito(s).split()
    if len(w) >= 4: return w[0] + ' ' + w[2]
    if len(w) == 3: return w[0] + ' ' + w[1]
    return ' '.join(w)

def foto(n):
    f = M.get(n)
    if not f:
        ks = set(norm(n).split()) - PART
        for k, v in M.items():
            if v and len(ks) >= 2 and ks <= set(norm(k).split()): f = v; break
    return ('fotos/' + f) if f and os.path.exists(os.path.join(AQ, 'fotos', f)) else None

def ini(n):
    w = [x for x in bonito(n).split() if x.lower() not in PART]
    return (w[0][:1] + (w[1][:1] if len(w) > 1 else '')).upper()

def av(n, px, ring='#2AC1F1', cls=''):
    f = foto(n)
    st = f'width:{px}px;height:{px}px;border-color:{ring}'
    if f: return f'<img class="av {cls}" src="{f}" style="{st}" alt="">'
    return f'<div class="av ini {cls}" style="{st};font-size:{int(px*.36)}px">{ini(n)}</div>'

def acentos(s):
    for a, b in [('Garcia', 'García'), ('Diaz', 'Díaz'), ('Nunez', 'Núñez'), ('Calderon', 'Calderón'), ('Josue', 'Josué'), ('Meza', 'Meza'),
                 ('Melendez', 'Meléndez'), ('Hernandez', 'Hernández'), ('Dubon', 'Dubón'), ('Munoz', 'Muñoz'), ('Martinez', 'Martínez'),
                 ('Lopez', 'López'), ('Rodriguez', 'Rodríguez'), ('Juarez', 'Juárez'), ('Avilez', 'Avilez')]:
        s = re.sub(r'\b' + a + r'\b', b, s)
    return s

def nm(s): return acentos(corto(s))

# ---------- datos ----------
rk = sorted([x for x in T['ranking'] if x.get('volumen', 0) > 0], key=lambda x: (-x['volumen'], -x['activaciones']))
acts = [a for a in T['activaciones'] if a['fecha'][:7] == '2026-11' and not (a.get('ps') or a.get('sc'))]
acts.sort(key=lambda a: a['fecha'])
tl = [x for x in rk if x['volumen'] >= 500 and norm(x['nombre']) != norm('Edwin García Go')]
VOL = sum(x['volumen'] for x in rk); NACT = len(acts); PREM = sum(1 for a in acts if a['paquete'] == 'Premium')
ULT = sum(1 for a in acts if a['fecha'] >= '2026-11-30T06:00')  # 30 nov 6 a.m. HN en adelante
COMP = [('Francisco Caballero', 200, 2000), ('Jessica Yonari Cardona Rauda', 200, 2000), ('Juan Carlos Granados Claros', 700, 1700),
        ('Zamir Fuentes', 500, 1200), ('Kemyie Nunez', 500, 1000), ('Nancy Diaz', 500, 1000), ('Edwin Garcia Go', 400, 700),
        ('Christhopher Aguirre', 500, 500), ('Nathaly Casanova', 200, 500), ('Yeny Castellanos', 200, 200), ('Rosa Cantillano', 200, 200)]
NUEVOS = [('Josue Antony Navarro Rubio', 'md'), ('Maynor Larios', 'md'), ('Francisco Caballero', 'md'), ('Genny Aguilar', 'md'),
          ('Flor Reyes', 'smd'), ('Juan Carlos Granados Claros', 'smd'), ('Nancy Diaz', 'smd')]
TODOS = [('Flor Reyes', 'smd'), ('Juan Carlos Granados Claros', 'smd'), ('Nancy Diaz', 'smd'),
         ('Josue Antony Navarro Rubio', 'md'), ('Maynor Larios', 'md'), ('Francisco Caballero', 'md'), ('Genny Aguilar', 'md'),
         ('Karen Lizeth Paz Escober', 'md'), ('Karla Patricia Calderon Fajardo', 'md')]
RG = {'md': ('Marketing Director', '#15803D', '../../../media/cert/pin-md.png'), 'smd': ('SM Director', '#1D4ED8', '../../../media/cert/pin-smd.png')}
FR_RG = {
 'Josue Antony Navarro Rubio': 'Constancia todos los días: así se construye un rango.',
 'Maynor Larios': 'Cerró el mes en el primer lugar. El ejemplo se nota.',
 'Francisco Caballero': 'Dio su palabra y la cumplió, punto por punto.',
 'Genny Aguilar': 'Volvió por su rango y lo logró. Así se regresa.',
 'Flor Reyes': 'Primer lugar del mes y un equipo que crece con ella.',
 'Juan Carlos Granados Claros': 'Cumplió su compromiso y subió de nivel.',
 'Nancy Diaz': 'Lidera con el ejemplo y su equipo lo sigue.'}

# ---------- piezas ----------
LOGO_B = '../../../media/logos/action-leaders-blanco.png'
def foot(t, dark=True):
    img = LOGO_B if dark else '../../../media/logos/action-leaders-oscuro.png'
    return f'<div class="foot"><span>{t}</span><img src="{img}" alt=""></div>'
FT = 'Diciembre Sin Límites · Action Leaders Training · 1 dic'

def dark(inner, ph=True):
    return f'<section class="s d">{"<div class=ph></div>" if ph else ""}<div class="gl"></div>{inner}{foot(FT)}</section>'
def light(inner):
    return f'<section class="s l">{inner}{foot(FT, False)}</section>'
def gold(inner):
    return f'<section class="s g"><div class="gph"></div><div class="ggl"></div>{inner}{foot(FT)}</section>'
def frase(k, a, b, autor=''):
    return dark(f'<div class="z" style="display:flex;flex-direction:column;justify-content:center;height:100%"><p class="k">{k}</p>'
                f'<h1 style="margin:28px 0 0;font-size:112px;max-width:1500px">{a}<br><span class="c">{b}</span></h1>'
                + (f'<p class="t" style="margin-top:44px">{autor}</p>' if autor else '') + '</div>')

S = []
# 1 PORTADA
S.append(f'''<section class="s d"><div class="ph"></div><div class="gl"></div>
 <div class="z" style="display:flex;height:100%;align-items:center;gap:90px">
  <div style="flex:none"><div class="logoT"><div class="a">ACTION <b>LEADERS</b></div><div class="tr">Training!</div></div>
   <p style="margin-top:40px;font:800 24px F;letter-spacing:.32em;color:rgba(255,255,255,.75)">LIDERA · FORMA · IMPACTA · TRASCIENDE</p></div>
  <div style="flex:1;border-left:2px solid rgba(42,193,241,.35);padding-left:80px">
   <p class="k">Cierre de noviembre · Arranque de diciembre</p>
   <h1 style="margin:22px 0 26px;font-size:120px">DICIEMBRE<br><span class="c">SIN LÍMITES.</span></h1>
   <p class="t" style="max-width:820px">Celebramos lo que logramos juntos y nos comprometemos con lo que viene.</p>
   <div style="display:flex;gap:46px;margin-top:46px;align-items:flex-end">
    <div><div class="big" style="color:#fff;white-space:nowrap">MAR 1 DIC</div><div style="font:700 24px F;letter-spacing:.18em;color:#2AC1F1;margin-top:8px">8:00 PM · HONDURAS</div></div>
    <div style="font:600 28px/1.35 F;color:rgba(255,255,255,.85);white-space:nowrap">Con <b style="color:#fff">Zamir Fuentes</b>,<br><b style="color:#fff">Mayckol Turcios</b><br>y <b style="color:#fff">Edwin García Go</b></div>
   </div></div></div></section>''')

# 2 PRESENTA EDWIN
S.append(dark(f'''<div class="z" style="display:flex;height:100%;align-items:center;gap:110px;padding-left:40px">
  {av('Edwin Garcia Go', 540)}
  <div><p class="k">Cierre del Training</p>
   <h1 style="margin:22px 0 28px;font-size:118px">EDWIN<br><span class="c">GARCÍA GO</span></h1>
   <span class="pill" style="background:#DC2626">National Director</span>
   <p class="t" style="margin-top:40px;max-width:940px">«Noviembre nos enseñó de lo que somos capaces cuando todos jalamos para el mismo lado.»</p></div></div>'''))

# 3 NUMEROS
pct = round(VOL * 100 / 30000)
S.append(dark(f'''<div class="z"><p class="k">Noviembre en números</p>
 <h1 style="margin:18px 0 60px">LO <span class="c">LOGRAMOS.</span></h1>
 <div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:34px">
  <div class="dc"><div class="num" style="font-size:150px">{VOL:,}</div><h3>pts de volumen nuevo</h3><p>La meta era 30,000. Llegamos al <b style="color:#2AC1F1">{pct} %</b>.</p>
   <div class="bar"><i style="width:100%"></i></div></div>
  <div class="dc"><div class="num">{NACT}</div><h3>socios nuevos</h3><p>Personas que hoy empiezan su camino con nosotros.</p></div>
  <div class="dc"><div class="num">{PREM}</div><h3>entraron Premium</h3><p>De cada 4 socios nuevos, 3 escogieron Premium.</p></div>
 </div>
 <div class="dc" style="margin-top:34px;display:flex;align-items:center;gap:36px"><div class="num" style="color:#F5B700">{ULT}</div>
  <p style="font:600 36px/1.35 P;color:#fff">cierres el último día. <span style="color:#2AC1F1">Así se ve un equipo que no suelta la meta.</span></p></div></div>'''))

# 4 FRASE
S.append(frase('Lo que aprendimos', 'LA META NO SE', 'NEGOCIA. SE CUMPLE.', '#HASTAQUEFUNCIONE'))

# 5 RANKING ACTIVACIONES
top = rk[:8]
def fila(i, x):
    return (f'<div class="rr">{av(x["nombre"], 74, "#DAE1E8")}<b>{e(nm(x["nombre"]))}</b>'
            f'<span>{x["activaciones"]} act.</span><em>{x["volumen"]:,} pts</em></div>')
S.append(light(f'''<p class="k">Ranking de activaciones · noviembre</p>
 <h2 style="margin:16px 0 40px">LOS QUE MARCARON <span class="c">EL RITMO.</span></h2>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px 46px">{''.join(fila(i, x) for i, x in enumerate(top))}</div>
 <p style="margin-top:30px;font:600 26px F;color:#5D6470">Ordenado por volumen nuevo del mes · Equipo › Ranking › Activaciones</p>'''))

# 6 PRIMER LUGAR COMPARTIDO
S.append(gold(f'''<div class="z" style="text-align:center;padding-top:10px"><p class="k" style="color:#F5C542">Primer lugar · activaciones de noviembre</p>
 <h1 style="margin:16px 0 50px;color:#fff">EMPATE EN LA <span style="color:#F5C542">CIMA.</span></h1>
 <div style="display:flex;justify-content:center;gap:150px">
  <div>{av('Flor Reyes', 330, '#F5C542')}<h3 class="gn">FLOR REYES</h3><p class="gs">2,500 pts · 5 activaciones</p></div>
  <div>{av('Maynor Larios', 330, '#F5C542')}<h3 class="gn">MAYNOR LARIOS</h3><p class="gs">2,500 pts · 5 activaciones</p></div></div>
 <div class="gpill">🎟️ Comparten el incentivo de viaje</div></div>'''))

# 7 MI RACHA LIBROS
R3 = [('Josue Delgado', '30 de 30 días'), ('Betty Amador', '30 de 30 días'), ('Karla Patricia Calderon Fajardo', '29 de 30 días')]
S.append(dark(f'''<div class="z" style="text-align:center"><p class="k">🔥 Mi Racha · premio Libros</p>
 <h1 style="margin:16px 0 60px">CONSTANCIA <span class="c">QUE INSPIRA.</span></h1>
 <div style="display:flex;justify-content:center;gap:110px">{''.join(f'<div>{av(n, 280, "#F97316")}<h3 class="gn">{e(nm(n)).upper()}</h3><p class="gs" style="color:#FDBA74">🔥 {d}</p></div>' for n, d in R3)}</div>
 <p class="t" style="margin-top:50px">Los 3 primeros lugares de Mi Racha se llevan su paquete de libros. 📚</p></div>'''))

# 8 COMPROMISOS CUMPLIDOS
S.append(light(f'''<p class="k">Compromiso del mes</p>
 <h2 style="margin:16px 0 40px">DIERON SU PALABRA <span class="c">Y LA CUMPLIERON.</span></h2>
 <div class="g6">{''.join(f'<div class="pc">{av(n, 120, "#12805C")}<b>{e(nm(n))}</b><span>✅ Logró {lo:,} pts</span><i>Meta: {c:,}</i></div>' for n, c, lo in COMP)}</div>'''))

# 9-10 SOCIOS NUEVOS
def grid(L, per):
    return ''.join(f'<div class="sn">{av(a["socio"], 96, "#F5C542" if a["paquete"] == "Premium" else "#2AC1F1")}<b>{e(nm(a["socio"]))}</b>'
                   f'<span>{"★ Premium" if a["paquete"] == "Premium" else a["paquete"]}</span></div>' for a in L)
h = (NACT + 1) // 2
for i, L in enumerate([acts[:h], acts[h:]]):
    S.append(dark(f'''<div class="z"><p class="k">Bienvenidos a la familia · {i + 1} de 2</p>
 <h2 style="margin:10px 0 34px;color:#fff">{NACT} SOCIOS NUEVOS <span class="c">EN NOVIEMBRE.</span></h2>
 <div class="g9">{grid(L, h)}</div></div>''', ph=False))

# 11 TEAM LEADERS 500
S.append(gold(f'''<div class="z"><p class="k" style="color:#F5C542">500 pts nuevos en noviembre</p>
 <h2 style="margin:10px 0 14px;color:#fff">DOBLE <span style="color:#F5C542">FELICITACIÓN.</span></h2>
 <p style="font:600 30px F;color:rgba(255,255,255,.85);margin-bottom:44px">🎁 Membresía gratuita · ⚔️ Acceso al Sistema de liderazgo como Espartano</p>
 <div class="g9 g10">{''.join(f'<div class="sn">{av(x["nombre"], 112, "#F5C542")}<b>{e(nm(x["nombre"]))}</b><span>{x["volumen"]:,} pts</span></div>' for x in tl)}</div></div>'''))

# 12 FRASE
S.append(frase('Lo que viene', 'EL RANGO SE GANA', 'UN DÍA A LA VEZ.', 'La rutina de hoy es el rango de mañana.'))

# 13 RANGOS DEL MES
def rgcard(n, k):
    t, c, pin = RG[k]
    return f'<div class="rc">{av(n, 150, c)}<b>{e(nm(n))}</b><span class="pill" style="background:{c};font-size:20px;padding:8px 18px">{t}</span></div>'
S.append(gold(f'''<div class="z"><p class="k" style="color:#F5C542">Rangos del mes · noviembre</p>
 <h2 style="margin:10px 0 44px;color:#fff">NUESTROS <span style="color:#F5C542">RANGOS.</span></h2>
 <div class="g5">{''.join(rgcard(n, k) for n, k in TODOS)}</div></div>'''))

# 14-20 UNA POR RANGO NUEVO
for n, k in NUEVOS:
    t, c, pin = RG[k]
    S.append(gold(f'''<div class="z" style="display:flex;height:100%;align-items:center;gap:110px;padding-left:30px">
  <div style="position:relative">{av(n, 560, '#F5C542', 'gav')}<img src="{pin}" class="pin" alt=""></div>
  <div><p class="k" style="color:#F5C542">Nuevo rango · noviembre 2026</p>
   <h1 style="margin:22px 0 28px;font-size:112px;color:#fff">{e(nm(n)).upper().replace(" ", "<br>", 1)}</h1>
   <span class="pill" style="background:{c};font-size:32px;padding:14px 34px">{t}</span>
   <p class="t" style="margin-top:44px;max-width:860px;color:rgba(255,255,255,.88)">«{FR_RG[n]}»</p>
   <p style="margin-top:30px;font:600 34px P;color:#F5C542">¡FELICIDADES!</p></div></div>'''))

# 21 FRASE
S.append(frase('Diciembre', 'NO ES MES PARA', 'BAJAR EL RITMO.', 'Mientras otros descansan, nosotros construimos.'))

# 22 DICIEMBRE SIN LIMITES: META
S.append(dark(f'''<div class="z"><p class="k">La meta de diciembre</p>
 <h1 style="margin:18px 0 56px">DICIEMBRE <span class="c">SIN LÍMITES.</span></h1>
 <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:40px">
  <div class="dc"><p class="k" style="font-size:22px">Meta del equipo</p><div class="num" style="font-size:170px">30,000</div><h3>pts de volumen nuevo</h3>
   <p>La misma meta que ya rompimos en noviembre. Ahora, desde el día 1.</p></div>
  <div class="dc"><p class="k" style="font-size:22px">Todos hacemos compromiso</p><div class="num" style="font-size:130px">100 %</div>
   <h3>del equipo con su compromiso</h3><p>Cada socio decide su rango, sus activaciones y sus presentaciones del mes.</p></div>
 </div></div>'''))

# 23 PREMIOS DICIEMBRE
S.append(light(f'''<p class="k">Premios de diciembre</p>
 <h2 style="margin:16px 0 46px">¿POR QUÉ VA <span class="c">USTED?</span></h2>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px">
  <div class="card"><div style="font-size:90px">🎟️</div><h3 style="font-size:44px">Incentivo de viaje</h3>
   <p>Para el <b>1.er lugar en activaciones</b> del mes, con un mínimo de <b style="font:700 44px B;color:#0A7DAD">2,000 PTS</b> de volumen nuevo.</p>
   <p style="margin-top:14px;color:#5D6470">Equipo › Ranking › Activaciones</p></div>
  <div class="card"><div style="font-size:90px">📚</div><h3 style="font-size:44px">Paquete de libros</h3>
   <p>Para los <b>3 primeros lugares de Mi Racha</b>: los días seguidos con su rutina completa.</p>
   <p style="margin-top:14px;color:#5D6470">Equipo › Ranking › 🔥 Mi Racha</p></div>
 </div>'''))

# 24 HAGA SU COMPROMISO HOY
S.append(light(f'''<p class="k">Tarea de hoy</p>
 <h2 style="margin:16px 0 46px">SU COMPROMISO, <span class="c">HOY MISMO.</span></h2>
 <div style="display:flex;flex-direction:column;gap:34px;max-width:1600px">
  <div class="step"><i>1</i><p class="t">Abra su app desde el ícono 🛡️. En <b>Inicio</b> le sale la ventana: toque <span class="btn">✍️ Hacer mi compromiso</span>.</p></div>
  <div class="step"><i>2</i><p class="t">Elija su <b>rango meta</b>, sus <b>activaciones</b> del mes y sus <b>presentaciones</b> por semana (mínimo 5).</p></div>
  <div class="step"><i>3</i><p class="t">Escriba su <b>por qué</b>. Es privado: solo usted lo ve.</p></div>
  <div class="step"><i>4</i><p class="t">Comparta su flyer <span class="btn">🤝 Me comprometo</span> en el grupo. Su palabra, a la vista.</p></div>
 </div>'''))

# 25 CIERRE
S.append(dark(f'''<div class="z" style="display:flex;flex-direction:column;justify-content:center;align-items:center;height:100%;text-align:center">
 <div class="logoT" style="margin-bottom:40px"><div class="a">ACTION <b>LEADERS</b></div><div class="tr">Training!</div></div>
 <h1 style="font-size:110px">DICIEMBRE <span class="c">SIN LÍMITES.</span></h1>
 <p class="t" style="margin-top:30px">Escriba en el chat: <b style="color:#fff">«Me comprometo»</b> y su meta de diciembre.</p>
 <p style="margin-top:40px;font:600 52px P;color:#2AC1F1">#HASTAQUEFUNCIONE</p></div>'''))

CSS = open(os.path.join(AQ, 'estilo.css'), encoding='utf-8').read()
open(os.path.join(AQ, 'deck.html'), 'w', encoding='utf-8').write(
    f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Diciembre Sin Límites · Action Leaders Training</title><style>{CSS}</style></head><body>\n'
    + '\n'.join(S) + '\n</body></html>')
print(len(S), 'diapositivas · vol', VOL, 'act', NACT, 'prem', PREM, 'ultimo dia', ULT, 'TL', len(tl))
