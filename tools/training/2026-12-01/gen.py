#!/usr/bin/env python3
# Diciembre Sin Límites · Action Leaders Training 1 dic 2026 (parte de Edwin). Genera deck.html.
import json, os, re, unicodedata, html
AQ = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(AQ, '..', '..', '..'))
T = json.load(open(os.path.join(R, 'data/team.json'), encoding='utf-8'))
M = json.load(open(os.path.join(AQ, 'fotos/map.json'), encoding='utf-8'))
M.update({'Edwin Garcia Go': 'f-edwin.jpg', 'Mayckol Turcios': 'f-mayckol.jpg', 'Yeny Castellanos': 'f-yeny.jpg',
          'Yeny mildred Castellanos castellanos': 'f-yeny.jpg', 'Jessica yonari Cardona rauda': 'f-jessica.jpg',
          'Jessica Yonari Cardona Rauda': 'f-jessica.jpg', 'Genny Aguilar': 'f-genny-aguilar.jpg', 'Nuvia Martinez': 'f-x-nuvia-martínez.jpg', 'Glenda Xiomara Alvarez Ramirez': 'f-x-glenda-alvarez.jpg', 'Lorena Velasquez': 'f-x-lorena-velasquez.jpg', 'Cecilia Hernández': 'f-x-martha-cecilia-hernandez-gonzalez.jpg', 'Maynor Agustín Larios Lobo': 'f-maynor-larios.jpg', 'Jose Luis Rodriguez': 'f-jose-luis.jpg'})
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
TN = json.load(open(os.path.join(AQ, 'fotos/tj-nov.json'), encoding='utf-8'))  # ranking cerrado de noviembre
rk = sorted([x for x in TN['ranking'] if x.get('volumen', 0) > 0], key=lambda x: (-x['volumen'], -x['activaciones']))
acts = [a for a in TN['activaciones'] if a['fecha'][:7] == '2026-11' and not (a.get('ps') or a.get('sc'))]
acts.sort(key=lambda a: a['fecha'])
tl = [x for x in rk if x['volumen'] >= 500 and norm(x['nombre']) != norm('Edwin García Go')]
VOL = sum(x['volumen'] for x in rk); NACT = len(acts); PREM = sum(1 for a in acts if a['paquete'] == 'Premium')
ULT = sum(1 for a in acts if a['fecha'] >= '2026-11-30T06:00')  # 30 nov 6 a.m. HN en adelante
COMP = [('Francisco Caballero', 200, 2000), ('Jessica Yonari Cardona Rauda', 200, 2000), ('Juan Carlos Granados Claros', 700, 1700),
        ('Zamir Fuentes', 500, 1200), ('Kemyie Nunez', 500, 1000), ('Nancy Diaz', 500, 1000), ('Edwin Garcia Go', 400, 700),
        ('Christhopher Aguirre', 500, 500), ('Nathaly Casanova', 200, 500), ('Yeny Castellanos', 200, 200), ('Rosa Cantillano', 200, 200)]
NUEVOS = [('Josue Antony Navarro Rubio', 'md'), ('Maynor Larios', 'md'), ('Francisco Caballero', 'md'), ('Genny Aguilar', 'md'),
          ('Juan Carlos Granados Claros', 'smd'), ('Nancy Diaz', 'smd'), ('Flor Reyes', 'smd')]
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
R3 = [('Josue Delgado', '30 de 30 días'), ('Betty Amador', '30 de 30 días'), ('Karla Patricia Calderon Fajardo', '29 de 30 días'), ('Edwin Garcia Go', '29 de 30 días'), ('Santos Cecilio Garcia Morales', '21 días seguidos')]
S.append(dark(f'''<div class="z" style="text-align:center"><p class="k">🔥 Mi Racha · top 5 de noviembre</p>
 <h1 style="margin:16px 0 60px">CONSTANCIA <span class="c">QUE INSPIRA.</span></h1>
 <div style="display:flex;justify-content:center;gap:56px">{''.join(f'<div style="position:relative">{av(n, 220, "#F5C542" if i < 3 else "#F97316")}<div style="position:absolute;top:-6px;left:-6px;width:62px;height:62px;border-radius:50%;background:{"#F5C542" if i < 3 else "#F97316"};color:#1a1205;font:700 34px/62px B;text-align:center">{i + 1}</div><h3 class="gn" style="font-size:30px">{e(nm(n)).upper()}</h3><p class="gs" style="color:#FDBA74">🔥 {d}</p></div>' for i, (n, d) in enumerate(R3))}</div>
 <p class="t" style="margin-top:50px">Los 3 primeros lugares se llevan su paquete de libros. 📚</p></div>'''))

