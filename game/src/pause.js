// ---------------- pause menu: a tabbed field map in the style of a modern open-world game ----------------
const PTABS=['MAP','WORLD','EQUIP','STATS','GAME','SETTINGS'];
let pMode='slot',pSlot=0,pGrid=0,eqMsg='',eqMsgT=0;
let pTab=0,pSel=0,pT=0,pmZ=1,pmX=0,pmY=0,WAYPT=null,pCtrl=false,pQuit=0;
const ZOOMS=[1,2,3.5];let pmZi=0;
function openPause(tab=0){if(deadT||!CD)return;state='pause';pMode='slot';pSlot=0;pTab=tab;pSel=0;pT=0;pCtrl=false;pQuit=0;reveal();mapImg=null;pmZi=0;pmZ=1;pmX=me.x/T;pmY=me.y/T;
 wSel=stopHere();wPos=STOPS[wSel].s;wSpur=STOPS[wSel].sp?STOPS[wSel]:null;wOff=wSpur?1:0;wConfirm=0;wTravel=false;mapT=0;sfx('menu')}
function closePause(){state='play';saveSeen();sfx('menu')}
openMap=function(tab=0){openPause(tab==1?1:0)};closeMap=closePause;
const GAMEITEMS=[['RESUME','Return to the fight.'],['RETURN TO LAST SHRINE','Walk back to the last candle you lit. Enemies return.'],['PLAYERS & CHARACTERS','Let friends join on more controllers, or swap characters.'],['CONTROLS','See every button and key.'],['QUIT TO TITLE','Your progress is kept at the last shrine you lit.']];
function pauseInput(k){pT++;if(CAP){settingsInput(k);return}if(pCtrl){if(k.okP||k.backP||k.pauseP||k.jumpP){pCtrl=false;sfx('menu')}return}
 if(wTravel)return;
 if(PTABS[pTab]=='EQUIP'&&pMode=='pick'&&(k.backP||k.pauseP)){pMode='slot';sfx('menu');return}
 if(pT>3&&(k.pauseP||k.backP||k.mapP)){closePause();return}
 if(k.tabLP||k.tabRP){pMode='slot';pTab=(pTab+(k.tabRP?1:PTABS.length-1))%PTABS.length;pSel=0;pQuit=0;wConfirm=0;mapT=0;sfx('menu');return}
 const tab=PTABS[pTab];
 if(tab=='MAP'){const sp=1.1/pmZ*(k.dash?2.2:1);if(pmZi>0){if(k.l)pmX-=sp;if(k.r)pmX+=sp;if(k.u)pmY-=sp;if(k.d)pmY+=sp;pmX=clamp(pmX,0,MW);pmY=clamp(pmY,0,MH)}
  else if(k.l||k.r||k.u||k.d){pmZi=1;pmZ=ZOOMS[1];sfx('menu')}
  if(k.okP||k.jumpP){pmZi=(pmZi+1)%ZOOMS.length;pmZ=ZOOMS[pmZi];if(pmZi==1&&!(k.l||k.r||k.u||k.d)){pmX=me.x/T;pmY=me.y/T}sfx('menu')}
  if(k.atkP){const wx=pmX*T,wy=pmY*T;if(WAYPT&&WAYPT.ch==CH&&Math.hypot(WAYPT.x-wx,WAYPT.y-wy)<T*2/pmZ*2){WAYPT=null;sfx('menu')}else if(pmZi>0){WAYPT={ch:CH,x:wx,y:wy};sfx('select')}}}
 else if(tab=='WORLD')worldInput(k,topNow());
 else if(tab=='EQUIP')equipInput(k);
 else if(tab=='GAME'){const NG=GAMEITEMS.length;if(k.uP){pSel=(pSel+NG-1)%NG;pQuit=0;sfx('menu')}if(k.dP){pSel=(pSel+1)%NG;pQuit=0;sfx('menu')}
  if(k.okP||k.jumpP){sfx('select');if(pSel==0)closePause();else if(pSel==1){state='play';fade(()=>{respawnAtShrine();fadeIn()})}else if(pSel==2)csOpen(true,()=>{partyRebuild();state='play'},true);else if(pSel==3)pCtrl=true;
   else if(pSel==4){if(!pQuit){pQuit=1;return}save();fade(()=>{state='title';sub='main';menuSel=0;fadeIn();playSong('title')})}}}
 else if(tab=='SETTINGS')settingsInput(k)}

