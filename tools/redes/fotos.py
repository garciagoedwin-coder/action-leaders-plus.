#!/usr/bin/env python3
"""Baja de la app las fotos REALES de los que van a salir en redes y las guarda en tools/redes/_fotos/.

Uso (desde la raíz del repo):  python3 tools/redes/fotos.py noche|manana
  1) corre redes.py <modo> --nombres (nombres que van a salir y no tienen foto local)
  2) dispara diagperf code=fotos con PALABRAS sueltas (nombres y apellidos; diagperf NO encuentra nombres completos)
  3) descifra, BORRA el run, empareja cada foto con el nombre (todas las palabras de la foto dentro del nombre,
     mín. 2, una sola coincidencia; también por config.alias) y guarda <nombre-normalizado>.jpg (≈640 px)
Imprime una línea por nombre: «✅ Nombre» o «❌ Nombre (sin foto en la app)». Nada de correos, teléfonos ni uids.
Usa curl SIN token (gh no funciona en las sesiones programadas).
"""
import sys, os, json, subprocess, time, base64, io, tempfile, zipfile, glob

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
os.chdir(RAIZ)
sys.path.insert(0, 'tools/redes')
import redes  # noqa: E402

API = 'https://api.github.com/repos/garciagoedwin-coder/action-leaders-plus./actions'
PART = redes.NM_PART


def curl(*a, out=None):
    cmd = ['curl', '-sL', '--max-time', '120'] + list(a)
    if out:
        cmd += ['-o', out]
    return subprocess.run(cmd, capture_output=True, text=True).stdout


def palabras(nombres):
    w = []
    for n in nombres:
        for x in redes.norm(n).split():
            if len(x) >= 3 and x not in PART and x not in w:
                w.append(x)
    return w


def bajar(q):
    tmp = tempfile.mkdtemp()
    subprocess.run(['sh', 'tools/training/llaves.sh', tmp], capture_output=True)
    pk = open(os.path.join(tmp, 'pk.txt')).read().strip()
    antes = json.loads(curl(f'{API}/workflows/diagperf.yml/runs?per_page=1') or '{}').get('workflow_runs') or [{}]
    id0 = antes[0].get('id')
    body = os.path.join(tmp, 'b.json')
    json.dump({'ref': 'main', 'inputs': {'code': 'fotos', 'q': ','.join(q), 'pk': pk}}, open(body, 'w'))
    curl('-X', 'POST', '-H', 'Content-Type: application/json', f'{API}/workflows/diagperf.yml/dispatches', '--data-binary', '@' + body)
    run = None
    for _ in range(40):
        time.sleep(10)
        r = (json.loads(curl(f'{API}/workflows/diagperf.yml/runs?per_page=1') or '{}').get('workflow_runs') or [{}])[0]
        if r.get('id') and r['id'] != id0 and r.get('status') == 'completed':
            run = r['id']
            break
    if not run:
        raise SystemExit('❌ diagperf no terminó (o no se pudo disparar)')
    z = os.path.join(tmp, 'l.zip')
    curl(f'{API}/runs/{run}/logs', out=z)
    log = os.path.join(tmp, 'log.txt')
    with zipfile.ZipFile(z) as f, open(log, 'w') as o:
        for n in f.namelist():
            o.write(f.read(n).decode('utf-8', 'ignore'))
    out = os.path.join(tmp, 'f.json')
    subprocess.run(['python3', 'tools/training/descifrar.py', log, os.path.join(tmp, 'priv.pem'), out], capture_output=True)
    curl('-X', 'DELETE', f'{API}/runs/{run}')       # privacidad: borrar el run siempre
    try:
        return json.load(open(out))
    except Exception:
        return {}


def main():
    modo = sys.argv[1] if len(sys.argv) > 1 else 'noche'
    r = subprocess.run(['python3', 'tools/redes/redes.py', modo, '--nombres'] + sys.argv[2:], capture_output=True, text=True)
    try:
        nombres = json.loads(r.stdout.strip().splitlines()[-1])
    except Exception:
        raise SystemExit('❌ redes.py --nombres falló: ' + (r.stderr or r.stdout)[-300:])
    if not nombres:
        print('Todos tienen foto (o no hay nadie nuevo).')
        return
    alias = (json.load(open('data/team.json', encoding='utf-8')).get('config') or {}).get('alias') or {}
    fotos = bajar(palabras(nombres + [v for k, v in alias.items() for n in nombres if redes.same(k, n)]
                           + [k for k, v in alias.items() for n in nombres if redes.same(v, n)]))
    from PIL import Image
    os.makedirs(redes.FOTOS, exist_ok=True)
    for n in nombres:
        cand = [n] + [v for k, v in alias.items() if redes.same(k, n)] + [k for k, v in alias.items() if redes.same(v, n)]
        hit = []
        for k in fotos:
            if ',' not in str(fotos[k]):
                continue
            wk = set(redes.norm(k).split()) - PART
            if len(wk) >= 2 and any(wk <= set(redes.norm(c).split()) for c in cand):
                hit.append(k)
        if len(hit) == 1:
            b = base64.b64decode(fotos[hit[0]].split(',', 1)[1])
            im = Image.open(io.BytesIO(b)).convert('RGB')
            im.thumbnail((640, 640))
            dst = os.path.join(redes.FOTOS, redes.slug(n) + '.jpg')
            im.save(dst, quality=92)
            if redes.es_avatar(dst):
                os.remove(dst)
                print('❌', n, '(solo tiene la letra de Google, sin foto real)')
            else:
                print('✅', n)
        else:
            print('❌', n, '(sin foto en la app)' if not hit else f'({len(hit)} posibles, no se eligió)')


if __name__ == '__main__':
    main()
