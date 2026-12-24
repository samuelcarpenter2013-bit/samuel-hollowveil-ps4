// ===== the opening: an anime-style title sequence =====
// Sixteen bars of its own theme ("Wake, Old Flame"), cut to the beat: cold open, the raven, Vael's eye,
// the four heroes on split-colour cards, a run through the night, the guardians, the forms, the clash,
// and the title drop. Plays at boot on the console and after the first button elsewhere (browsers need a
// press before they make sound). Any button skips it; EXTRAS > WATCH THE OPENING plays it again.
SONGS.op={bpm:168,chords:[CHD(40,'m'),CHD(48,'M'),CHD(43,'M'),CHD(50,'M'),CHD(40,'m'),CHD(48,'M'),CHD(43,'M'),CHD(47,'M'),
  CHD(48,'M'),CHD(50,'M'),CHD(47,'m'),CHD(40,'m'),CHD(48,'M'),CHD(50,'M'),CHD(43,'M'),CHD(47,'M')],mel:'lead',mel2:'organ',
 melody:'e5 - g5 - b5 - a5 g5 | e5 - - - c5 d5 e5 g5 | d5 - b4 - d5 - g5 - | f#5 - - - d5 e5 f#5 a5 | g5 - f#5 - e5 - b5 - | c6 - b5 a5 g5 - e5 - | d5 - g5 - b5 - d6 - | d#6 - - - b5 - - - | e6 - - d6 c6 - b5 - | a5 - b5 - c6 - d6 - | b5 - - a5 g5 - f#5 - | e5 - g5 - b5 - e6 - | e6 - d6 - c6 - g5 - | a5 - b5 - c6 - d6 - | d6 - - - b5 - g5 - | b5 - - - - - - -',
 arp:'pluck',arpPat:[0,1,2,1],arpEvery:1,pad:1,bassPat:[0,2,4,6,8,10,12,14],drums:{k:'x...x.x.x...x.x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',a:'x...............'}};
{const s=SONGS.op;s.notes=[];s.melody.split('|').forEach((bar,bi)=>{const toks=bar.trim().split(/\s+/);toks.forEach((tok,i)=>{if(tok=='.'||tok=='-')return;let len=1;for(let j=i+1;j<toks.length&&toks[j]=='-';j++)len++;s.notes.push([bi*16+i*2,nn(tok),len*2])})});s.len=16*16}
const OPF=60*60/168;// frames per beat
let OP=null,OPSEEN=false;
function opStart(then){OP={t:0,then,flash:0};state='op';fadeA=0;fadeTo=0;songName='';playSong('op')}
function opEnd(){if(!OP)return;const f=OP.then;OP=null;OPSEEN=true;fade(()=>{fadeIn();f&&f()})}
function opStep(k){const O=OP;if(!O){state='title';return}O.t++;if(O.flash>0)O.flash--;
 if(O.t>20&&Object.keys(k).some(x=>x.endsWith('P')&&k[x])){sfx('select');opEnd();return}
 const beat=O.t/OPF;if(Math.floor(beat)!=Math.floor((O.t-1)/OPF)){const b=Math.floor(beat);if(b%4==0&&b>=8)O.flash=b==32||b==48?14:5}
 if(beat>=64.5)opEnd()}
// ---- drawing helpers ----
function speedLines(cx,cy,col,n,seed,inward){g.save();g.strokeStyle=col;for(let i=0;i<n;i++){const a=rnd(i*7.3+seed)*6.283,r0=60+rnd(i*3.1+seed)*80,l=30+rnd(i*5.7+seed)*90,s=(OP.t*7+i*29)%240;
  g.globalAlpha=.25+rnd(i)*.35;g.lineWidth=.4+rnd(i*9)*1.2;const r=inward?r0+240-s:r0+s;g.beginPath();g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.lineTo(cx+Math.cos(a)*(r+l),cy+Math.sin(a)*(r+l));g.stroke()}g.restore()}