// ---- shared chrome ----
function fmtTime(f){const s=Math.floor(f/60),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+'H ':'')+String(m).padStart(h?2:1,'0')+'M '+String(s%60).padStart(2,'0')+'S'}
function pauseChrome(hints){
 const hg=g.createLinearGradient(0,0,0,24);hg.addColorStop(0,'rgba(6,3,10,.98)');hg.addColorStop(1,'rgba(6,3,10,.75)');g.fillStyle=hg;g.fillRect(0,0,VW,22);R(0,22,VW,.5,'rgba(201,164,106,.4)');
 serif('HOLLOWVEIL',8,10,6.5,'#e8dcc4','left');txt(CD.bonus?'BONUS TRIAL':'CHAPTER '+CD.num,8,17,'#8a7a90','left',3.4);
 // tabs
 // shrink the tabs until they fit between the title and the player card
 let fs=5,pd=12,ws,tw;for(;;){g.font=fs+'px '+FPIX;ws=PTABS.map(t=>g.measureText(t).width+pd);tw=ws.reduce((a,b)=>a+b,0);if(tw<=VW-128||fs<=3.6)break;fs-=.2;pd=Math.max(6,pd-1)}let x=VW/2-tw/2;
 txt(padOn?'L1':'Q',x-8,13,'#8a80a0','center',4);
 PTABS.forEach((t,i)=>{const on=i==pTab,w=ws[i];if(on){const tg=g.createLinearGradient(x,0,x+w,0);tg.addColorStop(0,'#c0284a');tg.addColorStop(1,'#7a1aa0');g.fillStyle=tg;g.fillRect(x,5,w,11);R(x,16,w,.8,'#ffd27a')}
  txt(t,x+w/2,13,on?'#ffffff':'#a89cb8','center',fs,FPIX,on?'#3a0820':'#000');x+=w});
 txt(padOn?'R1':'E',x+8,13,'#8a80a0','center',4);
 // player card
 const px=VW-8;txt(PL[0].ch.name,px,10,'#fff7ea','right',4.4);drawBadges(CX.tags,px-30,7,.75);txt(fmtTime(CX.stats.time),px,17,'#a89cb8','right',3.4);
 for(let i=0;i<me.maxHp;i++){const hx=px-28-i*3.4;g.fillStyle=i<me.hp?'#f4f2ff':'#3a3450';g.beginPath();g.moveTo(hx,16.8);g.lineTo(hx+1.2,19);g.lineTo(hx,21.2);g.lineTo(hx-1.2,19);g.fill()}
 // bottom hint bar
 if(hints){const bg=g.createLinearGradient(0,VH-12,0,VH);bg.addColorStop(0,'rgba(6,3,10,0)');bg.addColorStop(.4,'rgba(6,3,10,.9)');g.fillStyle=bg;g.fillRect(0,VH-12,VW,12);txt(hints,VW-8,VH-3,'#a89cb8','right',3.8)}}
const HK=(pad,kb)=>padOn?pad:kb;

