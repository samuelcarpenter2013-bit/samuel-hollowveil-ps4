// ===== patch notes: press OPTIONS on the version selector and a scroll unrolls with the build number and what changed =====
const PATCHNOTES=[
 {v:'2.10',date:'DEC 2026',fixes:['Home Island text was tiny and hard to read; names, signs and the range score are bigger now, on dark plates.','Villagers\' speech bubbles overlapped each other.'],
  added:['World map: the PLACES list is always open on the right, in MAIN ROAD, SIDE AREAS and BONUS TRIALS. Scroll it and your character runs there; ✕ travels at once. □ tucks it away.','Villagers: stand in front of one and press up to talk. They tell you more of the story.','The bag is two still pages of 8 slots; R1 flips the page.','Special-move charges sit under the veil bar.','While veiled, a circle shows your presence; it grows when you move or dash. The new VEIL SEER (at most 2) sees through the veil if it stays inside it.','Every defeated foe, however it falls, bursts into blue mana orbs; a long hit chain gives more.','Critical hits: any hit has a 15% chance to deal double damage.']},
 {v:'2.09',date:'DEC 2026',fixes:['A darker band could cover part of the screen when the camera was zoomed in.','The world map no longer makes you walk past every island to get anywhere.'],
  added:['Every main menu item (except PLAY) has its own showpiece, and the arcade one is calmer.','Home Island rebuilt: sand and sea, a village behind it, a closer camera, villagers, a practice range and a sad piano.','Shops: the seller beside cards of their wares with full descriptions, and a SPECIALS tab that changes every 2 hours (3 buys per restock).','Specials on ○ now use 3 charges by your health (one returns every 3 seconds) instead of mana.','Coins burst out of defeated foes and fly into your sack.','World map: △ zooms out, □ lists every place you can go.']},
 {v:'2.08',date:'DEC 2026',fixes:['Classic: the Regent could be knocked off the edge of the world, and the ending never came. He now returns to his throne.','A full bug scan of Classic and Remastered: every level, chapter and guardian played through, no other errors found.'],
  added:['Patch notes, right here: press OPTIONS on this screen.','The final battle changes as the Regent grows stronger: the spire breaks apart, platforms rise, and new enemies join him.','The Home Island: merchants, healing, power-ups, and an inventory you open with L2 + R2.']},
 {v:'1.07',date:'DEC 2026',fixes:['Falling onto spikes could put you back over the pit instead of on safe ground.','Level builder: the newer enemies now show their icons.'],
  added:['Four new story chapters: I·B, II·C, IV·C and V·C.','Moving and turning platforms, in the story, Infinite Arcade and the builder.','A cinematic final boss, with a new ending scene.','Islands at sea around the map. Pick one and you fly there.','The newest version is now called Infinite.']},
 {v:'1.06',date:'DEC 2026',fixes:['Long menus now scroll instead of running off the screen.'],added:['The Far Isles: an island on the map for every extra.']},
 {v:'1.05',date:'DEC 2026',fixes:['Players 2 to 4 now get a full-size ability wheel the moment they hold L2.'],added:['The build number shows on the version selector.']},
 {v:'1.04',date:'DEC 2026',fixes:['Ability wheels for players 2 to 4 were tiny until player 1 opened theirs.'],added:['Everyone is pulled into a boss arena when the fight starts.']},
 {v:'1.03',date:'DEC 2026',fixes:['Remastered opened to a black screen and never started.'],added:[]},
 {v:'1.02',date:'DEC 2026',fixes:['Survival and Boss Rush: a door could trap you in an endless loop.'],added:['The newest version is the big card in the middle.']},
 {v:'1.01',date:'DEC 2026',fixes:['A boss fight could crash the game (two parts of the code shared one name).','Boss Rush could get stuck on the Regent.'],added:['Controller rumble, new sounds and a soundscape for each land.']}];
const PN={open:false,a:0,scroll:0,max:0};
function notesLines(){const L=[];for(const n of PATCHNOTES){L.push(['head',n]);if(n.fixes.length){L.push(['sub','BUG FIXES']);for(const s of n.fixes)L.push(...wrapLine(s,62).map((w,i)=>['fix',w,i==0]))}
 if(n.added.length){L.push(['sub','NEW']);for(const s of n.added)L.push(...wrapLine(s,62).map((w,i)=>['add',w,i==0]))}L.push(['gap'])}return L}
