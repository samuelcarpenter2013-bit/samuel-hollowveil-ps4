// ===== patch notes: press OPTIONS on the version selector and a scroll unrolls with the build number and what changed =====
const PATCHNOTES=[
 {v:'2.20',date:'DEC 2026',fixes:[],added:['The story now runs from Chapter I to Chapter X: four new chapters (The Weeping Marsh, The Silent Library, The Deep Mines and The Frozen Pass), and every chapter is numbered in story order.','MY LEVELS on the main menu: levels you download from GitHub are kept there, apart from the main game and the builder\'s slots. Play them, delete them, or get more.','Infinite Arcade is harder: 3 sparks to start (heal up to 5), more foes every stretch, and one life. Spikes, pits or your last spark end the run.']},
 {v:'2.19',date:'DEC 2026',fixes:['Updater: if the GitHub API cannot be reached, it tries two more ways (the repository\'s own file and a mirror).','Updater: when something fails it says which step it was on and the code, and writes every attempt to /data/hollowveil-updater.log.'],added:['LEVELS: download levels from GitHub into the level builder\'s save slots (△ on the version selector, then the LEVELS tab). Four to start.']},
 {v:'2.18',date:'DEC 2026',fixes:[],added:['Memories: seven cinematic flashbacks between chapters tell what happened to the Archmage\'s family: Ilse, Aldric, Corvin and Wren, from the lighthouse years to the night the Regent sealed his father away.']},
 {v:'2.17',date:'DEC 2026',fixes:[],added:['A new end to the story. The Regent rises, seizes his father and drags him through the door; the last fight happens falling through the portal among streaming spirits.','THE WAY BACK: run every land backwards at double speed, one short stretch each, against the bad souls of the whole game (fast and fierce, one hit each), past every guardian still suffering.','The ending: in the crypt where it began, father and son die together, the raven is gone, and the world is free.']},
 {v:'2.16',date:'DEC 2026',fixes:[],added:['Veil Seers spot you in one second instead of two, but warn you at once: they glow purple inside your circle, their purple eye fills, and the controller rumbles. While you are veiled, a seer nearby comes looking for you, weaving closer.','Special attacks (○) deal 50% more damage, and every form adds its own effect: fire burns, lightning shocks and arcs, frost freezes, grave reaps, blood bleeds, void unmakes, star bursts, the king staggers, Vael marks.']},
 {v:'2.15',date:'DEC 2026',fixes:[],added:['Mod menu: INFINITE ITEMS (one of every item, never running out), INFINITE SPECIALS, ALWAYS CRIT, BLIND VEIL SEERS and ENDLESS GLIMMER.','Mod menu: UNLOCK EVERYTHING, MAX OUT THE GAME, +1000 GLIMMER, FILL THE BAG, RESTOCK THE SPECIALS and GO TO THE HOME ISLAND.','Shops: force a SPECIALS restock with △. It costs 10 glimmer, then 10 more each time, back to 10 at the real restock.']},
 {v:'2.14',date:'DEC 2026',fixes:['Updater: downloads stopped with a 404. GitHub hands release files over from another server, and the console kept asking the first one; it now follows each redirect itself.','Updater: it no longer offers the version you already have (it checks both the release and the package\'s own version).','Updater: clearer messages when something goes wrong.'],added:[]},
 {v:'2.13',date:'DEC 2026',fixes:[],added:['The bag is three pages of 4 slots (up, right, down, left); R1 goes to the next page. Anything that no longer fits is sold back for half its price.']},
 {v:'2.12',date:'DEC 2026',fixes:['The updater no longer checks GitHub every time the game starts.'],added:['Updates live in their own panel: press △ on the version selector, then choose CHECK FOR UPDATES.']},
 {v:'2.11',date:'DEC 2026',fixes:['The patch notes could scroll past the end into a blank page, and lines far down never faded in.'],added:['An updater: the version selector checks GitHub for a newer release; on PS4 it downloads and installs it for you (△ to check again).','The version selector has its own music now, instead of the main menu tune.','These patch notes now cover every build of HollowVeil, back to the very first one.']},
 {v:'2.10',date:'DEC 2026',fixes:['Some attacks gave no mana, even when they killed. Every defeat now does.','Home Island text was tiny and hard to read: names, signs and the range score are bigger, on dark plates.','Villagers\' speech bubbles overlapped each other.'],
  added:['World map: the PLACES list is always open on the right, in MAIN ROAD, SIDE AREAS and BONUS TRIALS. Scroll it and your character runs there; ✕ travels at once. □ tucks it away.','Villagers: stand in front of one and press up to talk. They tell you more of the story.','The bag is two still pages of 8 slots; R1 flips the page.','Special-move charges sit under the veil bar.','While veiled, a circle shows your presence; moving or dashing widens it. The new VEIL SEER (at most 2) sees through the veil if it stays inside it.','Every defeated foe bursts into blue mana orbs; a long hit chain gives more.','Critical hits: any hit has a 15% chance to deal double damage.']},
 {v:'2.09',date:'DEC 2026',fixes:['A darker band could cover part of the screen when the camera was zoomed in.','The world map no longer makes you walk past every island to get anywhere.'],
  added:['Every main menu item except PLAY has its own showpiece, and the arcade one is calmer.','Home Island rebuilt: sand and sea, a village behind it, a closer camera, villagers, a practice range and a sad piano.','Shops: the seller beside cards of their wares with full descriptions, plus a SPECIALS tab that changes every 2 hours (3 buys per restock).','Specials on ○ use 3 charges (one returns every 3 seconds) instead of mana.','Coins burst out of defeated foes and fly into your sack.','World map: △ zooms out to the whole map.']},
 {v:'2.08',date:'DEC 2026',fixes:['Classic: the Regent could be knocked off the edge of the world, and the ending never came. He now returns to his throne.','A full bug scan of Classic and Remastered: every level, chapter and guardian played through, no other errors found.'],
  added:['Patch notes: press OPTIONS on the version selector.','The final battle changes as the Regent grows stronger: veil-fire floods the floor, platforms rise, rocks fall and new enemies join him.','The Home Island: three merchants, glimmer to spend, and a bag you open with L2 + R2.','Version numbers continue from the 2.x numbers of the earlier HollowVeil app.']},
 {v:'1.07',date:'DEC 2026',fixes:['Falling onto spikes could put you back over the pit instead of on safe ground.','Level builder: the newer enemies showed no icon when you placed them.'],
  added:['Four new story chapters: I·B The Lantern Ward, II·C The Chain Bridges, IV·C The Bellows and V·C The Hanging Choir.','Moving and turning platforms, in the story, Infinite Arcade and the builder.','A cinematic final boss: an opening shot of death\'s door, a memory flashback, a slow-motion last blow and a new ending.','Islands at sea around the map, which you fly to.','The Infinite Arcade menu item shows an arcade cabinet with a bursting infinity sign.','The newest version is called INFINITE.']},
 {v:'1.06',date:'DEC 2026',fixes:['Long menus such as Side Areas ran off the screen; they scroll now.'],added:['The Far Isles: an island on the world map for every extra.']},
 {v:'1.05',date:'DEC 2026',fixes:['Players 2 to 4 now get a full-size ability wheel the moment they hold L2.','The old small wheel ring for other players is gone.'],added:['The build number shows on the version selector.']},
 {v:'1.04',date:'DEC 2026',fixes:['Ability wheels for players 2 to 4 were tiny until player 1 opened theirs.'],added:['Everyone is pulled into a boss arena when the fight starts, in shared and split screen.','Releases on GitHub with the PS4 package, the Mac app and screenshots.']},
 {v:'1.03',date:'DEC 2026',fixes:['Remastered opened to a black screen and never started (its clock started at the wrong time).'],added:['If Remastered ever fails to start, it now says why on screen instead of showing black.']},
 {v:'1.02',date:'DEC 2026',fixes:['Survival and Boss Rush: a door could trap you in an endless animation loop.'],added:['A more focused version selector: the newest version is the big card in the middle, the others smaller to each side.']},
 {v:'1.01',date:'DEC 2026',fixes:['A boss fight could crash the game (two parts of the code shared one name).','Boss Rush could get stuck after the Regent.','Remastered\'s saves could clash with the newest version\'s.'],added:['Controller rumble, new sound effects and a soundscape for every land.']},
 {v:'1.00',date:'DEC 2026',fixes:[],added:['HollowVeil Collection: Classic, Remastered and the newest version in one app, chosen on a version selector.','Infinite Arcade: an endless level made as you run, with a best score.','The Wilds: six new lands to explore.','A level builder you can use with the controller, on PS4 too.','Classic keeps its old logo; each version keeps its own saves.']},
 {v:'2.2',label:'HOLLOWVEIL 2.2',date:'EARLIER',fixes:['The game froze on PS4 as it started. The cause was the console\'s memory lock, which could lock itself out; it is re-entrant now.','If the game ever stops, it now shows a report on screen instead of freezing silently.'],added:['Renamed to HollowVeil and installed as its own app, next to the older builds.','The original game, playable from inside as HollowVeil Classic.']},
 {v:'R1.10',label:'REMASTERED 1.10',date:'EARLIER',fixes:['The game sat on its loading screen forever on PS4.','The opening film froze the console; it was removed, and then the loading screen too, so the game goes straight to the menu.'],added:['A cinematic HOLLOWVEIL title, a text-only home screen icon and an animated panorama of every land on the main menu.']},
 {v:'R1.3',label:'REMASTERED 1.3',date:'EARLIER',fixes:['The menu could crash the PS4 after sitting on it for a while.','Walking slowed down over time.'],
  added:['The whole game remastered and optimised for PS4: new levels, enemies, guardians and story, sharper pixels, more effects, and a 30 or 60 FPS setting.','Up to 4-player co-op, shared or split screen, with the same HUD for every player and bots to fill in.','Special attacks for every form, an ability wheel around each character, and bigger, clearer text.','A mod menu that works with friends, easier guardians and cutscenes.']},
 {v:'EARLY',label:'THE FIRST BUILDS',date:'EARLIER',fixes:['The PS4 package would not download from GitHub; it is now packed so it can.','The menu did not show up on PS4.'],added:['HollowVeil running natively on PS4: the browser game on its own little engine, installed with GoldHEN.','The level editor (Mac) and more story levels.']}];

