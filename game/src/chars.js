// ---------------- playable characters ----------------
const PALS={
 isolde:{cloak:'#4a0c1a',lining:'#1a1626',robe:'#8a1a2c',robeDk:'#5a0f1e',trim:'#c8ccd8',trimDk:'#767c90',trimLt:'#ffffff',rune:'#ff6a7a',crystal:'#ffd0d8',crystalDk:'#d0344e',staff:'#4a4450',staffDk:'#2a2630',gem:'#ffffff',belt:'#1a1018'},
 wren:{cloak:'#16121e',lining:'#4a3a6a',robe:'#26202e',robeDk:'#17141d',trim:'#8a7ab0',trimDk:'#4a3e68',trimLt:'#d8c8ff',rune:'#c9a0ff',crystal:'#ecdcff',crystalDk:'#8a60d0',gem:'#c9a0ff',boot:'#0e0c14'},
 brann:{cloak:'#5a2a0e',lining:'#c86a1a',robe:'#9a4e1a',robeDk:'#673212',trim:'#ffd27a',trimDk:'#a06a20',trimLt:'#fff0b0',rune:'#ffb347',crystal:'#ffe8a0',crystalDk:'#e07a1a',gem:'#ff4a2a',boot:'#2a1a10',staff:'#5a3a1a'}};
const ACC={
 isolde(d,p){const {P,L}=d,ln=p.ln||0,bob=p.bob||0,cr=p.cr||0,cw=p.cw||0,cu=p.cu||0,hdx=32+ln*1.15,hdy=23+bob+cr*1.2;
  P([[hdx-5,hdy-8],[hdx-13-cw*.5,hdy-6-cu*.3],[hdx-19-cw*.8,hdy+3-cu*.55],[hdx-15-cw*.6,hdy+5-cu*.4],[hdx-7,hdy-2]],HC.a1||'#e8304a');
  L(hdx-1,hdy-9.5,hdx+8.5,hdy-5,1.2,HC.a2||'#eef2ff')},
 wren(d,p){const {P,L}=d,ln=p.ln||0,bob=p.bob||0,cr=p.cr||0,hdx=32+ln*1.15,hdy=23+bob+cr*1.2;
  for(let i=0;i<4;i++)P([[hdx-6+i*3,hdy-9+i*.4],[hdx-11+i*3.2,hdy-19+i*1.5],[hdx-2+i*3,hdy-10+i*.4]],i%2?(HC.a2||'#2a2040'):(HC.a1||'#120e1a'));
  L(hdx-9,hdy-16,hdx-4,hdy-10,.8,HC.a3||'#a080e0')},
 brann(d,p){const {P,E,B}=d,ln=p.ln||0,bob=p.bob||0,cr=p.cr||0,hdx=32+ln*1.15,hdy=23+bob+cr*1.2;
  P([[hdx-6,hdy-9],[hdx+1,hdy-18],[hdx+8,hdy-9]],HC.a2||'#b0823a');E(hdx+1,hdy-8.5,15,3,HC.a1||'#c9a050');B(hdx-5.5,hdy-11,13,1.6,HC.a3||'#7a2a10')}};
