import re,sys
import os
D=os.path.dirname(os.path.abspath(__file__))
order=['slots','util','art','art_boss','audio','data','game','game2','game3','render','ui','map','worldmap','extras','regions','puzzles','pause','title','anim','chars','binds','coop','files','cut','split','types','story2','modmp','editor','main']
js='\n'.join(open(f'{D}/src/{n}.js').read() for n in order)
html=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hollowveil Remastered</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Silkscreen&display=swap" rel="stylesheet">
<style>html,body{{margin:0;height:100%;background:#000;overflow:hidden}}body{{display:flex;align-items:center;justify-content:center}}
canvas{{width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh;image-rendering:pixelated;image-rendering:crisp-edges;display:block}}</style></head>
<body><canvas id="c" width="1280" height="720"></canvas><script>
{js}
</script></body></html>'''
open(f'{D}/Hollowveil-Remastered.html','w').write(html)
print(len(html))
