#!/usr/bin/env python3
"""Pull the game's JavaScript out of the single-file browser build.
usage: extract_game.py "Hollowveil Remastered.html" assets/game.js"""
import re, sys
html = open(sys.argv[1], encoding='utf-8').read()
m = re.search(r'<script>(.*)</script>', html, re.S)
if not m:
    sys.exit('no inline <script> found')
js = m.group(1)
if 'SC=4,' not in js:
    print('warning: scale constant SC=4 not found', file=sys.stderr)
open(sys.argv[2], 'w', encoding='utf-8').write(js)
print(f'wrote {sys.argv[2]} ({len(js)} bytes)')
