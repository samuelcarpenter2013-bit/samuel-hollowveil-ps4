// ===== mod menu, multiplayer edition =====
// Every player has their own set of mods. Anyone can open the menu (touchpad / `), anyone can drive it,
// and ◀ ▶ picks who the next toggle or action is for: one player, or everyone at once.
const MODKEYS=Object.keys(MOD);
const MODS=[0,1,2,3].map(()=>Object.fromEntries(MODKEYS.map(k=>[k,0])));
const modWho=()=>CUR&&CUR.i<4?CUR.i:0;
for(const k of MODKEYS)Object.defineProperty(MOD,k,{get(){return MODS[modWho()][k]},set(v){MODS[modWho()][k]=v?1:0},enumerable:true,configurable:true});
let modTarget=-1,modOpener=0;
MODITEMS.splice(MODITEMS.findIndex(m=>m[0]=='act:heal')+1,0,['act:revive','REVIVE EVERYONE','Bring every downed player back on their feet.']);
const modPlayers=()=>PL.filter(P=>P.ent);
const modTargets=()=>!MP()?[PL[0]]:modTarget<0?modPlayers():[PL[modTarget]].filter(Boolean);
const modTName=()=>!MP()?'':modTarget<0?'EVERYONE':'P'+(modTarget+1);
function modForT(fn){for(const P of modTargets())withP(P,fn)}
// on, off, or some: how a toggle reads for the current target
function modState(id){const T=modTargets().map(P=>MODS[P.i][id]);return T.every(Boolean)?1:T.some(Boolean)?.5:0}
{const _oo=openMod;openMod=function(){_oo();modTarget=MP()?modOpener:-1}}
{const _ma=modAct;modAct=function(id){const a=id.slice(4);
 if(a=='revive'){let n=0;for(const P of PL)if(P.down&&P.ent){P.down=0;withP(P,()=>{me.hp=me.maxHp;me.inv=90;burst(me.x,me.y,PCOL[P.i],24,2.2,30,0,true)});n++}
  modMsg=n?n+' BACK ON THEIR FEET':'NOBODY IS DOWN';modMsgT=90;return}
 if(!MP())return _ma(id);
 if(a=='heal'||a=='masks'||a=='reset'){modForT(()=>_ma(id));modMsg+='  ·  '+modTName();return}
 if(a=='exit'){_ma(id);if(modMsg=='AT THE GATE'){const lx=me.x,ly=me.y;for(const P of PL.slice(1))if(P.ent)withP(P,()=>{if(host)release();me.x=lx;me.y=ly;me.vx=me.vy=0})}return}
 _ma(id)}}
modInput=function(k){modT++;if(modT>3&&(k.modP||k.backP||k.pauseP)){state='play';sfx('menu');return}
 if(MP()&&(k.lP||k.rP||k.tabLP||k.tabRP)){const n=PL.length+1,d=k.rP||k.tabRP?1:-1;modTarget=((modTarget+1+d)%n+n)%n-1;sfx('menu')}
 if(k.uP){modSel=(modSel+MODITEMS.length-1)%MODITEMS.length;sfx('menu')}if(k.dP){modSel=(modSel+1)%MODITEMS.length;sfx('menu')}
 if(k.okP||k.jumpP||k.atkP){const [id,name]=MODITEMS[modSel];
  if(id.startsWith('act:')){modAct(id);if(id!='act:reset')tagX('mods')}
  else{const v=modState(id)==1?0:1;for(const P of modTargets())MODS[P.i][id]=v;modMsg=name+(v?'  ON':'  OFF')+(MP()?'  ·  '+modTName():'');modMsgT=60;if(v)tagX('mods')}
  sfx('select')}};
