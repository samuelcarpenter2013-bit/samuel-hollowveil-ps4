# Builds the game from src/ into single-file pages:
#   HollowVeil.html      full game, with the level editor (browser and Mac)
#   HollowVeil-PS4.html  console build, without the level editor
import os
D=os.path.dirname(os.path.abspath(__file__))
order=['slots','util','art','art_boss','audio','data','game','game2','game3','render','ui','map','worldmap','extras','regions','puzzles','movers','pause','title','anim','chars','binds','coop','files','cut','split','types','story2','modmp','party','specials','gfx','gfx2','beyond','titlebg','arcade','wilds','islands','arcadeshow','story3','finale','home','titleshow','classic','versions','notes','updater','editor','veilseer','manaorbs','mods2','elements','wayback','memories','story4','mylevels','arcade2','feel','gather','main','diag']
def classic_boot():
    # the original game (before the remaster), wrapped so it runs inside this one: its own canvas, loop and keys
    h=open(f'{D}/classic/Hollowveil-original.html').read()
    src=h[h.index('<script>')+8:h.rindex('</script>')]
    for a,b in [('g.scale(4,4)','g.scale(CLS,CLS)'),('Math.round(x*4)/4,Math.round(y*4)/4','Math.round(x*CLS)/CLS,Math.round(y*CLS)/CLS'),
                ('-Math.round(cam.x*4)/4,-Math.round(cam.y*4)/4','-Math.round(cam.x*CLS)/CLS,-Math.round(cam.y*CLS)/CLS'),
                ('let ac,musicOn','let ac=AudioContext(),musicOn'),('ac=ac||new AudioContext()','ac=ac||AudioContext()'),
                ('function tone(f,d,type,vol,when=0){if(!ac)return;','function tone(f,d,type,vol,when=0){if(!ac)ac=AudioContext();if(!ac)return;'),
                # bug fix: the Regent could be knocked off the map, which removed him and the ending never came; he now returns to his throne
                ('if(f.y>ROWS*T){foes=foes.filter(q=>q!==f);continue}','if(f.y>ROWS*T){if(f.kind==\'k\'){Object.assign(f,{x:f.home,y:2*T,vx:0,vy:0});continue}foes=foes.filter(q=>q!==f);continue}')]:
        assert src.count(a)==1,a;src=src.replace(a,b)
    return ('function CLASSIC_BOOT(document,requestAnimationFrame,AudioContext,CLS){let onkeydown,onkeyup,onpointerdown,onblur;\n'
            +src+'\n;return {kd:e=>onkeydown&&onkeydown(e),ku:e=>onkeyup&&onkeyup(e),dbg:()=>({state,line,typed,L,t}),ev:s=>eval(s)}}\n'
            +"const CLASSIC_LOGO='"+open(f'{D}/classic/old_logo.b64').read()+"';\n")
def remaster_boot():
    # the Remastered game as it first shipped (v1.3, before the expansion), wrapped like Classic: it draws on the real
    # canvas, runs its own loop (stepped from ours), shares our sound through its own volume bus, keeps its own saves
    h=open(f'{D}/remastered/Hollowveil-Remastered-1.3.html').read()
    src=h[h.index('<script>')+8:h.rindex('</script>')]
    assert src.count('SC=6,')==1;src=src.replace('SC=6,','SC=__HSC,')
    # v1.3 had two functions named groundBelow; the special attacks' one replaced the one the Crownforged's falling
    # rocks use, and the error stopped the game mid-fight. Give the special attacks' one its own name.
    i=src.index('function groundBelow(x,y){');sp_start=src.rindex('// ===== special attacks',0,i)
    seg_end=src.index('\n// =====',i)
    seg=src[sp_start:seg_end].replace('groundBelow(','spGround(')
    src=src[:sp_start]+seg+src[seg_end:]
    assert src.count('function spGround(x,y){')==1 and src.count('function groundBelow(x){')==1
    return ('function REMASTER_BOOT(document,window,addEventListener,requestAnimationFrame,localStorage,Storage,__HSC){\n'
            +src+'\n;return {dbg:()=>({state,sub,fadeA,fadeTo,menuSel,acc,last,tick}),ev:s=>eval(s)}}\n')
def page(order):
    js='\n'.join((classic_boot() if n=='classic' else '')+(remaster_boot() if n=='versions' else '')+open(f'{D}/src/{n}.js').read() for n in order)
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HollowVeil</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Silkscreen&display=swap" rel="stylesheet">
<style>html,body{{margin:0;height:100%;background:#000;overflow:hidden}}body{{display:flex;align-items:center;justify-content:center}}
canvas{{width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh;image-rendering:pixelated;image-rendering:crisp-edges;display:block}}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas><script>
{js}
</script></body></html>'''
# the console build is the whole collection too (the level editor is back, with controller controls)
ps4=list(order)
for name,o in [('HollowVeil.html',order),('HollowVeil-PS4.html',ps4)]:
    html=page(o);open(f'{D}/{name}','w').write(html);print(name,len(html))