// ---- MAP tab ----
function icoChest(x,y,open){R(x-3,y-1.5,6,4,open?'#5a4a3a':'#8a5a2a');R(x-3,y-1.5,6,.8,open?'#6a5a4a':'#c9a046');R(x-.6,y,1.2,1.2,open?'#3a2a1a':'#ffd27a');if(!open){g.globalAlpha=.3+.2*Math.sin(tick/8);g.fillStyle='#ffd27a';g.beginPath();g.arc(x,y,5,0,7);g.fill();g.globalAlpha=1}}
function icoWay(x,y){const b=Math.sin(tick/8);g.fillStyle='#ff4aa0';g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y-4+b*.3);g.lineTo(x,y-8);g.lineTo(x-3,y-4+b*.3);g.fill();R(x-.6,y-5,1.2,1.2,'#ffffff')}
function drawPauseMap(){if(!mapImg)mapImg=buildMapImg();
 const VX=0,VY=22,VWd=VW,VHd=VH-34,s0=Math.min(VWd/MW,VHd/MH)*.9,s=s0*pmZ;
 let cx=pmZi==0?MW/2:pmX,cy=pmZi==0?MH/2:pmY;const ox=VX+VWd/2-cx*s,oy=VY+VHd/2-cy*s;
 g.save();g.beginPath();g.rect(VX,VY,VWd,VHd);g.clip();
 const bg=g.createRadialGradient(VW/2,VY+VHd/2,20,VW/2,VY+VHd/2,220);bg.addColorStop(0,'#141022');bg.addColorStop(1,'#07050c');g.fillStyle=bg;g.fillRect(VX,VY,VWd,VHd);
 g.strokeStyle='rgba(140,110,180,.07)';g.lineWidth=.5;g.beginPath();for(let x=(ox%(s*8)+s*8)%(s*8);x<VW;x+=s*8){g.moveTo(x,VY);g.lineTo(x,VY+VHd)}for(let y=VY+((oy-VY)%(s*8)+s*8)%(s*8);y<VY+VHd;y+=s*8){g.moveTo(0,y);g.lineTo(VW,y)}g.stroke();
 g.imageSmoothingEnabled=pmZ<2;g.drawImage(mapImg,ox,oy,MW*s,MH*s);g.imageSmoothingEnabled=false;
 const P=(wx,wy)=>[ox+wx/T*s,oy+wy/T*s],vis=(wx,wy)=>seenAt(Math.floor(wx/T),Math.floor(wy/T)),ic=Math.min(1.6,.9+pmZ*.2);
 const tips=[];const add=(x,y,label)=>tips.push([x,y,label]);
 for(const a of arenas){const ax=(a.x0+a.x1+1)/2*T,ay=(a.top+a.bot)/2*T;if(!vis(ax,ay)&&!vis(a.x0*T+24,(a.bot-1)*T))continue;const [x,y]=P(ax,ay),done=a.state=='done';
  g.save();g.translate(x,y);g.scale(ic,ic);if(a.boss)icoCrown(0,0,done?'#6a6478':'#ff5a6a');else icoSwords(0,0,done?'#6a6478':'#ffb070');g.restore();add(x,y,a.boss?(a.card?a.card[0]:'GUARDIAN')+(done?'  ·  FALLEN':'  ·  WAITING'):'ARENA'+(done?'  ·  CLEARED':''))}
 for(const o of stones)if(vis(o.x,o.y)){const [x,y]=P(o.x,o.y);g.save();g.translate(x,y);g.scale(ic,ic);icoStone(0,0);g.restore();add(x,y,'ECHO STONE')}
 for(const o of shrines)if(vis(o.x,o.y)){const [x,y]=P(o.x,o.y);g.save();g.translate(x,y);g.scale(ic,ic);icoCandle(0,0,o.lit);g.restore();add(x,y,'CANDLE SHRINE  ·  '+(o.lit?'LIT':'UNLIT'))}
 for(const c of chests)if(vis(c.x,c.y-8)){const [x,y]=P(c.x,c.y-6);g.save();g.translate(x,y);g.scale(ic,ic);icoChest(0,0,c.open);g.restore();add(x,y,'CHEST  ·  '+(c.open?'OPENED':'UNOPENED'))}
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)if(map[ty][tx]=='*'&&seenAt(tx,ty)){const [x,y]=P(tx*T+8,ty*T+8);icoShard(x,y);add(x,y,'CROWN SHARD')}
 if(exitPos&&vis(exitPos.x,exitPos.y)){const [x,y]=P(exitPos.x,exitPos.y);g.save();g.translate(x,y);g.scale(ic,ic);icoDoor(0,0);g.restore();add(x,y,CD.bonus?'THE WAY BACK':'THE GATE ONWARD')}
 if(WAYPT&&WAYPT.ch==CH){const [x,y]=P(WAYPT.x,WAYPT.y);icoWay(x,y);add(x,y-4,'WAYPOINT')}
 {const [x,y]=P(me.x,me.y);g.save();g.translate(x,y);g.scale(ic,ic);g.translate(-x,-y);icoHero(x,y);g.restore();add(x,y,'VAEL  ·  YOU')}
 // cursor
 if(pmZi>0){const x=VW/2,y=VY+VHd/2;g.strokeStyle='#fff7ea';g.lineWidth=.6;g.beginPath();g.arc(x,y,5,0,7);g.moveTo(x-9,y);g.lineTo(x-3,y);g.moveTo(x+3,y);g.lineTo(x+9,y);g.moveTo(x,y-9);g.lineTo(x,y-3);g.moveTo(x,y+3);g.lineTo(x,y+9);g.stroke();
  let best=null,bd=8;for(const t of tips){const d=Math.hypot(t[0]-x,t[1]-y);if(d<bd){bd=d;best=t}}
  if(best){g.font='4.5px '+FPIX;const w=g.measureText(best[2]).width+10;R(x+10,y-14,w,10,'rgba(8,4,14,.92)');R(x+10,y-14,1.2,10,'#ff4aa0');txt(best[2],x+15,y-7,'#fff7ea','left',4.5)}}
 g.restore();
 // area title, GTA-style
 serif(CD.title,10,36,10,'#fff7ea','left');serif(CD.sub,10,45,6,'#c9b9b0','left',true);
 let open=0,known=0;for(let i=0;i<seen.length;i++){if(!isSolidCh(map[(i/MW)|0][i%MW])){open++;if(seen[i])known++}}
 txt('EXPLORED  '+Math.round(known/open*100)+'%',10,53,'#e8c87a','left',4);
 // legend
 const LX=VW-82,LY=30,rows=[[(x,y)=>icoHero(x,y),'VAEL',''],[(x,y)=>icoCandle(x,y,1),'SHRINES',shrines.filter(s=>s.lit).length+'/'+shrines.length],[(x,y)=>icoStone(x,y),'ECHO STONES',stones.length],
  [(x,y)=>icoChest(x,y,0),'CHESTS',chests.filter(c=>c.open).length+'/'+chests.length],[(x,y)=>icoCrown(x,y,'#ff5a6a'),'GUARDIAN',arenas.some(a=>a.boss)?'1':'—'],[(x,y)=>icoSwords(x,y,'#ffb070'),'ARENAS',arenas.filter(a=>!a.boss).length||'—'],
  [(x,y)=>icoDoor(x,y),'WAY ONWARD',''],[(x,y)=>icoWay(x,y+4),'WAYPOINT',WAYPT&&WAYPT.ch==CH?'SET':'—']];
 R(LX-4,LY-4,80,rows.length*10+14,'rgba(6,3,10,.78)');R(LX-4,LY-4,80,.6,'rgba(201,164,106,.5)');txt('LEGEND',LX,LY+3,'#e8c87a','left',4.2);
 rows.forEach(([f,l,v],i)=>{const y=LY+12+i*10;f(LX+3,y);txt(l,LX+10,y+1.5,'#d8cce8','left',3.8);txt(String(v),LX+72,y+1.5,'#a89cb8','right',3.8)});
 pauseChrome(HK('L1 R1 TABS   L-STICK MOVE   ✕ ZOOM   □ WAYPOINT   ○ RESUME','Q E TABS   ARROWS MOVE   SPACE ZOOM   X WAYPOINT   ESC RESUME'))}

