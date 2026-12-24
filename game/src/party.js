// ===== bots and the PLAYERS tab =====
// Character select: a player who has joined presses □ (keyboard: B) to add a bot to an empty slot,
// and L1 (keyboard: Q) to send the last bot home. Bots follow the nearest person, jump after them,
// and fight whatever comes close. The pause menu's PLAYERS tab reopens character select mid-game.

// ---- bot "controller": builds the same input a pad would give ----
let BOTN=0;
function botInput(dev){const P=PL.find(q=>q.dev===dev),B=dev.b=dev.b||{jt:0,cd:0,prev:{},stuck:0,lx:0};
 const n={l:false,r:false,u:false,d:false,jump:false,atk:false,dash:false,bolt:false,heal:false,veil:false,poss:false,pause:false,map:false,wheel:false,mod:false,tabL:false,tabR:false,ok:false,back:false};
 if(P&&P.ent&&!P.down&&!P.host&&state=='play'){
  const e=P.ent,hum=PL.filter(q=>q.ent&&!q.down&&q.dev.t!='bot'),lead=hum.length?hum.reduce((a,q)=>Math.abs(bodyOf(q).x-e.x)<Math.abs(bodyOf(a).x-e.x)?q:a):null;
  // fight anything close in front or behind
  let foe=null,fd=1e9;for(const f of foes){if(f===host||f.hp<=0)continue;const d=Math.abs(f.x-e.x);if(d<46&&Math.abs(f.y-e.y)<30&&d<fd){fd=d;foe=f}}
  if(boss&&!boss.dead&&!boss.intro&&Math.abs(boss.x-e.x)<70)foe=boss;
  let tx=null;
  if(foe){const dx=foe.x-e.x;if(Math.sign(dx)!=e.face&&Math.abs(dx)>4)n[dx>0?'r':'l']=true;else if(Math.abs(dx)>26)n[dx>0?'r':'l']=true;if(B.cd--<=0){n.atk=true;B.cd=9}}
  else if(lead){const L=bodyOf(lead),dx=L.x-e.x;tx=L.x;if(Math.abs(dx)>30)n[dx>0?'r':'l']=true;
   // jump: leader above, a wall ahead, or a gap / hazard ahead
   const dir=Math.sign(dx)||e.face,ahead=tileP(e.x+dir*(e.hw+6),e.y+e.hh+4),wall=solidP(e.x+dir*(e.hw+3),e.y);
   if(e.on&&B.jt<=0&&(L.y<e.y-26&&Math.abs(dx)<90||Math.abs(dx)>30&&(wall||ahead=='.'||ahead=='^'||ahead=='~')))B.jt=1}
  if(B.jt>0){B.jt++;if(B.jt<18)n.jump=true;else if(B.jt>21&&B.jt<34&&(lead&&bodyOf(lead).y<e.y-40||!e.on&&tileP(e.x,e.y+e.hh+20)!='#'))n.jump=true;if(B.jt>36||e.on&&B.jt>6)B.jt=-6}else if(B.jt<0)B.jt++;
  // stuck against something: hop
  if(tx!=null&&Math.abs(e.x-B.lx)<.1&&(n.l||n.r)){if(++B.stuck>40&&B.jt==0){B.jt=1;B.stuck=0}}else B.stuck=0;B.lx=e.x}
 for(const k of Object.keys(n))n[k+'P']=n[k]&&!B.prev[k];B.prev=Object.assign({},n);return n}
{const _rd=readDev;readDev=function(dev){return dev&&dev.t=='bot'?botInput(dev):_rd(dev)}}