# 8 COMPROMISOS CUMPLIDOS (general, sin lista)
S.append(frase('Compromiso del mes', 'A TODOS LOS QUE DIERON SU PALABRA', 'Y LA CUMPLIERON: ¡FELICIDADES!', 'Su palabra es su marca. #HASTAQUEFUNCIONE'))

# 9-10 SOCIOS NUEVOS
def grid(L, per):
    return ''.join(f'<div class="sn">{av(a["socio"], 96, "#F5C542" if a["paquete"] == "Premium" else "#2AC1F1")}<b>{e(nm(a["socio"]))}</b>'
                   f'<span>{"★ Premium" if a["paquete"] == "Premium" else a["paquete"]}</span></div>' for a in L)
h = (NACT + 1) // 2
for i, L in enumerate([acts[:h], acts[h:]]):
    S.append(dark(f'''<div class="z"><p class="k">Bienvenidos a la familia · {i + 1} de 2</p>
 <h2 style="margin:10px 0 34px;color:#fff">{NACT} SOCIOS NUEVOS <span class="c">EN NOVIEMBRE.</span></h2>
 <div class="g9">{grid(L, h)}</div></div>''', ph=False))

# 10b DESCARGUE LA APP + PLAN DE ARRANQUE
IB = '../../../media/insignias/'
PHONE = f'''<div style="width:400px;height:820px;border-radius:58px;background:#0b0f17;padding:14px;box-shadow:0 0 0 3px #2a3445,0 40px 90px rgba(0,0,0,.6);transform:rotate(-4deg)">
 <div style="width:100%;height:100%;border-radius:46px;background:#F3F6F9;overflow:hidden;position:relative;font-family:F">
  <div style="height:34px;display:flex;justify-content:center;align-items:center"><div style="width:110px;height:26px;border-radius:14px;background:#0b0f17"></div></div>
  <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 20px 10px"><img src="../../../media/logos/action-leaders-oscuro.png" style="height:20px" alt=""><div style="width:34px;height:34px;border-radius:50%;background:#0A7DAD"></div></div>
  <div style="padding:0 16px">
   <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#2AC1F1,#0A7DAD)"></div><div><b style="font:700 22px P;color:#2B2A2D">¡Hola, socio!</b><div style="font:600 13px F;color:#0A7DAD">● Socio Premium</div></div></div>
   <div style="background:#fff;border-radius:18px;padding:12px 14px;box-shadow:0 0 0 1px #DAE1E8;display:flex;gap:10px;align-items:center;margin-bottom:10px">
    <img src="{IB}v3-despegue.webp" style="width:52px" alt=""><div style="flex:1"><div style="font:800 11px F;letter-spacing:.12em;color:#D97706">PLAN DE ARRANQUE · SEMANA 1 DE 4</div><b style="font:700 16px P;color:#2B2A2D">Gánese su insignia Despegue</b>
    <div style="height:7px;border-radius:4px;background:#EEF2F6;margin-top:6px"><i style="display:block;width:35%;height:100%;border-radius:4px;background:#F59E0B"></i></div></div></div>
   <div style="background:#fff;border-radius:18px;padding:12px 14px;box-shadow:0 0 0 1px #DAE1E8;margin-bottom:10px">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font:700 16px P;color:#2B2A2D">🔥 Su rutina de hoy</b><span style="font:700 13px F;color:#F97316">3 de 6</span></div>
    <div style="display:flex;gap:4px;margin:8px 0">{"".join(f'<i style="flex:1;height:6px;border-radius:3px;background:{"#16A34A" if j < 3 else "#E5EAF0"}"></i>' for j in range(6))}</div>
    {"".join(f'<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #EEF2F6;font:600 14px F;color:#2B2A2D"><span style="width:22px;height:22px;border-radius:50%;background:{"#16A34A" if ok else "#E0F2FE"};color:{"#fff" if ok else "#0A7DAD"};font:700 12px/22px F;text-align:center">{"✓" if ok else n}</span>{t}</div>' for n, t, ok in [(1, "Declaración de éxito", 1), (2, "Historia del día", 1), (3, "Auto desarrollo", 1), (4, "Nuevos contactos", 0), (5, "Presentar mi negocio", 0)])}
   </div>
   <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">{"".join(f'<div style="background:#fff;border-radius:14px;box-shadow:0 0 0 1px #DAE1E8;padding:10px 4px;text-align:center;font:600 11px F;color:#2B2A2D"><div style="font-size:22px">{ic}</div>{t}</div>' for ic, t in [("✈️", "Pres. virtual"), ("🎤", "Presentar"), ("✍️", "Inscribir"), ("🎉", "Bienvenida")])}</div>
  </div>
  <div style="position:absolute;left:12px;right:12px;bottom:12px;height:58px;border-radius:20px;background:#fff;box-shadow:0 0 0 1px #DAE1E8;display:flex;justify-content:space-around;align-items:center;font:600 10px F;color:#5D6470">{"".join(f'<div style="text-align:center;color:{"#0A7DAD" if t == "Inicio" else "#5D6470"}"><div style="font-size:18px">{ic}</div>{t}</div>' for ic, t in [("🏠", "Inicio"), ("🏆", "Equipo"), ("👥", "CRM"), ("📅", "Agenda"), ("🎓", "Academia")])}</div>
 </div></div>'''
