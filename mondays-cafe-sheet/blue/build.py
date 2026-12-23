"""Builds the blue version: one code file, the setup guide around it, and a trial copy that needs no Google."""
import json, pathlib
b = pathlib.Path(__file__).parent; root = b.parent
rd = lambda p: p.read_text(encoding='utf-8')
wr = lambda n, s: (b / n).write_text(s, encoding='utf-8')
def sub(s, x, y):
    assert s.count(x) == 1, (s.count(x), x)
    return s.replace(x, y)
page, code = rd(b / 'Index.html'), rd(root / 'Code.gs')
blue = sub(code, "setBackground('#7A1230').setFontColor('#F6E9D2')", "setBackground('#1746E0').setFontColor('#FFFFFF')")
one = sub(blue.replace(' * @OnlyCurrentDoc\n', ''), "HtmlService.createHtmlOutputFromFile('Index')", 'HtmlService.createHtmlOutput(PAGE_)')
one += '\n/* The app screen, kept in this same file so there is only one thing to paste. */\nconst PAGE_ = ' + json.dumps(page, ensure_ascii=False) + ';\n'
wr('OneFile.gs', one)

g = rd(root / 'phone-setup' / 'guide.template.html')
g = sub(g, 'in maroon and cream', 'in light blue and white')
i, j = g.index(':root{color-scheme'), g.index(':root[data-theme=light]')
g = g[:i] + ':root{color-scheme:light;--bg:#EDF4FF;--card:#fff;--ink:#0B1B3F;--mute:#51607F;--line:#DBE6F6;--h:#1746E0;--soft:#E3EDFF}\n' + g[g.index('*{box-sizing', j):]
g = sub(g, 'background:#7A1230;color:#F6E9D2;border-bottom:6px solid #F2B544', 'background:#D3E6FF;color:#0B1B3F')
g = sub(g, 'background:#F2B544;color:#2A1018', 'background:#1746E0;color:#fff').replace('button.done{background:#3F7F78', 'button.done{background:#0F7A47').replace('#3F7F78', '#1746E0')
g = g.replace('family=DM+Sans:wght@400;500;700&family=Fraunces:opsz,wght@9..144,900', 'family=Figtree:wght@400;500;700&family=Gabarito:wght@800').replace('"DM Sans"', 'Figtree').replace('Fraunces,Georgia,serif;font-weight:900', 'Gabarito,sans-serif;font-weight:800')
wr('Mondays-Cafe-Blue-setup.html', sub(g, '__CODE__', json.dumps(one, ensure_ascii=False).replace('<', '\\u003c')))

t = page
i = t.index('</title>') + 8
t = sub(t[:i], '<title>', '<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>') + '\n<meta name="claude:search" content="A trial copy of a cafe order app in sky blue and white, with drawn drinks and dishes. Tap hot or iced to add drinks, take payment and see the change, move orders from new to ready, and see sales by day of the week. Orders are samples kept in this browser. Like a point-of-sale demo, cafe register or kiosk.">' + t[i:]
t = sub(t, '</style>', '.trial{background:#0B1B3F;color:#fff;padding:7px 14px;font-size:13px;font-weight:600;text-align:center}\n</style>')
t = sub(t, '<div id="banner" hidden></div>', '<div class="trial">Trial with sample orders. Nothing goes to a Google Sheet.</div>\n<div id="banner" hidden></div>')
t = sub(t, '<p id="pinMsg" role="alert"></p>', '<p id="pinMsg" role="alert"></p>\n  <p>Trial PIN: <b>123456</b></p>')
t = sub(t, 'Every order is also saved in the Google Sheet.', 'In the real app, every order is also saved in the Google Sheet.')
server = '<script>\n(()=>{\n' + sub(rd(root / 'trial' / 'standin.js'), 'mc-trial-v1', 'mb-trial-v1') + blue + rd(root / 'trial' / 'seed.js') + '})();\n</script>\n'
assert server.count('</script') == 1
k = t.rindex('<script>')
wr('trial.html', t[:k] + server + t[k:])
