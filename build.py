#!/usr/bin/env python3
"""把 web-royale/ 的五個 js 併成單一 HTML（就是「Web Royale 網頁大逃殺.html」）。"""
import pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
HTML = HERE / 'index.html'
OUT = HERE.parent / 'Web Royale 網頁大逃殺.html'
ORDER = ['core.js', 'content.js', 'voice.js', 'voice-prep.js', 'voice-battle.js', 'prep.js', 'loot.js', 'battle.js', 'ui-kit.js', 'lobby.js', 'overlay.js']

src = HTML.read_text(encoding='utf-8')
blocks = []
for name in ORDER:
    body = (HERE / name).read_text(encoding='utf-8').rstrip('\n')
    blocks.append('<script>\n/* ===== %s ===== */\n%s\n</script>' % (name, body))
joined = '\n'.join(blocks)
out, n = re.subn(r'(<script src="[^"]+"></script>\s*)+', lambda m: joined + '\n', src, count=1)
if n != 1:
    sys.exit('could not find the script block in index.html')
OUT.write_text(out, encoding='utf-8')
print('wrote', OUT, len(out), 'bytes')
