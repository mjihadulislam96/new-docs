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
page = page[:i] + '\n<meta name="claude:search" content="A trial copy of a cafe order app in maroon, yellow and teal, styled like a printed sunburst menu, with sample orders. Tap hot or iced drinks and food to build an order, take payment and see the change, move tickets through the kitchen and view sales by day. Data stays in this browser. Like a point-of-sale demo, register or order ticket board.">' + page[i:]
sub('</style>', ':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}.trial{background:light-dark(#dcefeb,#1d3a37);color:var(--ink);padding:15px 14px 7px;font-size:13px;font-weight:700;text-align:center}@media(min-width:700px){.trial{padding:7px}}\n</style>')
sub('<div id="banner" hidden></div>', '<div class="trial">Trial copy. These are sample orders, not real ones.</div>\n<div id="banner" hidden></div>')
sub('<p id="pinMsg" role="alert"></p>', '<p id="pinMsg" role="alert"></p>\n <div>Trial PIN: <b>123456</b></div>')
sub("Every order is also saved in the Google Sheet.", "In the real app, every order is also saved in the Google Sheet.")
j = page.rindex('<script>')
page = page[:j] + server + page[j:]
(t / 'trial.html').write_text(page, encoding='utf-8')