// ---- EQUIP tab: choose which forms fill the wheel ----
function eqSay(m){eqMsg=m;eqMsgT=110}
function equipInput(k){const L=CX.loadout;
 if(pMode=='slot'){if(k.lP||k.uP){pSlot=(pSlot+2)%3;sfx('menu')}if(k.rP||k.dP){pSlot=(pSlot+1)%3;sfx('menu')}
  if(k.okP||k.jumpP){pMode='pick';pGrid=Math.max(0,ALLFORMS.indexOf(L[pSlot]));sfx('select')}
  if(k.atkP){const id=L[pSlot];if(CX.powers.includes(id)){CX.form=id;saveX();sfx('select');eqSay(FORMS[id].name+' IS YOUR FORM NOW')}else{sfx('deny');eqSay('THAT FORM IS STILL SEALED')}}
  return}
 if(k.lP)pGrid=(pGrid+8)%9;if(k.rP)pGrid=(pGrid+1)%9;if(k.uP)pGrid=(pGrid+6)%9;if(k.dP)pGrid=(pGrid+3)%9;if(k.lP||k.rP||k.uP||k.dP)sfx('menu');
 if(k.okP||k.jumpP){const id=ALLFORMS[pGrid];
  if(id=='vael'){sfx('deny');eqSay('VAEL ALWAYS HOLDS THE TOP OF THE WHEEL');return}
  if(!CX.powers.includes(id)){sfx('deny');eqSay('SEALED  —  '+FORMS[id].how);return}
  const j=L.indexOf(id);if(j>=0&&j!=pSlot)L[j]=L[pSlot];L[pSlot]=id;saveX();sfx('select');eqSay(FORMS[id].name+' EQUIPPED IN SLOT '+(pSlot+1));pMode='slot'}}
