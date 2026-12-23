"""Builds the trial copy: the real page and the real Code.gs, on top of the in-browser stand-in."""
import pathlib
t = pathlib.Path(__file__).parent; root = t.parent
rd = lambda p: p.read_text(encoding='utf-8')
page = rd(root / 'Index.html')
server = "<script>\n(()=>{\n" + rd(t / 'standin.js') + rd(root / 'Code.gs') + rd(t / 'seed.js') + "})();\n</script>\n"
assert server.count('</script') == 1
def sub(a, b):
    global page
    assert page.count(a) == 1, a
    page = page.replace(a, b)
sub('<title>', '<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>')
i = page.index('</title>') + 8
page = page[:i] + '\n<meta name="claude:search" content="A trial copy of a cafe order app in maroon, yellow and teal, with sample orders. Tap drinks and food to build an order, take payment and see the change, move tickets across a kitchen board and view daily sales. Data stays in this browser. Like a point-of-sale demo, register or order ticket board.">' + page[i:]
sub('</style>', ':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}.trial{background:light-dark(#dcefeb,#1d3a37);color:var(--ink);padding:8px 14px;font-size:14px;font-weight:700}@media(min-width:700px){#v-order .cart{top:0}.trial{padding:8px 22px}}\n</style>')
sub('<div id="banner" hidden></div>', '<div class="trial">Trial copy with sample orders. Nothing here goes to a Google Sheet.</div>\n<div id="banner" hidden></div>')
sub('<p id="pinMsg" role="alert"></p>', '<p id="pinMsg" role="alert"></p>\n <div>Trial PIN: <b>123456</b></div>')
sub("Every order is also saved in the Google Sheet.", "In the real app, every order is also saved in the Google Sheet.")
j = page.rindex('<script>')
page = page[:j] + server + page[j:]
(t / 'trial.html').write_text(page, encoding='utf-8')