function wrapLine(s,n){const out=[];let cur='';for(const w of s.split(' ')){if((cur+' '+w).trim().length>n){out.push(cur.trim());cur=w}else cur+=' '+w}if(cur.trim())out.push(cur.trim());return out}
const PN_LINES=notesLines();
{const _st=step;step=function(k){
 if(state=='versions'&&!fadeCb){
  if(PN.open){PN.a=Math.min(1,PN.a+.06);const H=9;PN.max=Math.max(0,PN_LINES.length*H-96);
   if(k.d)PN.scroll=Math.min(PN.max,PN.scroll+2.2);if(k.u)PN.scroll=Math.max(0,PN.scroll-2.2);
   if(k.pauseP||k.backP||k.okP||k.jumpP){PN.open=false;sfx('menu')}VS.t++;return}
  if(PN.a>0)PN.a=Math.max(0,PN.a-.08);
  if(VS.t>10&&(k.pauseP||k.mapP)){PN.open=true;PN.scroll=0;sfx('card');return}}
 _st(k)}}
{const _rn=render;render=function(){_rn();if(state!='versions')return;
 g.setTransform(SC,0,0,SC,0,0);const hint=padOn?'OPTIONS  PATCH NOTES':'ESC  PATCH NOTES';txt(hint,6,VH-3,'#8a7a98','left',3.2);
 if(PN.a<=0)return;const e=ease(PN.a),W=232,H=150,X=VW/2-W/2,Y=VH/2-H/2,h=H*e;
 g.globalAlpha=Math.min(1,PN.a*2);R(0,0,VW,VH,'rgba(4,2,8,.72)');g.globalAlpha=1;
 // the scroll unrolls from the middle: two wooden rods part, the parchment shows between them
 const top=VH/2-h/2,bot=VH/2+h/2;R(X,top,W,h,'#1a1220');R(X+2,top,W-4,h,'#221828');
 g.save();g.beginPath();g.rect(X,top,W,h);g.clip();
 const T0=Y+8;glow(VW/2,T0+10,60,'#ff3050',.25*e);
 g.save();g.shadowColor='#ff3050';g.shadowBlur=8;serif('PATCH NOTES',VW/2,T0+10,11,'#fff7ea');g.restore();
 txt('HOLLOWVEIL COLLECTION  ·  VERSION '+COLLECTION_BUILD,VW/2,T0+18,'#ffd27a','center',3.6);
 R(X+20,T0+22,W-40,.5,'rgba(232,220,196,.35)');
 g.save();g.beginPath();g.rect(X+8,T0+25,W-16,H-42);g.clip();let y=T0+33-PN.scroll;
 PN_LINES.forEach((L,i)=>{const a=Math.max(0,Math.min(1,PN.a*14-i*.35));g.globalAlpha=a;const [kd,s,first]=L;
  if(kd=='head'){const cur=s.v==COLLECTION_BUILD;serif('VERSION '+s.v+(cur?'   ·   THIS ONE':''),X+14,y+2,7.5,cur?'#fff7ea':'#d8c8b8','left');txt(s.date,X+W-14,y+1,'#7a6a88','right',3.2);y+=11}
  else if(kd=='sub'){txt(s,X+16,y,s=='BUG FIXES'?'#7ff6ff':'#c9a0ff','left',3.4);y+=7}
  else if(kd=='fix'||kd=='add'){if(first)R(X+17,y-2.2,1.6,1.6,kd=='fix'?'#7ff6ff':'#c9a0ff');txt(s,X+22,y,'#e8dcc4','left',3.4);y+=6.4}
  else y+=5});
 g.globalAlpha=1;g.restore();g.restore();
 // the rods
 for(const ry of [top-3,bot-1]){R(X-6,ry,W+12,4,'#5a3a24');R(X-6,ry,W+12,1,'#8a6040');R(X-9,ry-1,4,6,'#c9a46a');R(X+W+5,ry-1,4,6,'#c9a46a')}
 if(PN.a>.9){if(PN.max>0){const k=PN.scroll/PN.max;R(X+W-5,T0+27,1,H-46,'rgba(255,255,255,.1)');R(X+W-5.5,T0+27+k*(H-52),2,6,'#ffd27a')}
  txt(padOn?'▲ ▼ SCROLL     OPTIONS / ○ CLOSE':'↑ ↓ SCROLL     ESC CLOSE',VW/2,bot-4,'#9a90a8','center',3.3)}}}
var VER_LABEL='v'+COLLECTION_BUILD;
