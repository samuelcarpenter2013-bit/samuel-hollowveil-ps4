// ===== level editor: paint a level on a grid, then play it =====
// From the title menu: LEVEL EDITOR. Your work is kept between sessions, and there are three save slots.
const ED_TILES=[
 ['#','STONE'],['x','CRACKED STONE'],['=','BEAM  ·  JUMP UP THROUGH IT'],['F','FALLING PLATFORM'],['^','SPIKES'],['~','DEADLY LIQUID'],
 ['M','MOVING PLATFORM  ·  SIDE TO SIDE'],['V','MOVING PLATFORM  ·  UP AND DOWN'],['O','TURNING PLATFORMS  ·  THE HUB'],
 ['S','START'],['>','GATE  ·  THE WAY OUT'],['C','CANDLE SHRINE'],['t','TORCH'],
 ['a','SWORDSMAN'],['b','ARCHER'],['e','SHIELDBEARER'],['c','BRUTE'],['d','HOUND'],['w','WISP'],
 ['k','ASH KNIGHT'],['y','VEIL STALKER'],['n','BOMBARDIER'],['q','IRON SENTINEL'],['z','GRAVE HOUND']];
const ED_ONE=['S','>'];// only one of each
const ED_KEY='hollowveil-edit',ED_SLOTS='hollowveil-levels';
const ED_THEMES=()=>Object.keys(THEMES);
let ED=null,EDV={cx:3,cy:3,tile:0,camX:0,camY:0,menu:false,msel:0,slot:0,msg:'',msgT:0,hold:0,lastDir:'',tKey:false};

function edNew(w=80,h=24,theme='crypt'){const rows=[];for(let y=0;y<h;y++){let r='';for(let x=0;x<w;x++)r+=(x<2||x>=w-2||y<2||y>=h-4)?'#':'.';rows.push(r)}
 const L={w,h,theme,rows};edSet(L,4,h-5,'S');edSet(L,w-5,h-5,'>');edSet(L,8,h-5,'C');return L}
// a level made by the Infinite Arcade generator, to start from and change
function edGenerate(diff,theme){const seed=(Date.now()^Math.floor(Math.random()*1e9))>>>0,seg=[0,3,6,10][diff],g=buildMap({w:ARC_W,h:ARC_H,build:m=>arcLay(m,seed,seg)});
 return {w:ARC_W,h:ARC_H,theme,rows:g.map(r=>r.join(''))}}
function edGet(L,x,y){return x>=0&&y>=0&&x<L.w&&y<L.h?L.rows[y][x]:'#'}
function edSet(L,x,y,c){if(x<0||y<0||x>=L.w||y>=L.h)return;
 if(ED_ONE.includes(c))for(let j=0;j<L.h;j++)if(L.rows[j].includes(c))L.rows[j]=L.rows[j].split(c).join('.');
 const r=L.rows[y];L.rows[y]=r.slice(0,x)+c+r.slice(x+1)}
function edResize(L,w,h){const rows=[];for(let y=0;y<h;y++){let r='';for(let x=0;x<w;x++)r+=x<L.w&&y<L.h?L.rows[y][x]:(y>=h-4?'#':'.');rows.push(r)}L.w=w;L.h=h;L.rows=rows}
function edValid(L){return L&&L.w>=20&&L.h>=12&&Array.isArray(L.rows)&&L.rows.length==L.h&&L.rows.every(r=>typeof r=='string'&&r.length==L.w)}
function edKeep(){try{localStorage.setItem(ED_KEY,JSON.stringify(ED))}catch(e){}}
function edSlots(){try{const s=JSON.parse(localStorage.getItem(ED_SLOTS));if(Array.isArray(s))return s}catch(e){}return [null,null,null]}
function edSay(s,t=120){EDV.msg=s;EDV.msgT=t}

// the level as a playable chapter
const EDIT_CH=CHAPTERS.length;
CHAPTERS.push({num:'✎',title:'YOUR LEVEL',sub:'Made in the level editor',theme:'crypt',music:'crypt',w:80,h:24,edit:1,hints:[],lore:[],intro:[],after:[],arenas:[],
 build(m){const L=ED||edNew();for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const c=L.rows[y][x];if(c!='.')m.set(x,y,c)}}});