BEN = [("🚀", "Plan de Arranque", "4 semanas guiadas, insignias y graduación Espartano"), ("🔥", "Rutina diaria", "Su día organizado: 6 acciones y su racha"),
       ("👥", "CRM de prospectos", "Mensajes listos y a quién escribirle hoy"), ("✈️", "Presentación virtual", "La envía por WhatsApp y le avisa cuando la ven"),
       ("🎓", "Academia", "Networker Pro y audios para crecer cada día"), ("📅", "Agenda del equipo", "Presentaciones, Training y eventos, con su Zoom")]
S.append(dark(f'''<div class="z" style="display:flex;align-items:center;gap:80px;height:100%;padding-left:20px">
 <div style="flex:none;margin-top:-30px">{PHONE}</div>
 <div style="flex:1"><p class="k">Socios nuevos · su primer paso</p>
  <h1 style="margin:10px 0 26px;font-size:84px">DESCARGUE <span class="c">SU APP.</span></h1>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px 26px">{"".join(f'<div style="display:flex;gap:14px;align-items:flex-start"><div style="flex:none;width:58px;height:58px;border-radius:16px;background:rgba(42,193,241,.14);font-size:30px;line-height:58px;text-align:center">{ic}</div><div><b style="font:700 26px P;color:#fff">{t}</b><p style="font:500 20px/1.35 F;color:rgba(255,255,255,.75);margin-top:2px">{d}</p></div></div>' for ic, t, d in BEN)}</div>
  <div style="margin-top:30px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;font:700 22px F;color:#fff">
   <span style="background:rgba(255,255,255,.08);border-radius:40px;padding:12px 22px">1 · Enlace de su patrocinador</span><span style="color:#2AC1F1">›</span>
   <span style="background:rgba(255,255,255,.08);border-radius:40px;padding:12px 22px">2 · Regístrese</span><span style="color:#2AC1F1">›</span>
   <span style="background:#F59E0B;color:#1a1205;border-radius:40px;padding:12px 22px">3 · Toque 🚀 Plan de Arranque</span></div>
 </div></div>''', ph=False))

