"""Assemble source/ en une seule page : index.html (et version.json, lu par le jeu pour proposer la mise à jour)."""
import re, base64, time, json, pathlib
R = pathlib.Path(__file__).resolve().parent
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, str(R)); import langue  # version espagnole, voir langue.py
S = R / 'source'
rd = lambda f: (S / f).read_text(encoding='utf-8')
v = time.strftime('%Y%m%d%H%M', time.gmtime())
modules = ['moteur', 'moteur4', 'moteurd', 'moteurc', 'decor', 'grille', 'animaux', 'reperes', 'ami', 'gant', 'son', 'net', '_voix', 'quatre', 'dames', 'chicane', 'meme', 'loin', 'menu', 'verdict', 'final', 'finales', 'jeu']
s = ''.join((rd(f + '.js') if f != 'decor' else rd('decor.js').replace('/*@ENV@*/', rd('_env.js'))) + '\n' for f in modules)
s = re.sub(r"^if \(typeof module !== 'undefined'\).*$", '', s, flags=re.M)
s = s.replace("'@V@'", "'" + v + "'")
def police(nom, fichier, poids):
    b = base64.b64encode((S / 'polices' / fichier).read_bytes()).decode()
    return "@font-face{font-family:'%s';font-weight:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}" % (nom, poids, b)
fonts = police('Abril Fatface', 'abril-fatface-latin-400-normal.woff2', '400') + '\n' + police('Jost', 'jost-latin-wght-normal.woff2', '100 900')
o = rd('index.html').replace('/*@FONTS@*/', fonts).replace('/*@INTERFACE@*/', rd('interface.css')).replace('/*@SRC@*/', s)
o = langue.traduire(o, R / 'langue.json')
(R / 'index.html').write_text(o, encoding='utf-8')
(R / 'version.json').write_text(json.dumps({'v': int(v)}) + '\n')
print(len(o) // 1024, 'Ko, version', v)

# Le Mot juste, deuxième table du Guéridon
mot = R / 'mot'
mot.mkdir(exist_ok=True)
net = rd('net.js').replace('ludaro-echecs-v1-', 'ludaro-mot-v1-').replace('echecs-table','mot-table').replace("'@V@'", '3')
jeu = net + rd('_voix.js') + '\n' + '\n'.join(rd('mot/' + f + '.js') for f in ('regles','finale','plateau','partie','menu-casque','ar'))
page = rd('mot/index.html').replace('/*@FONTS@*/', fonts).replace('/*@INTERFACE@*/', rd('interface.css')).replace('/*@SRC@*/', jeu)
(mot / 'index.html').write_text(langue.traduire(page, R / 'source/mot/langue.json'), encoding='utf-8')
(mot / 'credits.html').write_text(rd('mot/credits.html'), encoding='utf-8')

# Bataille navale
nav = R / 'navale'
nav.mkdir(exist_ok=True)
reseau = rd('net.js').replace('ludaro-echecs-v1-', 'ludaro-navale-v1-').replace('echecs-table','navale-table').replace("'@V@'", '3')
jeu = '\n'.join([reseau, rd('_voix.js'), rd('mot/menu-casque.js'), rd('navale/amiral.js'), rd('navale/mer.js'), rd('navale/finale.js'), rd('navale/jeu.js'), rd('navale/longue-vue.js'), rd('navale/ar.js')])
page = rd('navale/index.html').replace('/*@FONTS@*/', fonts).replace('/*@INTERFACE@*/', rd('interface.css')).replace('/*@SRC@*/', jeu)
(nav / 'index.html').write_text(langue.traduire(page, R / 'source/navale/langue.json'), encoding='utf-8')
(nav / 'credits.html').write_text(rd('navale/credits.html'), encoding='utf-8')
