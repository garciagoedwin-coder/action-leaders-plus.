#!/usr/bin/env python3
"""Lista de ahorros pendientes que afectan el QBI (10 dic 2026).

Uso:  python3 tools/qbi.py NOMBRES.txt      (un nombre completo por línea, como sale en inCruises)
      python3 tools/qbi.py --borrar          (quita la lista)

Guarda en data/team.json → config.qbi {id, t, h:[huellas]}. Solo huellas del nombre
(fnv "q:" + palabras ordenadas, igual que qH en tools/push/enviar.mjs): nunca nombres,
correos ni teléfonos. El aviso de la mañana (enviar.mjs inact) arma la lista privada
de cada patrocinador y su rango responsable. No hace falta publicar la app.
"""
import json, re, sys, unicodedata, datetime

TEAM = 'data/team.json'


def fnv(s):
    h = 0x811c9dc5
    for b in ('alp|' + s).encode():
        h ^= b
        h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')[:6]


def qh(n):
    t = unicodedata.normalize('NFD', str(n or '')).encode('ascii', 'ignore').decode().lower()
    return fnv('q:' + ' '.join(sorted(re.sub(r'[^a-z ]', ' ', t).split())))


def main():
    a = sys.argv[1:]
    if not a: print(__doc__); return
    t = json.load(open(TEAM, encoding='utf-8'))
    c = t.setdefault('config', {})
    if a[0] == '--borrar':
        c.pop('qbi', None)
    else:
        L = [x.strip() for x in open(a[0], encoding='utf-8') if x.strip()]
        hoy = (datetime.datetime.utcnow() - datetime.timedelta(hours=6)).strftime('%Y-%m-%d')
        c['qbi'] = {'id': 'qbi-' + datetime.datetime.utcnow().strftime('%Y%m%d%H%M'), 't': hoy, 'h': sorted({qh(x) for x in L})}
        print('huellas', len(c['qbi']['h']))
    json.dump(t, open(TEAM, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