function drawPauseEquip(){const L=CX.loadout;serif('EQUIPPED FORMS',VW/2,34,9,'#fff7ea');
 // the wheel as it will appear in battle
 const cx=69,cy=80,R0=30;R(6,42,126,128-42+2,'rgba(6,3,10,.6)');
 g.strokeStyle='rgba(232,220,196,.18)';g.lineWidth=4;g.beginPath();g.arc(cx,cy,R0,0,7);g.stroke();
 wheelIds().forEach((id,i)=>{const x=cx+Math.cos(WANG[i])*R0,y=cy+Math.sin(WANG[i])*R0,has=CX.powers.includes(id),sel=i==pSlot+1,F=FORMS[id];
  if(sel){g.globalAlpha=pMode=='slot'?.6+.4*Math.sin(tick/6):1;glow(x,y,22,has?F.col:'#8a8098',.8);g.globalAlpha=1}
  g.fillStyle='#0b0812';g.beginPath();g.arc(x,y,10,0,7);g.fill();g.strokeStyle=sel?'#fff7ea':has?F.col:'#4a4058';g.lineWidth=sel?1.2:.7;g.beginPath();g.arc(x,y,10,0,7);g.stroke();
  if(has)sigil(id,x,y,.95);else lockGlyph(x,y,1);if(id==CX.form)R(x-4,y+12,8,.8,'#e8c87a');
  txt(i==0?'FIXED':'SLOT '+i,x,i==0?y-13:y+(i==2?18:16),sel?'#fff7ea':'#8a80a0','center',3.2)});
 // details of whatever is under the cursor
 const did=pMode=='pick'?ALLFORMS[pGrid]:L[pSlot],D=FORMS[did],dh=CX.powers.includes(did);
 R(6,132,126,36,'rgba(6,3,10,.75)');R(6,132,126,.6,'rgba(201,164,106,.5)');
 serif(dh?D.name:'SEALED FORM',12,140,6.5,dh?'#fff7ea':'#8a8098','left');txt(dh?D.sub:'TO AWAKEN',12,146.5,dh?D.col:'#7a7088','left',3.3);
 wrapTxt(dh?D.desc:D.how,12,153,114,4.8,'#c9bccc',3.2,'left');
 // every form the archmage can learn
 const gx=140,gy=41,tw=56,th=36,gp=3;
 ALLFORMS.forEach((id,i)=>{const x=gx+(i%3)*(tw+gp),y=gy+Math.floor(i/3)*(th+gp),has=CX.powers.includes(id),F=FORMS[id],cur=pMode=='pick'&&i==pGrid,inL=L.indexOf(id),slotHere=pMode=='slot'&&L[pSlot]==id;
  R(x,y,tw,th,cur?'rgba(40,18,52,.95)':'rgba(10,6,16,.85)');
  if(has){const tg=g.createLinearGradient(0,y,0,y+th);tg.addColorStop(0,F.col+'30');tg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=tg;g.fillRect(x,y,tw,th)}
  g.strokeStyle=cur?'#fff7ea':slotHere?'#e8c87a':has?F.col+'80':'rgba(120,100,150,.25)';g.lineWidth=cur?1:.6;g.strokeRect(x+.5,y+.5,tw-1,th-1);
  if(has){if(cur)glow(x+tw/2,y+14,16,F.col,.6);sigil(id,x+tw/2,y+14,1.05)}else lockGlyph(x+tw/2,y+14,1.3);
  txt(has?F.name:'? ? ?',x+tw/2,y+30,has?'#e8dcc4':'#5a5068','center',3.3);
  if(inL>=0){R(x+tw-9,y+2,7,7,has?'#c9a046':'#4a4058');txt(String(inL+1),x+tw-5.5,y+7.5,'#0a0612','center',3.6,FPIX,null)}
  if(id=='vael'){R(x+2,y+2,9,7,'#3a3448');txt('TOP',x+6.5,y+7,'#c9bccc','center',2.6,FPIX,null)}
  if(id==CX.form&&has)R(x+6,y+th-3,tw-12,1,'#e8c87a')});
 txt(CX.powers.length+' / '+ALLFORMS.length+' FORMS AWAKENED',gx+(tw*3+gp*2)/2,gy+3*(th+gp)+5,'#a89cb8','center',3.6);
 if(eqMsgT>0){eqMsgT--;txt(eqMsg,VW/2,VH-16,'#ffd27a','center',4)}
 pauseChrome(pMode=='slot'?HK('L1 R1 TABS   ←→ SLOT   ✕ CHANGE   □ USE NOW   ○ RESUME','Q E TABS   ←→ SLOT   SPACE CHANGE   X USE NOW   ESC RESUME')
  :HK('L-STICK CHOOSE   ✕ EQUIP   ○ BACK','ARROWS CHOOSE   SPACE EQUIP   ESC BACK'))}

