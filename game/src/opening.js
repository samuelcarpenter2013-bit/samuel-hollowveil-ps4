// ===== the intro: a cinematic title card =====
// About nine seconds. A low swell out of the dark, a line of light, then H-O-L-L-O-W-V-E-I-L slams down one
// letter at a time (each with a struck-metal hit that climbs in pitch), a white flash and a boom, a shine across
// the word, and REMASTERED drawing itself in underneath with a chime. Plays at boot on the console and after the
// first button elsewhere (browsers need a press before they make sound). Any button skips it;
// EXTRAS > WATCH THE INTRO plays it again.
const IWORD='HOLLOWVEIL',ISUB='REMASTERED';
const IT={line:60,first:150,step:16,boom:150+16*10+16,sub:0,end:560};IT.sub=IT.boom+40;
let OP=null,OPSEEN=false;
// ---- sound ----
function iSfx(kind,i=0){if(!AC||AC.state!='running')return;
 if(kind=='swell'){sweep('sawtooth',36,72,3.4,.09,0,320);sweep('sine',55,110,3.4,.12);noise(3.4,.05,'lowpass',150,1400,0,1,.6)}
 else if(kind=='line'){noise(1.3,.07,'bandpass',300,7000,0,5,.5);sweep('sine',300,1800,1.3,.035)}
 else if(kind=='hit'){const f=mtof(38+i*1.6);sweep('sine',f*2,f*.5,.35,.3);noise(.18,.22,'lowpass',2500,200);
  sweep('triangle',mtof(76+[0,3,7,10,12,15,19,22,24,27][i%10]),mtof(76+[0,3,7,10,12,15,19,22,24,27][i%10]),.9,.05);noise(.6,.05,'highpass',6000,9000,0,1,.7)}
 else if(kind=='boom'){sweep('sine',95,28,2.6,.4);sweep('sawtooth',60,30,2,.12,0,500);noise(3,.28,'lowpass',2600,60,0,1,.9);
  [0,7,12,19,24].forEach((x,k)=>sweep('sine',mtof(52+x),mtof(52+x),4,.05,.05*k))}
 else if(kind=='chime'){[0,4,7,11,14,19].forEach((x,k)=>sweep('sine',mtof(79+x),mtof(79+x),1.8,.055,k*.07));noise(1.6,.05,'highpass',7000,10000,0,1,.8)}
 else if(kind=='shine'){noise(.7,.06,'bandpass',2000,9000,0,8,.5)}}
// ---- flow ----
function opStart(then){OP={t:0,then,sh:0,flash:0,parts:[],xs:null};state='op';fadeA=0;fadeTo=0;
 if(AC&&songGain)songGain.gain.setTargetAtTime(0,AC.currentTime,.3);songName=''}
function opEnd(){if(!OP)return;const f=OP.then;OP=null;OPSEEN=true;fade(()=>{fadeIn();f&&f()})}
function opStep(k){const O=OP;if(!O){state='title';return}const t=++O.t;if(O.sh>0)O.sh*=.86;if(O.flash>0)O.flash--;
 if(t>20&&Object.keys(k).some(x=>x.endsWith('P')&&k[x])){sfx('select');opEnd();return}
 if(t>20&&t%3==0&&typeof panoBuild=='function')panoBuild();
 if(t==2)iSfx('swell');if(t==IT.line)iSfx('line');
 for(let i=0;i<IWORD.length;i++)if(t==IT.first+i*IT.step+12){iSfx('hit',i);O.sh=3+i*.35;const x=O.xs?O.xs[i]:160;
  for(let n=0;n<14;n++){const a=rnd(i*31+n)*6.283,s=1+rnd(i*7+n*3)*2.6;O.parts.push({x,y:84,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,l:30+rnd(n+i)*20,c:n%3?'#ffd2b0':'#ff5a6e'})}}
 if(t==IT.boom){iSfx('boom');O.sh=12;O.flash=26;for(let n=0;n<60;n++){const a=rnd(n*5.1)*6.283,s=1.5+rnd(n*2.3)*4;O.parts.push({x:160,y:80,vx:Math.cos(a)*s*1.6,vy:Math.sin(a)*s*.7,l:40+rnd(n)*40,c:n%4?'#ffe8d0':'#c9a0ff'})}}
 if(t==IT.boom+24)iSfx('shine');if(t==IT.sub)iSfx('chime');
 for(const p of O.parts){p.x+=p.vx;p.y+=p.vy;p.vx*=.95;p.vy=p.vy*.95+.04;p.l--}O.parts=O.parts.filter(p=>p.l>0);
 if(t>=IT.end)opEnd()}