function hLines(col,dir,speed){g.save();g.fillStyle=col;for(let i=0;i<26;i++){const y=rnd(i*3.3)*VH,w=40+rnd(i*7)*140,x=((rnd(i*5.1)*VW*2-OP.t*speed*(1+rnd(i)))%(VW+w*2)+VW+w*2)%(VW+w*2)-w;g.globalAlpha=.15+rnd(i*2)*.35;g.fillRect(dir>0?VW-x:x,y,w,.6+rnd(i*4)*1.4)}g.restore()}
function bigSpr(name,pose,i,x,fy,face,sc,o={}){drawSpr(name,pose,i,x,fy,face,{sx:sc,sy:sc,...o})}
function slab(x0,col,ang=.32){g.fillStyle=col;g.beginPath();g.moveTo(x0,0);g.lineTo(x0+VW,0);g.lineTo(x0+VW-VH*ang,VH);g.lineTo(x0-VH*ang,VH);g.fill()}
function credit(a,b,k){g.globalAlpha=Math.min(1,k*4)*Math.min(1,(1-k)*4);txt(a,14,VH-20,'#ffffff','left',3.6,FPIX,'#000');serif(b,14,VH-11,7,'#fff7ea','left');g.globalAlpha=1}
function opBg(c0,c1){const gr=g.createLinearGradient(0,0,0,VH);gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.fillRect(0,0,VW,VH)}
const OPBOSS=()=>[['warden','THE WARDEN','#ffd27a'],['colossus','THE CROWNFORGED','#ff8a3a'],['corvin','REGENT CORVIN','#ff4a5e'],...(typeof NEWBOSSES!='undefined'?NEWBOSSES:[])];
function drawOpening(){const O=OP;if(!O)return;const b=O.t/OPF,bar=b/4,t=O.t;g.save();
 R(0,0,VW,VH,'#000');
 if(bar<2){// cold open: two lines, a bell's flash
  const k=bar/2;g.globalAlpha=Math.min(1,b/2);serif('Three hundred years in the dark.',VW/2,VH/2-8,10,'#e9ddc8','center',true);g.globalAlpha=Math.max(0,Math.min(1,(b-4)/2));serif('Tonight, the last chain breaks.',VW/2,VH/2+10,10,'#ffb3c0','center',true);g.globalAlpha=1;
  if(b>7.3){R(0,0,VW,VH,`rgba(255,240,230,${(b-7.3)/.7})`)}}
 else if(bar<4){// the raven across a burning sky
  const k=(bar-2)/2;opBg('#2a0614','#a8343e');const m=ART.bgstair?ART.bgstair[0]:null;
  g.fillStyle='#ffe0d0';g.beginPath();g.arc(240,70,30,0,7);g.fill();glow(240,70,90,'#ffb0a0',.5);hLines('#ffd0d8',-1,9);
  for(let i=0;i<6;i++){const x=((i*70-t*1.5)%(VW+80)+VW+80)%(VW+80)-40;g.fillStyle='#16040a';g.fillRect(x,110-i*6,18+i*3,VH)}
  const rx=VW+60-k*(VW+160),ry=96+Math.sin(t/9)*10;bigSpr('raven','fly',(t>>2)%4,rx,ry,-1,4);
  credit('A TALE OF','THE ARCHMAGE AND THE BOY WHO WAS TOLD NO',k)}
 else if(bar<5){// the eye opens
  const k=bar-4;opBg('#05030c','#141836');speedLines(VW/2,VH/2,'#7ff6ff',36,4,true);
  g.save();g.beginPath();g.rect(0,VH/2-34,VW,68);g.clip();bigSpr("hero","idle",0,VW/2+20,VH/2+185,1,9);g.restore();
  R(0,VH/2-35,VW,1.2,'#7ff6ff');R(0,VH/2+34,VW,1.2,'#7ff6ff');const shut=Math.max(0,1-k*2.5)*34;R(0,VH/2-34,VW,shut,'#000');R(0,VH/2+34-shut,VW,shut,'#000');
  if(k>.45)glow(VW/2+26,VH/2-6,40*(k-.4),'#7ff6ff',1)}
 else if(bar<8){// the heroes, one card each on the half-bar
  const n=Math.min(3,Math.floor((bar-5)/.75)),k=((bar-5)%.75)/.75,C=CHARS[n],col=C.col;
  slab(-60,mix(col,'#000000',.55));slab(VW*.45+(1-Math.min(1,k*5))*200,col);speedLines(VW*.3,VH/2,'#ffffff',20,n*9,false);
  const sx=VW*.3-(1-Math.min(1,k*4))*120;bigSpr(skinSpr(C.id,0),'idle',(t>>3)%4,sx,VH-16,1,4.6);
  const tx=VW*.62;g.save();g.translate((1-Math.min(1,k*4))*80,0);serif(C.name,tx,VH/2-4,26,'#ffffff','left');txt(C.title,tx+2,VH/2+10,'#0a0612','left',6,FPIX,null);g.restore();
  R(0,0,VW,6,'#000');R(0,VH-6,VW,6,'#000')}
 else if(bar<10){// the chorus kicks in: a run through the night
  const k=(bar-8)/2,TH0=THEMES.spire;opBg('#08020a','#5a0c22');
  if(!ART.bgspire)bgLayers('spire');
  const L=ART.bgspire;if(L){for(const [img,sp] of [[L[0],0],[L[1],2],[L[2],5]]){const off=((t*sp)%VW+VW)%VW;g.drawImage(img,-off,0,VW,VH);g.drawImage(img,VW-off,0,VW,VH)}}
  hLines('#ffffff',1,14);const hx=VW*.42+Math.sin(t/20)*12;R(0,VH-34,VW,34,'#0a0612');
  for(let i=0;i<4;i++){const C=CHARS[i];bigSpr(skinSpr(C.id,0),'run',(t>>2)%8,hx-i*34,VH-34,1,2.6,{a:i?.9:1})}
  credit('MUSIC · STORY · ART','MADE WITH CLAUDE',k)}
 else if(bar<12){// the guardians slam in on the beat
  const L=OPBOSS(),n=Math.min(L.length-1,Math.floor((b-40)/(8/L.length))),k=((b-40)%(8/L.length))/(8/L.length);
  opBg('#000','#1a0206');speedLines(VW/2,VH*.6,'#ff3a4a',30,n*3,true);
  for(let i=0;i<=n;i++){const [id,name,col]=L[i],x=VW*(i+1)/(L.length+1),S=SPRITES[id][0],sc=Math.min(2.2,140/S.n),last=i==n,dy=last?Math.max(0,1-k*6)*-120:0;
   g.globalAlpha=last?1:.45;bigSpr(id,'idle',0,x,VH-30+dy,-1,sc,{mode:last?'':'sil'});g.globalAlpha=1;
   if(last){glow(x,VH-30-S.n*sc*.35,30,col,.6+.4*Math.sin(t/3));serif(name,x,VH-12,9,'#ffffff');}}}
 else if(bar<13){// every form, in a ring
  const k=bar-12;opBg('#05030c','#1a1036');speedLines(VW/2,VH/2,'#c9a0ff',40,12,false);
  ALLFORMS.forEach((id,i)=>{const a=i/ALLFORMS.length*6.283+t/40,r=20+Math.min(1,k*3)*60;glow(VW/2+Math.cos(a)*r*1.5,VH/2+Math.sin(a)*r*.8,20,FORMS[id].col,.6);sigil(id,VW/2+Math.cos(a)*r*1.5,VH/2+Math.sin(a)*r*.8,1.5)});
  serif('NINE FORMS',VW/2,VH/2+4,14,'#fff7ea')}
 else if(bar<14){// the clash
  const k=bar-13,c=Math.min(1,k*3);slab(-VW*.5+c*40,'#0d2a3a',-.1);slab(VW*.5-c*40,'#3a0a14',-.1);
  bigSpr('hero','atk3a',0,VW*.28+c*40,VH-24,1,4);bigSpr('corvin','dash',0,VW*.72-c*40,VH-14,-1,2.6);
  if(k>.5){const w=(k-.5)*2;R(0,VH/2-1-w*6,VW,2+w*12,`rgba(255,255,255,${1-w})`);hLines('#ffffff',1,20)}}
 else{// the title drop
  const k=Math.min(1,(bar-14)/2);drawTitleBG();R(0,0,VW,VH,`rgba(0,0,0,${.6-k*.3})`);speedLines(104,46,'#ffd27a',24,99,true);
  g.globalAlpha=Math.min(1,k*3);drawLogo(46);g.globalAlpha=1;
  const sw=((t*4)%(VW*2))-VW/2;g.save();g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(sw-30,0,sw+30,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,240,220,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,20,210,50);g.restore()}
 if(O.flash)R(0,0,VW,VH,`rgba(255,255,255,${O.flash/16})`);
 if(O.t>20){g.globalAlpha=.55+.3*Math.sin(t/12);txt(padOn?'PRESS ANY BUTTON TO SKIP':'PRESS ANY KEY TO SKIP',VW-6,VH-3,'#ffffff','right',3.2,FPIX,'#000');g.globalAlpha=1}
 g.restore()}
// ---- hooks: when it plays ----
{const _st=step;step=function(k){if(state=='op'){_st({});opStep(k);return}_st(k)}}
{const _rn=render;render=function(){if(state=='op'){g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;drawOpening();if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}_rn()}}
{const _mn=menuInput;menuInput=function(k){
 if(state=='title'&&sub=='press'&&!OPSEEN&&Object.keys(k).some(x=>x.endsWith('P')&&k[x])){OPSEEN=true;sfx('select');opStart(()=>{state='title';sub='main';menuSel=0;playSong('title')});return}
 if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='op'){sfx('select');opStart(()=>{state='title';sub='main';menuSel=0;songName='';playSong('title')});return}}
 _mn(k)}}
// the console has sound from the start, so the opening plays straight away
{const _st=step;step=function(k){if(CONSOLE&&!OPSEEN&&state=='title'){OPSEEN=true;opStart(()=>{state='title';sub='main';menuSel=0;songName='';playSong('title')})}_st(k)}}
