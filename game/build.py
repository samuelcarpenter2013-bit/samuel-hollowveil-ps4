# Builds the game from src/ into single-file pages:
#   Hollowveil-Remastered.html      full game, with the level editor (browser and Mac)
#   Hollowveil-Remastered-PS4.html  console build, without the level editor
import os
D=os.path.dirname(os.path.abspath(__file__))
order=['slots','util','art','art_boss','audio','data','game','game2','game3','render','ui','map','worldmap','extras','regions','puzzles','pause','title','anim','chars','binds','coop','files','cut','split','types','story2','modmp','party','specials','gfx','opening','beyond','titlebg','editor','main']
def page(order):
    js='\n'.join(open(f'{D}/src/{n}.js').read() for n in order)
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hollowveil Remastered</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Silkscreen&display=swap" rel="stylesheet">
<style>html,body{{margin:0;height:100%;background:#000;overflow:hidden}}body{{display:flex;align-items:center;justify-content:center}}
canvas{{width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh;image-rendering:pixelated;image-rendering:crisp-edges;display:block}}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas><script>
{js}
</script></body></html>'''
for name,o in [('Hollowveil-Remastered.html',order),('Hollowveil-Remastered-PS4.html',[n for n in order if n!='editor'])]:
    html=page(o);open(f'{D}/{name}','w').write(html);print(name,len(html))
