import os, re
t = open('template-president-sim.html').read()
start = t.index('<main id="main">'); end = t.index('</main>') + len('</main>')
head = t[:start]; tail = t[end:]
def rep(s, a, b):
    assert a in s, a
    return s.replace(a, b)
head = rep(head, '<title>President Sim privacy policy | Modern Life Studio</title>', '<title>Spread the Gospel privacy policy | Modern Life Studio</title>')
head = head.replace('https://modernlife.studio/president-sim-privacy-policy/', 'https://modernlife.studio/spread-the-gospel-privacy-policy/')
desc_old = 'Privacy policy for the President Sim game: no account, no advertising, no analytics or tracking; everything stays on your device.'
desc_new = 'Privacy policy for the Spread the Gospel game for iPhone: no account, no advertising, no analytics or tracking; progress stays on your device.'
assert head.count(desc_old) == 3, head.count(desc_old)
head = head.replace(desc_old, desc_new)
head = rep(head, '<meta property="og:title" content="President Sim privacy policy | Modern Life Studio">', '<meta property="og:title" content="Spread the Gospel privacy policy | Modern Life Studio">')
head = rep(head, '<meta name="twitter:title" content="President Sim privacy policy | Modern Life Studio">', '<meta name="twitter:title" content="Spread the Gospel privacy policy | Modern Life Studio">')
main = open('main.html').read().strip()
out = head + main + '\n' + tail
body = re.sub(r'<script.*?<\/script>', '', out, flags=re.S)
assert not re.search(r'\bAI\b', body), 'AI word'
assert 'president' not in out.lower(), [m.start() for m in re.finditer('president', out.lower())]
os.makedirs('spread-the-gospel-privacy-policy', exist_ok=True)
open('spread-the-gospel-privacy-policy/index.html', 'w').write(out)
print('ok', len(out))