# 10c ESTADISTICAS: CONSTANCIA EN LA APP = RESULTADOS
CONS = ['Karla Patricia Calderon Fajardo', 'Kemyie Nunez', 'Santos Cecilio Garcia Morales', 'Josue Delgado', 'Jose Raul Hernandez', 'Edwin Garcia Go']
S.append(dark(f'''<div class="z"><p class="k">Datos reales de la app · noviembre 2026</p>
 <h1 style="margin:10px 0 34px;font-size:88px">LA CONSTANCIA <span class="c">SÍ PAGA.</span></h1>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:34px">
  <div class="dc" style="box-shadow:0 0 0 2px #16A34A inset"><p class="k" style="font-size:22px;color:#4ADE80">✅ Usaron la app con constancia</p><p style="font:600 22px F;color:rgba(255,255,255,.7);margin:4px 0 14px">20 días o más con su rutina completa · 10 socios</p>
   <div style="display:flex;gap:40px"><div><div class="num" style="color:#4ADE80">60 %</div><h3>cerró al menos un socio</h3></div><div><div class="num" style="color:#4ADE80">660</div><h3>pts promedio cada uno</h3></div></div></div>
  <div class="dc"><p class="k" style="font-size:22px;color:#F87171">✖ Sin rutina en la app</p><p style="font:600 22px F;color:rgba(255,255,255,.7);margin:4px 0 14px">0 días con su rutina completa · 136 socios</p>
   <div style="display:flex;gap:40px"><div><div class="num" style="color:#F87171">10 %</div><h3>cerró al menos un socio</h3></div><div><div class="num" style="color:#F87171">57</div><h3>pts promedio cada uno</h3></div></div></div>
 </div>
 <div class="dc" style="margin-top:28px;display:flex;align-items:center;gap:40px"><div class="num" style="color:#F5C542;font-size:110px">11×</div>
  <p style="font:600 34px/1.3 P;color:#fff;flex:1">más volumen promedio cuando usa la app todos los días.<br><span style="color:#2AC1F1">La rutina de hoy es el resultado de mañana.</span></p>
  <div style="display:flex">{''.join(f'<div style="margin-left:-18px">{av(n, 92, "#16A34A")}</div>' for n in CONS)}</div></div></div>''', ph=False))

# 11 MEMBRESIA GRATUITA
S.append(gold(f'''<div class="z"><p class="k" style="color:#F5C542">500 pts nuevos personales en noviembre</p>
 <h2 style="margin:10px 0 14px;color:#fff">🎁 NUEVAS MEMBRESÍAS <span style="color:#F5C542">GRATUITAS.</span></h2>
 <p style="font:600 30px F;color:rgba(255,255,255,.85);margin-bottom:44px">Hicieron 500 pts o más de volumen nuevo personal. ¡Felicidades!</p>
 <div class="g9 g10">{''.join(f'<div class="sn">{av(x["nombre"], 112, "#F5C542")}<b>{e(nm(x["nombre"]))}</b><span>{x["volumen"]:,} pts</span></div>' for x in tl)}</div></div>'''))

# 14-20 UNA POR RANGO NUEVO, con portada por rango
def portada(k):
    t, c, pin = RG[k]; tt = 'MARKETING DIRECTOR' if k == 'md' else 'SENIOR MARKETING DIRECTOR'
    L = [n for n, kk in NUEVOS if kk == k]
    S.append(gold(f'''<div class="z" style="text-align:center"><p class="k" style="color:#F5C542">Nuevo rango · noviembre 2026</p>
 <h1 style="margin:16px 0 40px;color:#fff;font-size:{120 if k == 'md' else 100}px">NUEVOS<br><span style="color:#F5C542">{tt}</span></h1>
 <img src="{pin}" style="width:260px;filter:none" alt=""><p class="t" style="margin-top:30px;color:rgba(255,255,255,.88)">¿Quiénes serán? 🥁</p></div>'''))
