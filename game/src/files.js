// ---------------- save files: choosing, erasing, and the badges on each ----------------
let FS=null;
function useSlot(n){SLOT=n;rawSet('hollowveil-slot',String(n));loadX();if(!CX.tags)CX.tags={};seen=null;WAYPT=null;
 PL=[mkP(0,{t:'any'},CX.char||'vael',CX.skin||0)];CUR=PL[0];HSPR=PL[0].spr;CHR=PL[0].ch}
function tagX(kind){if(!CX.tags)CX.tags={};if(CX.tags[kind])return;CX.tags[kind]=true;saveX()}
// badges
function badgeMod(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#c8102e';g.fillRect(-4,-4,8,8);g.fillStyle='#ff4a5a';g.fillRect(-4,-4,8,1.2);
 g.strokeStyle='#ffffff';g.lineWidth=1.1;g.lineJoin='miter';g.beginPath();g.moveTo(-2.4,2.4);g.lineTo(-2.4,-2.2);g.lineTo(0,.6);g.lineTo(2.4,-2.2);g.lineTo(2.4,2.4);g.stroke();g.restore()}
function badgeMP(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#5a2a9a';g.fillRect(-4,-4,8,8);g.fillStyle='#8a5ad0';g.fillRect(-4,-4,8,1.2);
 g.fillStyle='#d8c8ff';g.beginPath();g.arc(-1.4,-1.2,1.2,0,7);g.fill();g.fillRect(-2.9,.4,3,2.6);g.fillStyle='#ffffff';g.beginPath();g.arc(1.5,-.6,1.3,0,7);g.fill();g.fillRect(-.1,1,3.2,2.4);g.restore()}
function drawBadges(tags,x,y,s=1,al='right'){const L=[];if(tags&&tags.mods)L.push(badgeMod);if(tags&&tags.mp)L.push(badgeMP);const step=10*s;let cx=al=='right'?x-(L.length-1)*step:x;for(const f of L){f(cx,y,s);cx+=step}return L.length}

// tags are earned the moment it happens
{const _mi=modInput;modInput=function(k){const before=JSON.stringify(MOD),sel=modSel;_mi(k);const id=MODITEMS[sel][0];
 if(state=='mod'&&(k.okP||k.jumpP||k.atkP)&&(id.startsWith('act:')?id!='act:reset':JSON.stringify(MOD)!=before&&MOD[id]))tagX('mods')}}
{const _up=update;update=function(k){if(MP()&&CX.tags&&!CX.tags.mp)tagX('mp');_up(k)}}

// completion of any file, from what it saved
function slotPct(r,x){const top=r.top||0,bon=(x.bonus||[]).length,pw=Math.max(0,(x.powers||['vael']).length-1),ch=(x.chests||[]).length;
 return Math.round(Math.min(MAINN,top)/MAINN*40+bon/EXTRA_N()*20+pw/(ALLFORMS.length-1)*20+(TOTAL_CHESTS?ch/TOTAL_CHESTS:0)*20)}

// ---- the file select screen ----
function fsOpen(mp){FS={mp,sel:SLOT,mode:'slots',a:0,erase:0,t:0};sub='files';sfx('menu')}
function fsActions(n){const I=slotInfo(n);if(!I)return [['NEW GAME','new']];const top=I.r.top||0,x=I.x;
 return [['CONTINUE','cont'],...(top>0?[['CHAPTERS','chap']]:[]),...(CHAPTERS.slice(BONUS0).some(b=>top>=b.req)?[['SIDE AREAS','bonus']]:[]),['ERASE FILE','erase']]}
function fsInput(k){const F=FS;F.t++;if(F.t<4)return;
 if(F.mode=='slots'){if(k.lP){F.sel=(F.sel+2)%3;sfx('menu')}if(k.rP){F.sel=(F.sel+1)%3;sfx('menu')}
  if(k.backP){sub='main';FS=null;menuSel=0;sfx('menu');return}
  if(k.okP){F.mode='act';F.a=0;F.erase=0;sfx('select')}return}
 const acts=fsActions(F.sel);if(k.backP){F.mode='slots';F.erase=0;sfx('menu');return}
 if(k.uP){F.a=(F.a+acts.length-1)%acts.length;F.erase=0;sfx('menu')}if(k.dP){F.a=(F.a+1)%acts.length;F.erase=0;sfx('menu')}
 if(!k.okP)return;const it=acts[F.a][1];
 if(it=='erase'){if(!F.erase){F.erase=1;sfx('deny');return}eraseSlot(F.sel);if(SLOT==F.sel)useSlot(F.sel);F.mode='slots';F.erase=0;sfx('crumble');return}
 sfx('select');useSlot(F.sel);const mp=F.mp;
 if(it=='cont')csOpen(true,()=>{const s=loadSave();startChapter(s.ch,true)});
 else if(it=='new')csOpen(true,()=>{const c=CX.char,sk=CX.skin;eraseSlot(SLOT);clearSeen();seen=null;resetX();CX.tags={};CX.char=c;CX.skin=sk;saveX();WAYPT=null;startChapter(0,false)});
 else if(it=='chap'){sub='chap';menuSel=0}
 else if(it=='bonus'){sub='bonus';menuSel=0}}
