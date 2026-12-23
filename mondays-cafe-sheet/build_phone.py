"""Joins Code.gs and Index.html into one file to paste, and builds the phone guide page around it."""
import json, pathlib
here = pathlib.Path(__file__).parent
code = (here / 'Code.gs').read_text(encoding='utf-8').replace(' * @OnlyCurrentDoc\n', '')
page = json.dumps((here / 'Index.html').read_text(encoding='utf-8'), ensure_ascii=False)
old = "HtmlService.createHtmlOutputFromFile('Index')"
assert code.count(old) == 1
one = code.replace(old, 'HtmlService.createHtmlOutput(PAGE_)') + '\n/* The app screen, kept in this same file so there is only one thing to paste. */\nconst PAGE_ = ' + page + ';\n'
(here / 'phone-setup' / 'OneFile.gs').write_text(one, encoding='utf-8')
guide = (here / 'phone-setup' / 'guide.template.html').read_text(encoding='utf-8')
assert guide.count('__CODE__') == 1
(here / 'phone-setup' / 'Mondays-Cafe-setup.html').write_text(guide.replace('__CODE__', json.dumps(one, ensure_ascii=False).replace('<', '\\u003c')), encoding='utf-8')