ult = None
for n, k in NUEVOS:
    if k != ult: portada(k); ult = k
    t, c, pin = RG[k]
    S.append(gold(f'''<div class="z" style="display:flex;height:100%;align-items:center;gap:110px;padding-left:30px">
  <div style="position:relative">{av(n, 560, '#F5C542', 'gav')}<img src="{pin}" class="pin" alt=""></div>
  <div><p class="k" style="color:#F5C542">Nuevo rango · noviembre 2026</p>
   <h1 style="margin:22px 0 28px;font-size:112px;color:#fff">{e(nm(n)).upper().replace(" ", "<br>", 1)}</h1>
   <span class="pill" style="background:{c};font-size:32px;padding:14px 34px">{t}</span>
   <p class="t" style="margin-top:44px;max-width:860px;color:rgba(255,255,255,.88)">«{FR_RG[n]}»</p>
   <p style="margin-top:30px;font:600 34px P;color:#F5C542">¡FELICIDADES!</p></div></div>'''))

# 11c COMO LOGRAR MARKETING DIRECTOR ESTE MES
S.append(gold(f'''<div class="z"><p class="k" style="color:#F5C542">Su meta de diciembre</p>
 <h1 style="margin:10px 0 34px;color:#fff;font-size:92px">¿CÓMO LLEGAR A <span style="color:#F5C542">MARKETING DIRECTOR?</span></h1>
 <div style="display:flex;align-items:center;gap:36px">
  <div style="flex:1.25">
   <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:14px">{"".join(f'<div style="height:200px;border-radius:22px;background:linear-gradient(180deg,#F5C542,#B07D00);display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 30px rgba(0,0,0,.35)"><div style="font:700 60px B;color:#1a1205">{i+1}</div><div style="font:800 15px F;letter-spacing:.12em;color:#1a1205">PREMIUM</div><div style="font:700 20px B;color:#1a1205;margin-top:4px">500 pts</div></div>' for i in range(6))}</div>
   <div style="display:flex;align-items:center;gap:20px;margin-top:22px"><div style="flex:1;height:14px;border-radius:8px;background:linear-gradient(90deg,#F5C542,#16A34A)"></div><div style="font:700 64px B;color:#fff;white-space:nowrap">3,000 PTS</div></div>
   <p style="font:600 26px F;color:rgba(255,255,255,.85);margin-top:8px">6 socios Premium nuevos en el mes = 3,000 pts de volumen</p></div>
  <div style="font:700 80px B;color:#F5C542">›</div>
  <div style="flex:1;display:flex;flex-direction:column;gap:18px">
   <div class="dc" style="text-align:center;box-shadow:0 0 0 2px #F5C542 inset"><p class="k" style="font-size:20px;color:#F5C542">Bono de rango</p><div class="num" style="font-size:120px;color:#F5C542">$1,250</div></div>
   <div class="dc" style="text-align:center"><div style="font-size:54px">🎁</div><h3 style="font-size:36px">+ Membresía gratuita</h3></div>
   <div style="text-align:center"><span class="pill" style="background:#15803D;font-size:26px;padding:12px 30px">Marketing Director</span></div>
  </div></div>
 <p style="margin-top:24px;font:600 22px F;color:rgba(255,255,255,.6)">Según el plan de compensación de inCruises. Los resultados dependen del trabajo de cada socio.</p></div>'''))

# 11b SISTEMA DE LIDERAZGO DICIEMBRE (lista)
LZ = [l['nombre'] for l in T['liderazgo']]
S.append(dark(f'''<div class="z"><p class="k">Calificaron con sus puntos de noviembre · y directores por rango</p>
 <h2 style="margin:10px 0 30px;color:#fff">SISTEMA DE LIDERAZGO <span class="c">DE DICIEMBRE.</span></h2>
 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px 28px">{''.join(f'<div style="display:flex;align-items:center;gap:12px">{av(n, 50, "#2AC1F1")}<b style="font:600 22px F;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{e(nm(n))}</b></div>' for n in LZ)}</div>
 <p style="margin-top:22px;font:600 24px F;color:#2AC1F1">{len(LZ)} líderes · ¡Bienvenidos al grupo de diciembre!</p></div>''', ph=False))

