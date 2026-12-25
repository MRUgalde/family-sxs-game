#!/usr/bin/env python3
"""Copy the web game into the iPhone app (ios/Aurrera/Web) so it runs offline.

Run from the repo root after tools/bump.sh:  python3 tools/ios-sync.py [path/to/three]
- three.js and the two add-ons it uses are bundled (from a local three@0.160.0 package, or the CDN copy already in Web/vendor)
- the Barlow fonts are bundled (fetched once and kept)
- Firebase still loads from Google when there's signal; with no signal the game plays from the phone, as on the web.
"""
import os, re, shutil, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'ios', 'Aurrera', 'Web')
VEN = os.path.join(WEB, 'vendor')
THREE = sys.argv[1] if len(sys.argv) > 1 else None

# fresh copy of the game files (vendor is kept)
for name in os.listdir(WEB) if os.path.isdir(WEB) else []:
    if name != 'vendor':
        p = os.path.join(WEB, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(os.path.join(WEB, 'js'), exist_ok=True)
for f in ['index.html', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'icon-hex-180.png']:
    shutil.copy2(os.path.join(ROOT, f), os.path.join(WEB, f))
for f in os.listdir(os.path.join(ROOT, 'js')):
    if f.endswith('.js'):
        shutil.copy2(os.path.join(ROOT, 'js', f), os.path.join(WEB, 'js', f))
for d in ['models', 'img', 'audio']:   # audio: the music (Dec 25)
    if os.path.isdir(os.path.join(ROOT, d)):
        shutil.copytree(os.path.join(ROOT, d), os.path.join(WEB, d))

# three.js, bundled
need = {'three.module.js': 'build/three.module.js',
        'addons/geometries/RoundedBoxGeometry.js': 'examples/jsm/geometries/RoundedBoxGeometry.js',
        'addons/objects/Reflector.js': 'examples/jsm/objects/Reflector.js',
        'addons/loaders/GLTFLoader.js': 'examples/jsm/loaders/GLTFLoader.js',
        'addons/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js'}
for dst, src in need.items():
    out = os.path.join(VEN, 'three', dst)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if THREE:
        shutil.copy2(os.path.join(THREE, src), out)
    elif not os.path.exists(out):
        urllib.request.urlretrieve('https://cdn.jsdelivr.net/npm/three@0.160.0/' + src, out)

# Barlow fonts, bundled (latin only)
fcss = os.path.join(VEN, 'fonts.css')
if not os.path.exists(fcss):
    url = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'})
    css = urllib.request.urlopen(req).read().decode()
    blocks = re.findall(r'/\* latin \*/\s*(@font-face \{.*?\})', css, re.S)
    os.makedirs(os.path.join(VEN, 'fonts'), exist_ok=True)
    out = []
    for i, b in enumerate(blocks):
        u = re.search(r'url\((https://[^)]+\.woff2)\)', b).group(1)
        fam = re.search(r"font-family: '([^']+)'", b).group(1).replace(' ', '')
        wt = re.search(r'font-weight: (\d+)', b).group(1)
        fn = f'fonts/{fam}-{wt}.woff2'
        urllib.request.urlretrieve(u, os.path.join(VEN, fn))
        out.append(b.replace(u, fn))
    open(fcss, 'w').write('\n'.join(out) + '\n')

# point the page at the bundled copies
p = os.path.join(WEB, 'index.html'); h = open(p).read()
h = re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\n?', '', h)
h = re.sub(r'<link href="https://fonts.googleapis.com/[^"]*" rel="stylesheet">', '<link href="vendor/fonts.css" rel="stylesheet">', h)
h = h.replace('"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"', '"three":"./vendor/three/three.module.js"')
h = h.replace('"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"', '"three/addons/":"./vendor/three/addons/"')
h = h.replace('<link rel="manifest" href="manifest.webmanifest">', '')
assert 'cdn.jsdelivr' not in h and 'fonts.googleapis' not in h, 'index.html still points at the web'
open(p, 'w').write(h)
print('ios web copy ready:', WEB)