function drawFiles(){const F=FS;R(0,0,VW,VH,'rgba(4,2,8,.9)');
 serif(F.mp?'MULTIPLAYER  ·  CHOOSE A SAVE FILE':'CHOOSE A SAVE FILE',VW/2,20,9.5,'#fff7ea');
 const W=92,gap=8,x0=VW/2-(W*3+gap*2)/2,y=30,H=112;
 for(let n=0;n<3;n++){const x=x0+n*(W+gap),I=slotInfo(n),on=n==F.sel;
  R(x,y,W,H,on?'rgba(34,14,44,.96)':'rgba(10,6,16,.88)');g.strokeStyle=on?'#ffd27a':'rgba(140,120,170,.35)';g.lineWidth=on?1:.5;g.strokeRect(x+.5,y+.5,W-1,H-1);
  if(on){const tg=g.createLinearGradient(0,y,0,y+50);tg.addColorStop(0,'rgba(192,40,74,.35)');tg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=tg;g.fillRect(x+1,y+1,W-2,50)}
  txt('FILE '+(n+1),x+6,y+9,on?'#ffd27a':'#a89cb8','left',4.2);
  if(!I){g.globalAlpha=on?.9:.5;serif('EMPTY',x+W/2,y+56,9,'#c8bcc8');txt('START A NEW TALE',x+W/2,y+66,'#8a80a0','center',3.4);g.globalAlpha=1;continue}
  const {r,x:X}=I,c=charOf(X.char||'vael');drawBadges(X.tags,x+W-7,y+6,1.05);
  drawSpr(skinSpr(c.id,X.skin||0),'idle',on?(tick>>4)%4:0,x+22,y+52,1,{sx:1.1,sy:1.1});
  txt('CHAPTER '+CHAPTERS[r.ch].num,x+40,y+22,'#e8c87a','left',3.6);wrapTxt(CHAPTERS[r.ch].title,x+40,y+29,W-44,5,'#fff7ea',3.6,'left');
  serif(slotPct(r,X)+'%',x+W-8,y+52,8,'#fff7ea','right');txt('COMPLETE',x+W-8,y+57,'#8a80a0','right',2.8);
  R(x+6,y+61,W-12,.5,'rgba(255,255,255,.12)');
  txt(fmtTime((X.stats&&X.stats.time)||0),x+6,y+69,'#c8bcc8','left',3.4);txt('◆ '+(5+(X.masks||0)),x+W-6,y+69,'#d8d4ee','right',3.4);
  ALLFORMS.slice(1).forEach((id,i)=>{const has=(X.powers||[]).includes(id),sx=x+10+(i%8)*10,sy=y+79;g.globalAlpha=has?1:.18;sigil(id,sx,sy,.42,has?null:'#8a8098');g.globalAlpha=1});
  const tl=[];if(X.tags&&X.tags.mods)tl.push('MODS USED');if(X.tags&&X.tags.mp)tl.push('MULTIPLAYER');if(tl.length)txt(tl.join('  ·  '),x+W/2,y+90,'#d89ab0','center',3);
  if(on&&F.mode=='act'){}}
 // actions for the chosen file
 const sx=x0+F.sel*(W+gap);
 if(F.mode=='act'){const acts=fsActions(F.sel);R(sx,y+H-acts.length*11-6,W,acts.length*11+6,'rgba(8,4,14,.97)');R(sx,y+H-acts.length*11-6,W,.6,'#ffd27a');
  acts.forEach(([l,id],i)=>{const yy=y+H-acts.length*11+3+i*11,on=i==F.a;if(on){R(sx+3,yy-6.5,W-6,9.5,id=='erase'?'rgba(200,16,46,.55)':'rgba(192,40,74,.5)')}
   serif(id=='erase'&&on&&F.erase?'ERASE?  PRESS AGAIN':l,sx+W/2,yy,on?7:6.4,on?'#ffffff':'#c8bcc8')})}
 const legend=()=>{badgeMod(30,156,1);txt('MODS WERE USED ON THIS FILE',38,157.5,'#c8bcc8','left',3.6);badgeMP(170,156,1);txt('PLAYED IN MULTIPLAYER',178,157.5,'#c8bcc8','left',3.6)};legend();
 txt(F.mode=='slots'?(padOn?'←→ FILE   ✕ CHOOSE   ○ BACK':'←→ FILE   ENTER CHOOSE   ESC BACK'):(padOn?'↑↓ CHOOSE   ✕ CONFIRM   ○ BACK':'↑↓ CHOOSE   ENTER CONFIRM   ESC BACK'),VW/2,170,'#9a90a8','center',3.8)}