# 24b TODOS LOS RANGOS ACTUALES
RGN = {'Maynor Agustín Larios Lobo': 'Marketing Director', 'Josué Antony Navarro Rubio': 'Marketing Director', 'Francisco Caballero': 'Marketing Director',
       'Genny Aguilar': 'Marketing Director', 'Juan Carlos Granados Claros': 'Senior Marketing Director', 'Flor Reyes': 'Senior Marketing Director',
       'Nancy Diaz': 'Senior Marketing Director', 'Olga Melendez': '', 'Karen Lizeth Paz Escober': 'Marketing Director'}
ORD = ['National Director', 'Regional Director', 'Senior Marketing Director', 'Marketing Director']
COL = {'National Director': '#DC2626', 'Regional Director': '#EA580C', 'Senior Marketing Director': '#1D4ED8', 'Marketing Director': '#15803D'}
TXT = {'Senior Marketing Director': 'SM Director'}
RA = [(l['nombre'], RGN.get(l['nombre'], l.get('rango', ''))) for l in T['liderazgo']]
RA = sorted([x for x in RA if x[1] in ORD], key=lambda x: (ORD.index(x[1]), x[0]))
S.append(gold(f'''<div class="z"><p class="k" style="color:#F5C542">Rangos de Action Leaders · diciembre 2026</p>
 <h2 style="margin:10px 0 40px;color:#fff">TODOS NUESTROS <span style="color:#F5C542">RANGOS.</span></h2>
 <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:22px 16px">{''.join(f'<div class="rc" style="text-align:center">{av(n, 118, COL[r])}<b style="display:block;font:600 22px F;color:#fff;margin-top:8px">{e(nm(n))}</b><span class="pill" style="background:{COL[r]};font-size:15px;padding:6px 12px">{TXT.get(r, r)}</span></div>' for n, r in RA)}</div>
 <p style="margin-top:26px;font:600 26px F;color:#F5C542">{len(RA)} rangos · ¡Felicidades a todos!</p></div>'''))

# 12 FRASE
S.append(frase('Lo que viene', 'EL RANGO SE GANA', 'UN DÍA A LA VEZ.', 'La rutina de hoy es el rango de mañana.'))

# 21 FRASE
S.append(frase('Diciembre', 'NO ES MES PARA', 'BAJAR EL RITMO.', 'Mientras otros descansan, nosotros construimos.'))

# 22 DICIEMBRE SIN LIMITES: META
S.append(dark(f'''<div class="z"><p class="k">La meta de diciembre</p>
 <h1 style="margin:18px 0 56px">DICIEMBRE <span class="c">SIN LÍMITES.</span></h1>
 <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:40px">
  <div class="dc"><p class="k" style="font-size:22px">Meta del equipo</p><div class="num" style="font-size:170px">40,000</div><h3>pts de volumen nuevo</h3>
   <p>En noviembre rompimos los 30,000. Ahora vamos por más, desde el día 1.</p></div>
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

CSS = open(os.path.join(AQ, 'estilo.css'), encoding='utf-8').read() + '.pa3 .dc{padding:20px 28px}.pa3 .num{font-size:50px!important;line-height:1}.pa3 h3{font-size:30px;margin:4px 0}.pa3 p{font-size:22px;line-height:1.35}'
open(os.path.join(AQ, 'deck.html'), 'w', encoding='utf-8').write(
    f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Diciembre Sin Límites · Action Leaders Training</title><style>{CSS}</style></head><body>\n'
    + '\n'.join(S) + '\n</body></html>')
print(len(S), 'diapositivas · vol', VOL, 'act', NACT, 'prem', PREM, 'ultimo dia', ULT, 'TL', len(tl))