function edPlay(){const L=ED;let s=false;for(const r of L.rows)if(r.includes('S'))s=true;
 if(!s){edSay('PLACE A START  (S)  FIRST');sfx('menu');return}
 edKeep();const c=CHAPTERS[EDIT_CH];c.w=L.w;c.h=L.h;c.theme=THEMES[L.theme]?L.theme:'crypt';c.music=SONGS[c.theme]?c.theme:'crypt';
 sfx('select');EDV.menu=false;fade(()=>{CS=newProgress();loadChapter(EDIT_CH);state='play';fadeIn();playSong(c.music);banner=['TEST PLAY','YOUR LEVEL',padOn?'Press Options to return to the editor':'Press Esc to return to the editor'];bannerT=150})}
function edBack(msg){fade(()=>{state='edit';fadeIn();playSong('title');if(msg)edSay(msg,160)})}
function openEditor(){if(!ED){try{const s=JSON.parse(localStorage.getItem(ED_KEY));if(edValid(s))ED=s}catch(e){}}if(!ED)ED=edNew();
 EDV.menu=false;fade(()=>{state='edit';fadeIn()})}

// ---- input ----
const ED_MENU=()=>[['TEST PLAY','play'],['THEME   ◀ '+ED.theme.toUpperCase()+' ▶','theme'],['WIDTH   ◀ '+ED.w+' ▶','w'],['HEIGHT   ◀ '+ED.h+' ▶','h'],
 ['SLOT   ◀ '+(EDV.slot+1)+' ▶   '+(edSlots()[EDV.slot]?'SAVED LEVEL':'EMPTY'),'slot'],['SAVE TO SLOT','save'],['LOAD FROM SLOT','load'],['START A NEW LEVEL','new'],['GENERATE A LEVEL   ◀ '+['GENTLE','FAIR','HARD','CRUEL'][EDV.gd||0]+' ▶','gen'],['BACK TO EDITING','back'],['EXIT TO TITLE','exit']];
function edMenuInput(k){const items=ED_MENU(),it=items[EDV.msel][1];
 if(k.backP||k.pauseP){EDV.menu=false;sfx('menu');return}
 if(k.uP){EDV.msel=(EDV.msel+items.length-1)%items.length;sfx('menu')}if(k.dP){EDV.msel=(EDV.msel+1)%items.length;sfx('menu')}
 const d=k.rP?1:k.lP?-1:0;
 if(d){const step=k.dash?10:2;
  if(it=='theme'){const T=ED_THEMES();ED.theme=T[(T.indexOf(ED.theme)+d+T.length)%T.length]}
  else if(it=='w')edResize(ED,clamp(ED.w+d*step,30,240),ED.h);else if(it=='h')edResize(ED,ED.w,clamp(ED.h+d*step,14,60));
  else if(it=='slot')EDV.slot=(EDV.slot+d+3)%3;else if(it=='gen'){EDV.gd=((EDV.gd||0)+d+4)%4;sfx('menu');return}else return;
  EDV.cx=Math.min(EDV.cx,ED.w-1);EDV.cy=Math.min(EDV.cy,ED.h-1);edKeep();sfx('menu');return}
 if(!(k.okP||k.jumpP))return;
 if(it=='play')edPlay();
 else if(it=='save'){const s=edSlots();s[EDV.slot]=JSON.parse(JSON.stringify(ED));try{localStorage.setItem(ED_SLOTS,JSON.stringify(s));edSay('SAVED TO SLOT '+(EDV.slot+1))}catch(e){edSay('COULD NOT SAVE')}sfx('select')}
 else if(it=='load'){const s=edSlots()[EDV.slot];if(edValid(s)){ED=JSON.parse(JSON.stringify(s));edKeep();edSay('LOADED SLOT '+(EDV.slot+1));sfx('select');EDV.menu=false}else{edSay('SLOT '+(EDV.slot+1)+' IS EMPTY');sfx('menu')}}
 else if(it=='gen'){ED=edGenerate(EDV.gd||0,ED.theme);EDV.cx=12;EDV.cy=4;EDV.camX=0;edKeep();edSay('A NEW LAND, MADE FOR YOU  ·  CHANGE ANYTHING');sfx('select');EDV.menu=false}
 else if(it=='new'){ED=edNew(80,24,ED.theme);EDV.cx=4;EDV.cy=ED.h-5;edKeep();edSay('A FRESH LEVEL');sfx('select');EDV.menu=false}
 else if(it=='back'){EDV.menu=false;sfx('menu')}
 else if(it=='exit'){edKeep();sfx('select');fade(()=>{state='title';sub='main';menuSel=0;fadeIn();playSong('title')})}}