// ---- drawing ----
const iease=k=>1-Math.pow(1-Math.min(1,Math.max(0,k)),3);
function iWordLayout(){g.font='600 30px '+FSERIF;const sp=5,ws=[...IWORD].map(c=>g.measureText(c).width),tot=ws.reduce((a,b)=>a+b,0)+sp*(IWORD.length-1);
 let x=160-tot/2;return ws.map(w=>{const c=x+w/2;x+=w+sp;return c})}
function drawOpening(){const O=OP;if(!O)return;const t=O.t;if(!O.xs)O.xs=iWordLayout();
 g.save();if(O.sh>.2)g.translate((rnd(t*1.7)-.5)*O.sh,(rnd(t*2.3)-.5)*O.sh);
 // the dark, warming from the middle once the word lands
 R(-10,-10,VW+20,VH+20,'#030106');const warm=iease((t-IT.boom)/120);
 glow(160,84,150+warm*40,'#3a0a2a',.5+warm*.4);glow(160,84,90,'#6a2a8a',.15+iease(t/150)*.2+warm*.25);
 // the veil: slow rings turning behind the word
 g.save();g.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const r=40+i*22+Math.sin(t/40+i)*3,a=Math.min(.14,t/900)*(1-i*.15);g.strokeStyle=`rgba(180,120,255,${a})`;g.lineWidth=.6;g.beginPath();g.ellipse(160,84,r*1.6,r*.45,Math.sin(t/200+i)*.15,0,7);g.stroke()}g.restore();
 // embers rising through it all
 for(let i=0;i<40;i++){const sp=.25+rnd(i*3.7)*.5,y=VH+10-((t*sp+rnd(i)*240)%(VH+30)),x=rnd(i*9.1)*VW+Math.sin(t/50+i)*8,a=Math.min(1,t/120)*(.25+rnd(i*5)*.5);
  g.fillStyle=i%5?`rgba(255,160,120,${a})`:`rgba(200,160,255,${a})`;g.fillRect(x,y,i%7?.6:1.1,i%7?.6:1.1)}
 // the line of light the letters land on
 if(t>=IT.line){const k=iease((t-IT.line)/70),w=k*130;g.save();g.globalCompositeOperation='lighter';R(160-w,89,w*2,.5,'#ffd8c8');glow(160,89.3,Math.max(1,w*.5),'#ff6a7a',.35);g.restore()}
 // the letters, slamming down one by one
 for(let i=0;i<IWORD.length;i++){const t0=IT.first+i*IT.step,k=(t-t0)/12;if(k<0)continue;const e=iease(k),sc=1+2.6*(1-e)*(1-e),a=Math.min(1,k*1.4),x=O.xs[i],y=84;
  g.save();g.translate(x,y);g.scale(sc,sc);g.globalAlpha=a;g.font='600 30px '+FSERIF;g.textAlign='center';
  const hot=Math.max(0,1-(t-t0-12)/30);if(k>=1&&hot>0){g.shadowColor='#ff3050';g.shadowBlur=14*hot+6}else if(k>=1){g.shadowColor='#ff3050';g.shadowBlur=6+warm*8}
  g.fillStyle='#000';g.fillText(IWORD[i],.8,.8);g.fillStyle=k<1?'#ffe6dc':(hot>0?mix('#fff7ea','#ffffff',hot):'#fff7ea');g.fillText(IWORD[i],0,0);g.restore();
  if(k>=1&&hot>0){g.save();g.globalCompositeOperation='lighter';glow(x,y-10,22*hot+4,'#ff6a7a',hot*.6);g.restore()}}
 // a shine sliding across the finished word
 const sk=(t-IT.boom-24)/40;if(sk>0&&sk<1){const sx=100+sk*130;g.save();g.beginPath();g.rect(sx,58,10,36);g.clip();g.globalCompositeOperation='lighter';g.globalAlpha=.8;
  g.font='600 30px '+FSERIF;g.textAlign='center';g.fillStyle='#ffffff';for(let i=0;i<IWORD.length;i++)g.fillText(IWORD[i],O.xs[i],84);g.restore();
  g.save();g.globalCompositeOperation='lighter';R(sx+2,58,2,36,'rgba(255,255,255,.35)');g.restore()}
 // REMASTERED drawing itself in underneath, with flourishes reaching out
 if(t>=IT.sub){const k=iease((t-IT.sub)/50),sp=14-k*10.5;g.save();g.globalAlpha=k;g.font='600 9px '+FSERIF;g.textAlign='center';
  const ws=[...ISUB].map(c=>g.measureText(c).width),tot=ws.reduce((a,b)=>a+b,0)+sp*(ISUB.length-1);let x=160-tot/2;
  for(let i=0;i<ISUB.length;i++){const c=x+ws[i]/2;x+=ws[i]+sp;const lk=iease((t-IT.sub-i*3)/18);g.globalAlpha=k*lk;g.fillStyle='#000';g.fillText(ISUB[i],c+.5,108+.5+(1-lk)*6);g.fillStyle='#e9b9a8';g.fillText(ISUB[i],c,108+(1-lk)*6)}
  g.globalAlpha=k;flourish(160,98,40+k*72,'#e8dcc4');flourish(160,114,20+k*46,'#8a6a7a');g.restore()}
 // sparks
 g.save();g.globalCompositeOperation='lighter';for(const p of O.parts){g.globalAlpha=Math.min(1,p.l/20);g.fillStyle=p.c;g.fillRect(p.x,p.y,1,1)}g.restore();
 g.restore();
 // the flash, a ring of light, and letterbox bars that open as it begins
 if(O.flash>0){R(0,0,VW,VH,`rgba(255,250,245,${O.flash/26*.85})`)}
 const rk=(t-IT.boom)/40;if(rk>0&&rk<1){g.save();g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(255,220,230,${1-rk})`;g.lineWidth=2*(1-rk)+.3;g.beginPath();g.ellipse(160,84,20+rk*220,6+rk*70,0,0,7);g.stroke();g.restore()}
 const bars=18*(1-iease(t/90))+10;R(0,0,VW,bars,'#000');R(0,VH-bars,VW,bars,'#000');
 if(t>40&&t<IT.end-30){g.globalAlpha=.45;txt(padOn?'PRESS ANY BUTTON TO SKIP':'PRESS ANY KEY TO SKIP',VW-8,VH-4,'#ffffff','right',3.2);g.globalAlpha=1}}
// ---- hooks ----
{const _st=step;step=function(k){if(state=='op'){_st({});opStep(k);return}_st(k)}}
{const _rn=render;render=function(){if(state=='op'){g.setTransform(SC,0,0,SC,0,0);drawOpening();if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}_rn()}}
{const _mn=menuInput;menuInput=function(k){
 if(state=='title'&&sub=='press'&&!OPSEEN&&Object.keys(k).some(x=>x.endsWith('P')&&k[x])){OPSEEN=true;sfx('select');opStart(()=>{state='title';sub='main';menuSel=0;songName='';playSong('title')});return}
 _mn(k)}}
// the console has sound from the start, so the intro plays straight away
{const _st=step;step=function(k){if(CONSOLE&&!OPSEEN&&state=='title'){OPSEEN=true;opStart(()=>{state='title';sub='main';menuSel=0;songName='';playSong('title')})}_st(k)}}