function palDraw(id,pal){return (d,p)=>{const keep={...HC};Object.assign(HC,pal||PALS[id]);try{heroDraw(d,p);if(ACC[id])ACC[id](d,p)}finally{for(const k of Object.keys(HC))if(!(k in keep))delete HC[k];Object.assign(HC,keep)}}}
for(const id of Object.keys(PALS))SPRITES['hero_'+id]=[HERO,palDraw(id)];
// four looks per hero: same moves, different colours
const SKINS={
 vael:[{name:'ARCHMAGE'},
  {name:'FROSTWEAVE',cloak:'#2a4a7a',lining:'#e8f4ff',robe:'#6a9ad0',robeDk:'#3a6aa0',trim:'#e8eef8',trimDk:'#8a9ab8',trimLt:'#ffffff',rune:'#bff4ff',crystal:'#ffffff',crystalDk:'#7ad8ff',gem:'#7ad8ff'},
  {name:'GRAVE MOSS',cloak:'#1e3424',lining:'#c9c0a0',robe:'#3a5a3a',robeDk:'#24402a',trim:'#d8d0b0',trimDk:'#8a8468',trimLt:'#f4f0dc',rune:'#8affc8',crystal:'#c8ffd8',crystalDk:'#3ac890',gem:'#8affc8',staff:'#4a3a2a'},
  {name:'ASHEN',cloak:'#1e1c22',lining:'#d0344e',robe:'#4a4850',robeDk:'#2e2c34',trim:'#9a98a4',trimDk:'#5a5864',trimLt:'#e0e0e8',rune:'#ff5a70',crystal:'#ffc0c8',crystalDk:'#d0344e',gem:'#ff3050'}],
 isolde:[{name:'CRIMSON',...PALS.isolde},
  {name:'IVORY',...PALS.isolde,cloak:'#d8d0c0',lining:'#8a6a2a',robe:'#f0ece0',robeDk:'#c0b8a4',trim:'#e0b84a',trimDk:'#9a7a2a',trimLt:'#fff4c0',rune:'#ffd27a',crystal:'#fff4c0',crystalDk:'#e0a83a',a1:'#ffd27a',a2:'#ffe8a0',boot:'#5a4a3a'},
  {name:'NIGHTBLADE',...PALS.isolde,cloak:'#0e1a22',lining:'#1aa0a0',robe:'#1c2a34',robeDk:'#101a22',trim:'#6ad8d0',trimDk:'#2a7a78',trimLt:'#c8fff8',rune:'#4affe8',crystal:'#c8fff8',crystalDk:'#1aa0a0',a1:'#2ad8c8',a2:'#c8fff8'},
  {name:'ROSE GOLD',...PALS.isolde,cloak:'#7a2a4a',lining:'#ffd0b0',robe:'#e07a9a',robeDk:'#a04a6a',trim:'#f0c08a',trimDk:'#b0805a',trimLt:'#fff0dc',rune:'#ffc0d8',crystal:'#ffe0ec',crystalDk:'#e07a9a',a1:'#ffb0c8',a2:'#f0c08a'}],
 wren:[{name:'RAVEN',...PALS.wren},
  {name:'STORMCROW',...PALS.wren,cloak:'#1e2a3a',lining:'#ffd23a',robe:'#34465a',robeDk:'#202e3e',trim:'#ffd23a',trimDk:'#a08a20',trimLt:'#fff4a0',rune:'#ffe46a',crystal:'#fff4a0',crystalDk:'#e0b020',a1:'#1a2430',a2:'#3a5068',a3:'#ffd23a'},
  {name:'MAGPIE',...PALS.wren,cloak:'#e8ecf4',lining:'#1a1a2a',robe:'#1e2030',robeDk:'#121420',trim:'#5a8aff',trimDk:'#2a4aa0',trimLt:'#c8d8ff',rune:'#7aa8ff',crystal:'#d8e4ff',crystalDk:'#4a7aff',a1:'#f4f6fc',a2:'#1a1c2a',a3:'#5a8aff'},
  {name:'BARN OWL',...PALS.wren,cloak:'#6a4a2e',lining:'#f0e0c0',robe:'#a07a52',robeDk:'#6e5236',trim:'#f0e0c0',trimDk:'#b09a78',trimLt:'#fffaf0',rune:'#ffc870',crystal:'#fff0c8',crystalDk:'#e0a040',a1:'#5a3e24',a2:'#c8a878',a3:'#f0e0c0',boot:'#3a2a1a'}],
 brann:[{name:'EMBER',...PALS.brann},
  {name:'JADE MONK',...PALS.brann,cloak:'#1a4a32',lining:'#e0c060',robe:'#2e7a52',robeDk:'#1e5238',trim:'#e0c060',trimDk:'#a08830',trimLt:'#fff4b0',rune:'#8affb0',crystal:'#d8ffe4',crystalDk:'#3ac878',a1:'#6a8a4a',a2:'#4a6a32',a3:'#e0c060'},
  {name:'SAFFRON',...PALS.brann,cloak:'#6a1a2a',lining:'#ffc040',robe:'#e09a20',robeDk:'#a86a10',trim:'#8a1a2a',trimDk:'#5a1020',trimLt:'#ffd0a0',rune:'#ffd060',crystal:'#fff0b0',crystalDk:'#ffa020',a1:'#e0b860',a2:'#c09040',a3:'#8a1a2a'},
  {name:'IRONHIDE',...PALS.brann,cloak:'#2a3038',lining:'#7ab0e0',robe:'#56606e',robeDk:'#3a424e',trim:'#a8b8cc',trimDk:'#6a7888',trimLt:'#e8f0f8',rune:'#7ab0e0',crystal:'#d8ecff',crystalDk:'#5a90c8',gem:'#7ab0e0',a1:'#6a7480',a2:'#4a525e',a3:'#2a3038',boot:'#1a1e24'}]};
for(const id of Object.keys(SKINS))SKINS[id].forEach((pal,n)=>{if(n)SPRITES['hero_'+id+'_'+n]=[HERO,palDraw(id,pal)]});
const skinSpr=(id,n)=>n?'hero_'+id+'_'+n:charOf(id).spr;

const CHARS=[
 {id:'vael',name:'VAEL',title:'THE ARCHMAGE',spr:'hero',col:'#7ff6ff',stats:[3,3,3,3],abil:'Balanced in all things. The original archmage.',hp:0,spd:0,dmg:0,jumps:0,atk:1},
 {id:'isolde',name:'ISOLDE',title:'THE CRIMSON BLADE',spr:'hero_isolde',col:'#ff5a70',stats:[3,5,3,2],abil:'Runs fastest and strikes faster than anyone, but has one less mask.',hp:-1,spd:.22,dmg:0,jumps:0,atk:.7},
 {id:'wren',name:'WREN',title:'THE RAVEN-KIN',spr:'hero_wren',col:'#c9a0ff',stats:[2,4,5,3],abil:'Can jump a third time in mid-air. Light on her feet.',hp:0,spd:.1,dmg:0,jumps:1,atk:1},
 {id:'brann',name:'BRANN',title:'THE EMBER MONK',spr:'hero_brann',col:'#ffb347',stats:[5,2,2,5],abil:'Two extra masks and heavier strikes, but slower on his feet.',hp:2,spd:-.12,dmg:1,jumps:0,atk:1.1}];
const charOf=id=>CHARS.find(c=>c.id==id)||CHARS[0];
const STATNAMES=['POWER','SPEED','AGILITY','HEALTH'];