function editStep(k){if(EDV.msgT>0)EDV.msgT--;
 const tk=!!keys['KeyT'],tP=tk&&!EDV.tKey;EDV.tKey=tk;
 if(EDV.menu){edMenuInput(k);if(!EDV.menu)EDV.wait=true;return}
 // after the menu closes, the button that closed it paints nothing until it is let go
 if(EDV.wait){if(k.jump||k.atk||k.ok||k.jumpP||k.okP)return;EDV.wait=false}
 if(k.pauseP||k.backP){EDV.menu=true;EDV.msel=0;sfx('menu');return}
 if(tP||(padOn&&k.veilP)){edPlay();return}
 // cursor: one step per press, then repeats while held; hold dash to move four at a time
 const dir=(k.l?'l':'')+(k.r?'r':'')+(k.u?'u':'')+(k.d?'d':'');
 if(dir!=EDV.lastDir){EDV.hold=0;EDV.lastDir=dir}else EDV.hold++;
 if(dir&&(EDV.hold==0||EDV.hold>12&&EDV.hold%3==0)){const n=k.dash?4:1;
  EDV.cx=clamp(EDV.cx+((k.r?1:0)-(k.l?1:0))*n,0,ED.w-1);EDV.cy=clamp(EDV.cy+((k.d?1:0)-(k.u?1:0))*n,0,ED.h-1)}
 if(k.tabLP){EDV.tile=(EDV.tile+ED_TILES.length-1)%ED_TILES.length;sfx('menu')}
 if(k.tabRP){EDV.tile=(EDV.tile+1)%ED_TILES.length;sfx('menu')}
 const c=ED_TILES[EDV.tile][0],here=edGet(ED,EDV.cx,EDV.cy);
 if(k.jump&&here!=c){edSet(ED,EDV.cx,EDV.cy,c);if(k.jumpP||tick%4==0)sfx('menu');if(tick%30==0)edKeep()}
 if(k.atk&&here!='.'){edSet(ED,EDV.cx,EDV.cy,'.');if(tick%30==0)edKeep()}
 if(k.jumpP||k.atkP)edKeep()}

// ---- drawing ----
const ED_CELL=8,ED_TOP=16,ED_BOT=12;
const ED_FOE={a:'#ff9aa8',b:'#ffd27a',e:'#9fb4ff',c:'#ff7a50',d:'#c9a0ff',w:'#7ff6ff',
 k:'#ff5a2a',y:'#b070ff',n:'#ffb347',q:'#8aa8d0',z:'#8affc8'};// the newer foes, in their in-game tints