drawMod=function(){const mp=MP(),top=mp?14:0,W=212,H=156+top,X=(VW-W)/2,Y=(VH-H)/2;R(0,0,VW,VH,'rgba(2,1,6,.55)');
 R(X,Y,W,H,'rgba(8,4,16,.94)');const hg=g.createLinearGradient(X,0,X+W,0);hg.addColorStop(0,'#ff2a8a');hg.addColorStop(1,'#2af6ff');g.fillStyle=hg;g.fillRect(X,Y,W,13);g.fillRect(X,Y+H-1,W,1);
 txt('VEIL ENGINE  //  MOD MENU',X+6,Y+9,'#0a0410','left',5,FPIX,null);
 if(modMsgT>0){modMsgT--;txt(modMsg,X+W-6,Y+9,'#ffffff','right',4,FPIX,'#0a0410')}else txt(MODKEYS.filter(k=>modState(k)).length+' ACTIVE',X+W-6,Y+9,'#0a0410','right',4,FPIX,null);
 if(mp){// who the menu is talking to
  const ty=Y+21,col=modTarget<0?'#ffffff':PCOL[modTarget];R(X+3,ty-7,W-6,11,'rgba(255,255,255,.05)');
  txt('◀',X+10,ty+1,'#8a80a0','left',4.2);txt('▶',X+W-10,ty+1,'#8a80a0','right',4.2);
  txt(modTarget<0?'FOR  EVERYONE':'FOR  PLAYER '+(modTarget+1)+'  ·  '+PL[modTarget].ch.name,X+W/2,ty+1,col,'center',4.6);
  let px=X+W/2-(PL.length-1)*7;for(const P of PL){const on=modTarget<0||modTarget==P.i;g.globalAlpha=on?1:.3;R(px-2.5,ty+5,5,1.6,PCOL[P.i]);g.globalAlpha=1;px+=14}}
 const vis=10,start=clamp(modSel-4,0,MODITEMS.length-vis);
 for(let i=0;i<vis;i++){const j=start+i,[id,name]=MODITEMS[j],y=Y+20+top+i*11,on=j==modSel,act=id.startsWith('act:');
  if(on){const sg=g.createLinearGradient(X,0,X+W,0);sg.addColorStop(0,'rgba(255,42,138,.35)');sg.addColorStop(1,'rgba(42,246,255,.05)');g.fillStyle=sg;g.fillRect(X+3,y-6,W-6,10);R(X+3,y-6,1.5,10,'#2af6ff')}
  txt(name,X+10,y+1,on?'#ffffff':'#b8aed0','left',4.5);
  if(act)txt('▶ RUN',X+W-10,y+1,on?'#2af6ff':'#5a6a80','right',4);
  else{const v=modState(id);
   if(mp){// one pip per player, lit when that player has this mod on
    let px=X+W-48;for(const P of PL){R(px,y-3,3,3,MODS[P.i][id]?PCOL[P.i]:'#2a2438');px+=4}}
   R(X+W-26,y-4,16,6,v?'#2af6ff':'#2a2438');R(v==1?X+W-18:v?X+W-22:X+W-26,y-4,8,6,v?'#ffffff':'#6a6080');if(!mp)txt(v?'ON':'OFF',X+W-30,y+1,v?'#2af6ff':'#6a6080','right',3.6)}}
 if(start>0)txt('▲',X+W/2,Y+17+top,'#5a5070','center',3.5);if(start+vis<MODITEMS.length)txt('▼',X+W/2,Y+H-22,'#5a5070','center',3.5);
 for(let y=Y+14;y<Y+H;y+=2){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(X,y,W,.5)}
 wrapTxt(MODITEMS[modSel][2],X+W/2,Y+H-14,W-20,5,'#d8cce8',3.8);
 txt(padOn?(mp?'↑↓ CHOOSE   ◀▶ WHO   ✕ TOGGLE   TOUCHPAD CLOSE':'↑↓ CHOOSE   ✕ TOGGLE   TOUCHPAD CLOSE'):(mp?'↑↓ CHOOSE   ←→ WHO   ENTER TOGGLE   `  CLOSE':'↑↓ CHOOSE   ENTER TOGGLE   `  CLOSE'),VW/2,VH-3,'#8a80a0','center',3.8)};
// any player can open the menu; while it is open, every player's controller drives it
{const _ri=readInput;readInput=function(){const n=_ri();if(!MP()||state=='chars')return n;
 if(state=='play'){if(n.modP)modOpener=0;else for(const P of PL.slice(1))if(P.in&&P.in.modP){n.modP=true;modOpener=P.i;break}}
 if(state=='mod')for(const P of PL.slice(1))if(P.in)for(const k in P.in)if(P.in[k])n[k]=true;
 return n}}
// the always-on mods (mana, veil, jumps) for players two to four
{const _up=update;update=function(k){if(MP())for(const P of PL.slice(1))if(P.ent&&!P.down)withP(P,()=>{if(MOD.mana)me.mana=99;if(MOD.veil){if(veil>0)veil=VEIL;cool=0}if(MOD.jumps){me.dj=true;me.airDash=true}});_up(k)}}