const PN={open:false,a:0,scroll:0,max:0};
function notesLines(){const L=[];for(const n of PATCHNOTES){L.push(['head',n]);if(n.fixes.length){L.push(['sub','BUG FIXES']);for(const s of n.fixes)L.push(...wrapLine(s,62).map((w,i)=>['fix',w,i==0]))}
 if(n.added.length){L.push(['sub','NEW']);for(const s of n.added)L.push(...wrapLine(s,62).map((w,i)=>['add',w,i==0]))}L.push(['gap'])}return L}
function wrapLine(s,n){const out=[];let cur='';for(const w of s.split(' ')){if((cur+' '+w).trim().length>n){out.push(cur.trim());cur=w}else cur+=' '+w}if(cur.trim())out.push(cur.trim());return out}
const PN_LINES=notesLines();
{const _st=step;step=function(k){
 if(state=='versions'&&!fadeCb){
  if(PN.open){PN.a=Math.min(1,PN.a+.06);PN.max=Math.max(0,PN_LINES.reduce((h,L)=>h+(L[0]=='head'?11:L[0]=='sub'?7:L[0]=='gap'?5:6.4),0)-100);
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
 PN_LINES.forEach((L,i)=>{const a=Math.max(0,Math.min(1,PN.a*3-1-Math.min(i,24)*.06));g.globalAlpha=a;const [kd,s,first]=L;
  if(kd=='head'){const cur=s.v==COLLECTION_BUILD;serif((s.label||'VERSION '+s.v)+(cur?'   ·   THIS ONE':''),X+14,y+2,7.5,cur?'#fff7ea':'#d8c8b8','left');txt(s.date,X+W-14,y+1,'#7a6a88','right',3.2);y+=11}
  else if(kd=='sub'){txt(s,X+16,y,s=='BUG FIXES'?'#7ff6ff':'#c9a0ff','left',3.4);y+=7}
  else if(kd=='fix'||kd=='add'){if(first)R(X+17,y-2.2,1.6,1.6,kd=='fix'?'#7ff6ff':'#c9a0ff');txt(s,X+22,y,'#e8dcc4','left',3.4);y+=6.4}
  else y+=5});
 g.globalAlpha=1;g.restore();g.restore();
 // the rods
 for(const ry of [top-3,bot-1]){R(X-6,ry,W+12,4,'#5a3a24');R(X-6,ry,W+12,1,'#8a6040');R(X-9,ry-1,4,6,'#c9a46a');R(X+W+5,ry-1,4,6,'#c9a46a')}
 if(PN.a>.9){if(PN.max>0){const k=PN.scroll/PN.max;R(X+W-5,T0+27,1,H-46,'rgba(255,255,255,.1)');R(X+W-5.5,T0+27+k*(H-52),2,6,'#ffd27a')}
  txt(padOn?'▲ ▼ SCROLL     OPTIONS / ○ CLOSE':'↑ ↓ SCROLL     ESC CLOSE',VW/2,bot-4,'#9a90a8','center',3.3)}}}
var VER_LABEL='v'+COLLECTION_BUILD;

// the version selector has its own music: a wistful, moving piece in E minor, not the main menu's
SONGS.select={bpm:92,chords:[CHD(40,'m'),CHD(48,'M'),CHD(43,'M'),CHD(50,'M'),CHD(40,'m'),CHD(45,'m'),CHD(47,'M'),CHD(47,'M')],mel:'bell',mel2:'choir',
 melody:'e5 - g5 b5 - a5 g5 - | e5 - - d5 e5 - g5 - | d5 - g5 - b5 - d6 - | c6 - b5 a5 - - f#5 - | e5 - g5 b5 - e6 - - | d6 - c6 b5 - a5 - - | b5 - a5 g5 - f#5 - d#5 | e5 - - - - - - -',
 arp:'pluck',arpPat:[0,1,2,3,2,1,0,2],arpEvery:1,pad:1,bassPat:[0,8],drums:{k:'x.......x.......',h:'..x...x...x...x.'}};
{const S=SONGS.select;S.notes=[];S.melody.split('|').forEach((bar,bi)=>{const toks=bar.trim().split(/\s+/);toks.forEach((tok,i)=>{if(tok=='.'||tok=='-')return;let len=1;for(let j=i+1;j<toks.length&&toks[j]=='-';j++)len++;S.notes.push([bi*16+i*2,nn(tok),len*2])})});S.len=Math.max(S.chords.length,S.melody.split('|').length)*16}
{const _st=step;step=function(k){_st(k);if(state=='versions'&&AC&&songName!='select')playSong('select')}}