function edTile(c,X,Y,s,th){const liq={water:'#2a5a9a',lava:'#ff6a20',veil:'#2a0a3a'}[th.liquid]||'#2a5a9a';
 if(c=='#'){R(X,Y,s,s,th.stone);R(X,Y,s,1,th.top)}
 else if(c=='x'){R(X,Y,s,s,th.stone);g.strokeStyle='#0a0612';g.lineWidth=.6;g.beginPath();g.moveTo(X+1,Y+2);g.lineTo(X+4,Y+5);g.lineTo(X+3,Y+7);g.moveTo(X+4,Y+5);g.lineTo(X+7,Y+4);g.stroke()}
 else if(c=='='){R(X,Y,s,2,th.top);R(X,Y+2,s,.8,'rgba(0,0,0,.5)')}
 else if(c=='F'){R(X,Y,s,3,'#b07a40');R(X+1,Y+3,s-2,1,'#5a3a20')}
 else if(c=='^'){g.fillStyle='#d8d0e8';g.beginPath();for(let i=0;i<2;i++){g.moveTo(X+i*4,Y+s);g.lineTo(X+i*4+2,Y+2);g.lineTo(X+i*4+4,Y+s)}g.fill()}
 else if(c=='~'){R(X,Y+1,s,s-1,liq);R(X,Y+1,s,1,'rgba(255,255,255,.35)')}
 else if(c=='M'||c=='V'){R(X,Y+2,s,2.4,'#b07a40');R(X,Y+2,s,.6,'#e0b070');g.fillStyle='#ffd27a';const m=s/2;if(c=='M'){g.beginPath();g.moveTo(X+.5,Y+6);g.lineTo(X+2.5,Y+5);g.lineTo(X+2.5,Y+7);g.fill();g.beginPath();g.moveTo(X+s-.5,Y+6);g.lineTo(X+s-2.5,Y+5);g.lineTo(X+s-2.5,Y+7);g.fill()}else{R(X+m-.4,Y+4.5,.8,3,'#ffd27a');g.beginPath();g.moveTo(X+m,Y-.2);g.lineTo(X+m-1.4,Y+1.6);g.lineTo(X+m+1.4,Y+1.6);g.fill()}}
 else if(c=='O'){g.strokeStyle='#e0b070';g.lineWidth=.6;g.beginPath();g.arc(X+s/2,Y+s/2,s/2-.6,0,7);g.stroke();R(X+s/2-.6,Y+s/2-.6,1.2,1.2,'#ffd27a');R(X,Y+s/2-.5,2,1,'#b07a40');R(X+s-2,Y+s/2-.5,2,1,'#b07a40')}
 else if(c=='S'){R(X+2,Y+1,4,7,'#7ff6ff');txt('S',X+4,Y+6.5,'#0a0612','center',4,FPIX,null)}
 else if(c=='>'){R(X+1,Y,6,8,'#05030a');g.strokeStyle='#ffd27a';g.lineWidth=.8;g.strokeRect(X+1.4,Y+.4,5.2,7.6)}
 else if(c=='C'){R(X+3,Y+3,2,5,'#efe6d8');R(X+3.4,Y+1,1.2,2,'#ffb040')}
 else if(c=='t'){R(X+3.5,Y+3,1,5,'#6a5040');R(X+2.5,Y+1,3,2.5,'#ff9a30')}
 else if(ED_FOE[c]){g.fillStyle=ED_FOE[c];g.beginPath();g.arc(X+s/2,Y+s/2,s/2-.5,0,7);g.fill();txt(c.toUpperCase(),X+s/2,Y+s/2+2,'#0a0612','center',4.2,FPIX,null)}}