// ---- character select: add and remove bots ----
{const _ci=csInput;csInput=function(k){const C=CSS;
 if(C&&C.mp&&C.t>=6&&!C.go){const humans=C.slots.filter(s=>s&&s.dev&&s.dev.t!='bot');
  for(const d of allDevs()){const key=devKey(d);if(!C.slots.some(s=>s&&s.dev&&devKey(s.dev)==key))continue;const pv=DEVPREV[key]||{};
   const ib=d.t=='kb'?!!keys.KeyB:(navigator.getGamepads()[d.i]||{buttons:[]}).buttons[2]?.pressed,rb=d.t=='kb'?!!keys.KeyQ:(navigator.getGamepads()[d.i]||{buttons:[]}).buttons[4]?.pressed;
   const st=(C.botKeys=C.botKeys||{})[key]||{};
   if(ib&&!st.a){const j=C.slots.findIndex(s=>!s);if(j>=0&&humans.length){const ch=CHARS.find(c=>!C.slots.some(s=>s&&s.char==c.id))?.id||'vael';C.slots[j]={dev:{t:'bot',n:++BOTN},char:ch,skin:0,ready:true};C.slots[j].skin=freeSkin(ch,j);sfx('select')}else sfx('deny')}
   if(rb&&!st.r){let j=-1;C.slots.forEach((s,i)=>{if(s&&s.dev&&s.dev.t=='bot')j=i});if(j>=0){C.slots[j]=null;sfx('menu')}}
   C.botKeys[key]={a:ib,r:rb}}}
 _ci(k);if(CSS&&CSS.go&&!CSS.slots.some(s=>s&&s.dev&&s.dev.t!='bot'))CSS.go=0}}
{const _co=csOpen;csOpen=function(mp,then,keep){_co(mp,then,keep);if(CSS)for(const s of CSS.slots)if(s&&s.dev&&s.dev.t=='bot')s.ready=true}}
{const _dc=drawCharSelect;drawCharSelect=function(){_dc();const C=CSS;if(!C||!C.mp)return;
 const W=72,gap=5,x0=VW/2-(W*4+gap*3)/2,humans=C.slots.some(s=>s&&s.dev&&s.dev.t!='bot');
 for(let i=0;i<4;i++){const s=C.slots[i],x=x0+i*(W+gap),y=34;
  if(s&&s.dev&&s.dev.t=='bot'){R(x+1,y+1,W-2,9,'rgba(10,6,16,.95)');txt('P'+(i+1)+'  ·  BOT',x+W/2,y+7,PCOL[i],'center',3.6);R(x+1,y+125,W-2,8,'rgba(10,6,16,.95)');txt(padOn?'L1  SEND HOME':'Q  SEND HOME',x+W/2,y+131,'#7a7088','center',2.9)}
  else if(!s&&humans)txt(padOn?'□  ADD A BOT':'B  ADD A BOT',x+W/2,y+82,'#8a80a0','center',3.4)}}}
// a party of only bots can't start
{const _cf=csFinish;csFinish=function(){const C=CSS;if(C&&!C.slots.some(s=>s&&s.dev&&s.dev.t!='bot')){C.go=0;return}_cf()}}

// ---- the PLAYERS tab ----
PTABS.splice(PTABS.indexOf('WORLD')+1,0,'PLAYERS');
function drawPausePlayers(){serif('PLAYERS',VW/2,34,8.5,'#fff7ea');txt('CHANGE YOUR HERO, LET A FRIEND JOIN, OR ADD A BOT',VW/2,42,'#a89cb8','center',3.4);
 const W=66,gap=8,x0=VW/2-(W*4+gap*3)/2;
 for(let i=0;i<4;i++){const P=PL[i],x=x0+i*(W+gap),y=52,H=88;R(x,y,W,H,'rgba(10,6,16,.85)');g.strokeStyle=P?PCOL[i]:'rgba(140,120,170,.25)';g.lineWidth=.8;g.strokeRect(x+.5,y+.5,W-1,H-1);
  if(!P){g.globalAlpha=.5;serif('OPEN',x+W/2,y+46,8,'#b8acc0');g.globalAlpha=1;continue}
  const kind=P.dev.t=='bot'?'BOT':P.dev.t=='kb'?'KEYBOARD':P.dev.t=='pad'?'PAD '+(P.dev.i+1):'YOU';
  txt('P'+(i+1)+'  ·  '+kind,x+W/2,y+8,PCOL[i],'center',3.4);drawSpr(P.spr,'idle',(tick>>4)%4,x+W/2,y+54,1,{sx:1.3,sy:1.3});
  serif(P.ch.name,x+W/2,y+66,7,'#fff7ea');const e=P.ent;if(e)txt(P.down?'DOWN':'♥ '+Math.max(0,e.hp)+' / '+e.maxHp,x+W/2,y+76,P.down?'#ff9aa8':'#d8d4ee','center',3.4)}
 const y=152,on=Math.sin(tick/10)>-.2;R(VW/2-80,y-8,160,12,'rgba(192,40,74,.7)');R(VW/2-80,y-8,1.5,12,'#ffd27a');txt((padOn?'✕':'SPACE')+'   CHANGE HEROES  ·  ADD PLAYERS',VW/2,y,on?'#ffffff':'#f0e0e8','center',4.2);
 pauseChrome(HK('L1 R1 TABS   ✕ CHARACTER SELECT   ○ RESUME','Q E TABS   SPACE CHARACTER SELECT   ESC RESUME'))}
{const _dp=drawPause;drawPause=function(){if(!pCtrl&&PTABS[pTab]=='PLAYERS'){R(0,0,VW,VH,'rgba(6,3,12,.88)');drawPausePlayers();return}_dp()}}
{const _pi=pauseInput;pauseInput=function(k){if(PTABS[pTab]=='PLAYERS'&&!pCtrl&&pT>3&&(k.okP||k.jumpP)&&!k.tabLP&&!k.tabRP){sfx('select');csOpen(true,()=>{partyRebuild();state='play'},true);return}_pi(k)}}