// ---- STATS tab ----
function drawPauseStats(){const top=topNow(),ST=CX.stats;
 const cleared=Math.min(MAINN,top),bon=CX.bonus.length,pw=CX.powers.length-1,PW=ALLFORMS.length-1,ch=CX.chests.length;
 const pct=Math.round(cleared/MAINN*40+bon/EXTRA_N()*20+pw/PW*20+(TOTAL_CHESTS?ch/TOTAL_CHESTS:0)*20);
 serif('THE ARCHMAGE\'S RECORD',VW/2,36,9,'#fff7ea');
 // completion ring
 const cx=72,cy=98,r=30;g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=5;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
 const rg=g.createLinearGradient(cx-r,cy-r,cx+r,cy+r);rg.addColorStop(0,'#c0284a');rg.addColorStop(1,'#ffd27a');g.strokeStyle=rg;g.beginPath();g.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*pct/100);g.stroke();
 serif(pct+'%',cx,cy+3,14,'#fff7ea');txt('COMPLETE',cx,cy+12,'#a89cb8','center',3.6);
 const bars=[['CHAPTERS',cleared,MAINN],['SIDE AREAS & TRIALS',bon,EXTRA_N()],['FORMS',pw,PW],['CHESTS',ch,TOTAL_CHESTS]];
 bars.forEach(([l,v,m],i)=>{const y=140+i*0;});
 const rows=[['TIME PLAYED',fmtTime(ST.time)],['FOES DEFEATED',ST.kills],['GUARDIANS FELLED',ST.bosses],['TIMES FALLEN',ST.deaths],['CHESTS OPENED',ST.chests],['MASK VESSELS',5+CX.masks],['CURRENT FORM',FORMS[CX.form].name]];
 const X=132,W=172;R(X-6,48,W+12,rows.length*9+bars.length*11+14,'rgba(6,3,10,.7)');
 rows.forEach(([l,v],i)=>{const y=58+i*9;txt(l,X,y,'#c9bccc','left',4);txt(String(v),X+W,y,'#fff7ea','right',4);R(X,y+2.5,W,.4,'rgba(255,255,255,.07)')});
 bars.forEach(([l,v,m],i)=>{const y=58+rows.length*9+6+i*11;txt(l,X,y,'#c9bccc','left',3.8);txt(v+' / '+m,X+W,y,'#e8c87a','right',3.8);R(X,y+2.5,W,2.5,'rgba(255,255,255,.08)');R(X,y+2.5,W*(m?v/m:0),2.5,'#c0284a')});
 pauseChrome(HK('L1 R1 TABS   ○ RESUME','Q E TABS   ESC RESUME'))}