function drawEditor(){const L=ED,th=THEMES[L.theme]||THEMES.crypt,s=ED_CELL,vw=Math.floor(VW/s),vh=Math.floor((VH-ED_TOP-ED_BOT)/s);
 // keep the cursor in view
 EDV.camX=clamp(EDV.camX,EDV.cx-vw+4,EDV.cx-3);EDV.camX=clamp(EDV.camX,0,Math.max(0,L.w-vw));
 EDV.camY=clamp(EDV.camY,EDV.cy-vh+3,EDV.cy-2);EDV.camY=clamp(EDV.camY,0,Math.max(0,L.h-vh));
 const sky=g.createLinearGradient(0,0,0,VH);sky.addColorStop(0,th.sky[0]);sky.addColorStop(1,th.sky[2]);g.fillStyle=sky;g.fillRect(0,0,VW,VH);
 for(let j=0;j<=vh;j++)for(let i=0;i<=vw;i++){const x=EDV.camX+i,y=EDV.camY+j;if(x>=L.w||y>=L.h)continue;const X=i*s,Y=ED_TOP+j*s;
  R(X,Y,s,.3,'rgba(255,255,255,.05)');R(X,Y,.3,s,'rgba(255,255,255,.05)');const c=L.rows[y][x];if(c!='.')edTile(c,X,Y,s,th)}
 // level edges
 const ex=(L.w-EDV.camX)*s,ey=ED_TOP+(L.h-EDV.camY)*s;if(ex<VW)R(ex,ED_TOP,VW-ex,VH-ED_TOP,'rgba(0,0,0,.75)');if(ey<VH)R(0,ey,VW,VH-ey,'rgba(0,0,0,.75)');
 // cursor, with the tile about to be placed
 const CX_=(EDV.cx-EDV.camX)*s,CY_=ED_TOP+(EDV.cy-EDV.camY)*s,cur=ED_TILES[EDV.tile][0];
 g.globalAlpha=.55;edTile(cur,CX_,CY_,s,th);g.globalAlpha=1;
 const pulse=.6+.4*Math.sin(tick/5);g.strokeStyle=`rgba(255,247,234,${pulse})`;g.lineWidth=.8;g.strokeRect(CX_-.5,CY_-.5,s+1,s+1);
 // palette bar
 R(0,0,VW,ED_TOP,'rgba(6,3,10,.92)');R(0,ED_TOP-.6,VW,.6,'rgba(201,164,106,.5)');
 const pw=11,p0=(VW-ED_TILES.length*pw)/2;
 ED_TILES.forEach(([c],i)=>{const X=p0+i*pw+1.5,Y=4;if(i==EDV.tile){R(X-1.5,Y-1.5,s+3,s+3,'#ffd27a')}R(X,Y,s,s,'#120a1c');edTile(c,X,Y,s,th)});
 txt(padOn?'L1':'Q',p0-6,10,'#8a80a0','right',3.6);txt(padOn?'R1':'E',p0+ED_TILES.length*pw+6,10,'#8a80a0','left',3.6);
 // status and hints
 R(0,VH-ED_BOT,VW,ED_BOT,'rgba(6,3,10,.92)');
 txt(ED_TILES[EDV.tile][1],6,VH-ED_BOT+5,'#ffd27a','left',3.8);txt(EDV.cx+','+EDV.cy+'   '+L.w+'×'+L.h,VW-6,VH-ED_BOT+5,'#8a80a0','right',3.4);
 txt(padOn?'✕ PLACE   □ ERASE   L1 R1 TILE   △ TEST   OPTIONS MENU   HOLD R2 MOVE FAST':'SPACE PLACE   X ERASE   Q E TILE   T TEST   ESC MENU   HOLD SHIFT MOVE FAST',VW/2,VH-2,'#9a90a8','center',3.3);
 if(EDV.msgT>0){g.globalAlpha=Math.min(1,EDV.msgT/20);R(VW/2-80,ED_TOP+6,160,12,'rgba(6,3,10,.85)');txt(EDV.msg,VW/2,ED_TOP+14,'#fff7ea','center',4.4);g.globalAlpha=1}
 if(EDV.menu){R(0,0,VW,VH,'rgba(4,2,8,.7)');const items=ED_MENU(),W=170,H=items.length*12+22,X=(VW-W)/2,Y=(VH-H)/2;
  R(X,Y,W,H,'rgba(10,6,16,.96)');R(X,Y,W,.8,'#c9a46a');serif('LEVEL EDITOR',VW/2,Y+11,7,'#fff7ea');
  items.forEach(([l],i)=>{const y=Y+24+i*12,on=i==EDV.msel;if(on){R(X+4,y-8,W-8,11,'rgba(192,40,74,.6)');R(X+4,y-8,1.5,11,'#ffd27a')}txt(l,X+12,y,on?'#ffffff':'#b8a8b0','left',4.4)});
  txt(padOn?'↑↓ CHOOSE   ◀▶ CHANGE   ✕ OK   ○ BACK':'↑↓ CHOOSE   ←→ CHANGE   ENTER OK   ESC BACK',VW/2,VH-3,'#9a90a8','center',3.6)}}

// ---- hooks into the game ----
MENUDESC.edit='Paint your own level tile by tile, then play it';
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title')r.splice(1,0,['LEVEL EDITOR','edit']);return r}}
{const _mn=menuInput;menuInput=function(k){
 if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='edit'){sfx('select');openEditor();return}}
 _mn(k)}}
{const _st=step;step=function(k){if(state=='edit'){_st({});editStep(k);return}
 if(state=='play'&&CD&&CD.edit&&k.pauseP&&!deadT&&fadeTo==0){state='trans';sfx('menu');edBack('');return}_st(k)}}
{const _rn=render;render=function(){if(state=='edit'){g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;drawEditor();if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}_rn()}}
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.edit){if(state!='trans'){state='trans';sfx('shard');edBack('LEVEL CLEARED!')}return}_nc()}}
{const _sv=save;save=function(){if(CD&&CD.edit)return;_sv()}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(CD.edit)CS.shard=true}}
{const _pi=pauseInput;pauseInput=function(k){if(CD&&CD.edit&&PTABS[pTab]=='GAME'&&pSel==4&&(k.okP||k.jumpP)&&pT>3){sfx('select');state='trans';edBack('');return}_pi(k)}}
{const _dp=drawPause;drawPause=function(){if(!(CD&&CD.edit))return _dp();const o=GAMEITEMS[4][0];GAMEITEMS[4][0]='BACK TO THE EDITOR';try{_dp()}finally{GAMEITEMS[4][0]=o}}}
