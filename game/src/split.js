// ---------------- split screen: every player gets their own view of the same level ----------------
if(OPT.split===undefined)OPT.split=0;
const splitOn=()=>OPT.split&&MP()&&(state=='play'||state=='mod');
function camFor(P,snap){const b=P.ent?(P.host||P.ent):me;let x0=0,x1=MW*T-VW,y0=0,y1=MH*T-VH;
 if(camB){x0=Math.max(x0,camB[0]);x1=Math.min(x1,camB[1]-VW);if(x1<x0)x0=x1=(camB[0]+camB[1]-VW)/2}
 const tx=clamp(b.x+(b.face||1)*20-VW/2,x0,x1),ty=clamp(b.y-VH*.5,y0,y1);P.cam=P.cam||{x:tx,y:ty};
 if(snap){P.cam.x=tx;P.cam.y=ty}else{P.cam.x=lerp(P.cam.x,tx,.12);P.cam.y=lerp(P.cam.y,ty,.12)}}
{const _up=update;update=function(k){_up(k);if(MP())for(const P of PL)camFor(P,false)}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);for(const P of PL)if(P.ent)camFor(P,true)}}

function viewRects(n){if(n==2)return [[0,0,VW,VH/2,'crop'],[0,VH/2,VW,VH/2,'crop']];return [[0,0,VW/2,VH/2,'half'],[VW/2,0,VW/2,VH/2,'half'],[0,VH/2,VW/2,VH/2,'half'],[VW/2,VH/2,VW/2,VH/2,'half']]}
{const _r=render;render=function(){if(!splitOn())return _r();
 const saved={x:cam.x,y:cam.y},n=PL.length,rects=viewRects(n);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,cvs.width,cvs.height);
 // each view is drawn straight into its own part of the screen: scaled to half for quarters, clipped to a band for two
 PL.forEach((P,i)=>{if(!P.cam)camFor(P,true);const [x,y,w,h,mode]=rects[i],b=bodyOf(P);
  g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(x*SC,y*SC,w*SC,h*SC);g.clip();
  if(mode=='crop'){const sy=clamp(b.y-P.cam.y-h/2,0,VH-h);g.setTransform(SC,0,0,SC,x*SC,(y-sy)*SC)}else g.setTransform(SC/2,0,0,SC/2,x*SC,y*SC);
  withP(P,()=>{cam.x=P.cam.x;cam.y=P.cam.y;g.imageSmoothingEnabled=false;drawScene()});g.restore()});
 cam.x=saved.x;cam.y=saved.y;
 g.imageSmoothingEnabled=false;g.setTransform(SC,0,0,SC,0,0);
 if(n==3)drawOverview(...rects[3]);
 // dividers and each player's own HUD
 g.fillStyle='rgba(201,164,106,.7)';if(n==2)g.fillRect(0,VH/2-.4,VW,.8);else{g.fillRect(VW/2-.4,0,.8,VH);g.fillRect(0,VH/2-.4,VW,.8)}
 PL.forEach((P,i)=>miniHUD(P,rects[i]));
 splitOverlay();if(state=='mod')drawMod();if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`)}}
// the spare quarter with three players: a map of everyone
function drawOverview(x,y,w,h){R(x,y,w,h,'#07060c');if(!mapImg)mapImg=buildMapImg();const s=Math.min((w-10)/MW,(h-22)/MH),ox=x+(w-MW*s)/2,oy=y+14+(h-14-MH*s)/2;
 g.imageSmoothingEnabled=true;g.drawImage(mapImg,ox,oy,MW*s,MH*s);g.imageSmoothingEnabled=false;serif(CD.title,x+w/2,y+9,5.5,'#e9d9c0');
 for(const P of PL){const b=bodyOf(P);g.fillStyle=PCOL[P.i];g.beginPath();g.arc(ox+b.x/T*s,oy+b.y/T*s,2.2+Math.sin(tick/6),0,7);g.fill()}
 if(exitPos){const ex=ox+exitPos.x/T*s,ey=oy+exitPos.y/T*s;R(ex-1.5,ey-1.5,3,3,'#ffd27a')}}
function miniHeart(x,y,r,f){g.fillStyle='#0a0612';heartPath(x,y,r+1);g.fill();g.save();heartPath(x,y,r);g.clip();R(x-r-1,y-r-1,r*2+2,r*2+2,'#141026');R(x-r-1,y+r-f*r*1.9,r*2+2,r*2,'#2a9fc0');g.restore();g.strokeStyle='#d8d4ee';g.lineWidth=.5;heartPath(x,y,r);g.stroke()}
function miniHUD(P,[x,y,w,h]){const e=P.ent;if(!e)return;const half=w<VW;
 R(x+2,y+2,half?74:96,15,'rgba(6,3,10,.62)');R(x+2,y+2,1.2,15,PCOL[P.i]);miniHeart(x+10,y+9.5,4.6,e.mana/99);
 txt('P'+(P.i+1)+'  '+P.ch.name,x+18,y+7.5,PCOL[P.i],'left',3.4);
 if(P.down)txt('DOWN  —  GET CLOSE',x+18,y+14,'#ff9aa8','left',3);
 else for(let k=0;k<e.maxHp;k++){const hx=x+19.5+k*4.4,hy=y+13;g.fillStyle=k<e.hp?'#f4f2ff':'#3a3450';g.beginPath();g.moveTo(hx,hy-2);g.lineTo(hx+1.5,hy);g.lineTo(hx,hy+2);g.lineTo(hx-1.5,hy);g.fill()}
 const F=P===CUR?CX.form:P.form;sigil(F,x+(half?70:92),y+9.5,.42);
 const hv=P===CUR?host:P.host,vl=P===CUR?veil:P.veil;if(hv)txt('DISGUISED',x+4,y+h-3,'#d8c8ff','left',3);else if(vl)txt('VEILED',x+4,y+h-3,'#c9a0ff','left',3)}
function splitOverlay(){
 if(boss&&!boss.intro&&!boss.dead){const w=200,x=VW/2-w/2,y=VH-9;R(x-1,y-1,w+2,5,'#0a0612');R(x,y,w,3,'#2a0a14');R(x,y,w*boss.hp/boss.max,3,boss.phase==2?'#d04aff':'#e0344e');serif(boss.name,VW/2,y-2.5,5.5,'#f3ead8')}
 if(toastT){g.globalAlpha=Math.min(1,toastT/20);const w=Math.min(300,toast.length*3.6+20);R(VW/2-w/2,VH/2-6,w,11,'rgba(5,3,10,.8)');txt(toast,VW/2,VH/2+1.5,'#f4eeff','center',5);g.globalAlpha=1}
 drawCard();if(wheelOpen)drawWheel();
 if(deadT){const a=Math.min(1,deadT/60);R(0,0,VW,VH,`rgba(0,0,0,${a*.7})`);g.globalAlpha=a;serif('YOU ALL FELL',VW/2,VH/2,16,'#efe6d8');g.globalAlpha=1}}
// everyone uncovers the map as they explore, and the overview keeps up
{const _rt=revealTick;revealTick=function(){_rt();if(MP()&&revT%4==0)for(const P of PL)if(P!==CUR&&P.ent)withP(P,reveal)}}
{const _ov=drawOverview;drawOverview=function(...a){if(tick%45==0)mapImg=null;_ov(...a)}}