// ---- GAME tab ----
function drawPauseGame(){serif('GAME',30,40,10,'#fff7ea','left');
 GAMEITEMS.forEach(([l],i)=>{const y=60+i*17,on=i==pSel;if(on){const sg=g.createLinearGradient(24,0,170,0);sg.addColorStop(0,'rgba(192,40,74,.75)');sg.addColorStop(1,'rgba(122,26,160,0)');g.fillStyle=sg;g.fillRect(24,y-9,150,13);R(24,y-9,1.5,13,'#ffd27a')}
  serif(i==4&&on&&pQuit?'QUIT  —  ARE YOU SURE?':l,32,y,on?9:8,on?'#ffffff':'#b8acc0','left')});
 R(190,52,118,70,'rgba(6,3,10,.75)');R(190,52,118,.6,'rgba(201,164,106,.5)');
 txt(GAMEITEMS[pSel][0],196,62,'#e8c87a','left',4.2);wrapTxt(pQuit&&pSel==4?'Press again to quit. Anything since your last shrine is lost.':GAMEITEMS[pSel][1],196,72,108,6,'#d8cce8',4,'left');
 txt('CHAPTER',196,104,'#8a80a0','left',3.6);serif(CD.title,196,113,6.5,'#fff7ea','left');
 pauseChrome(HK('L1 R1 TABS   ↑↓ CHOOSE   ✕ SELECT   ○ RESUME','Q E TABS   ↑↓ CHOOSE   SPACE SELECT   ESC RESUME'))}

// ---- SETTINGS tab ----
function drawPauseSettings(){drawSettings(32);pauseChrome(null)}

function drawPause(){if(pCtrl){drawControls();return}
 const tab=PTABS[pTab];
 if(tab=='WORLD'){R(0,0,VW,VH,'#07060c');drawWorldMap();pauseChrome(null);return}
 R(0,0,VW,VH,'rgba(6,3,12,.86)');
 if(tab=='MAP')drawPauseMap();else if(tab=='EQUIP')drawPauseEquip();else if(tab=='STATS')drawPauseStats();else if(tab=='GAME')drawPauseGame();else drawPauseSettings()}
