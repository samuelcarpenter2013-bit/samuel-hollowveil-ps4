// ---------------- cutscenes: letterboxed, camera-driven little films ----------------
let CUT=null,CUTEXIT=false;
function playCut(steps,done,o={}){CUT={steps,i:0,t:0,done,act:[],lb:0,lbT:1,title:null,flash:0,skip:0,hide:o.hide!==false,cam:null,camK:.08,dark:0,portal:0,beam:0,cleanup:o.cleanup};state='cut';wheelOpen=false}
function cutStep(k){const C=CUT;if(!C){state='play';return}
 if(k.jump||k.ok||k.atk){C.skip++;if(C.skip>45){endCut();return}}else C.skip=Math.max(0,C.skip-3);
 const S=C.steps[C.i];if(!S){endCut();return}S.f&&S.f(C,C.t,C.t/Math.max(1,S.d-1));C.t++;if(C.t>=S.d){C.i++;C.t=0}
 C.lb=lerp(C.lb,C.lbT,.12);
 if(C.cam){const tx=clamp(C.cam[0]-VW/2,0,MW*T-VW),ty=clamp(C.cam[1]-VH*.56,0,MH*T-VH);cam.x=lerp(cam.x,tx,C.camK);cam.y=lerp(cam.y,ty,C.camK)}
 if(C.flash)C.flash--;partsUpdate()}
function endCut(){const C=CUT;if(!C)return;CUT=null;if(C.cleanup)C.cleanup();state='play';C.done&&C.done()}
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;

// ---- drawing ----
{const _dh=drawHero;drawHero=function(){if(state=='cut'&&CUT&&CUT.hide)return;_dh()}}
{const _dp=drawParts;drawParts=function(){if(CUT)drawActors();_dp()}}
function drawActors(){const C=CUT;
 if(C.portal>0){const p=C.portal,x=C.px,y=C.py-14;glow(x,y,34*p,'#c070ff',.8*p);g.strokeStyle=`rgba(216,144,255,${p})`;g.lineWidth=1.4;g.beginPath();g.ellipse(x,y,8*p,16*p,0,0,7);g.stroke();
  g.fillStyle=`rgba(30,8,50,${.85*p})`;g.beginPath();g.ellipse(x,y,6.5*p,14*p,0,0,7);g.fill();for(let i=0;i<8;i++){const a=tick/9+i*.785;R(x+Math.cos(a)*10*p-.5,y+Math.sin(a)*18*p-.5,1,1,'#e8c8ff')}}
 if(C.beam>0){const x=C.bx,b=C.beam;const gr=g.createLinearGradient(0,cam.y,0,C.by);gr.addColorStop(0,'rgba(255,250,230,0)');gr.addColorStop(1,`rgba(255,250,230,${.7*b})`);g.fillStyle=gr;g.fillRect(x-10*b,cam.y,20*b,C.by-cam.y);glow(x,C.by-10,40*b,'#fff4d0',b)}
 for(const a of C.act){if(a.hidden)continue;if(a.draw){a.draw(a);continue}if(a.glow)glow(a.x,a.y-10,a.gr||22,a.glow,a.ga??.6);
  g.save();g.translate(a.x,a.y);if(a.rot)g.rotate(a.rot);drawSpr(a.spr,a.pose,a.i||0,0,0,a.face||1,{a:a.a??1,mode:a.mode||'',sx:a.sx||1,sy:a.sy||1});g.restore()}}
function drawCut(){const C=CUT;if(!C)return;
 const h=Math.round(20*C.lb*SC)/SC;R(0,0,VW,h,'#000');R(0,VH-h,VW,h,'#000');
 if(C.title){const T=C.title,a=T.a;g.globalAlpha=a;serif(T.n,VW/2,66,7,'#c9b8a0','center',true);g.save();g.shadowColor='#ff3050';g.shadowBlur=12;serif(T.t,VW/2,88,16,'#fff7ea');g.restore();
  g.strokeStyle='#e8dcc488';g.lineWidth=.5;const w=90*a;g.beginPath();g.moveTo(VW/2-w,96);g.lineTo(VW/2+w,96);g.stroke();serif(T.s,VW/2,108,7,'#d8c8b8','center',true);g.globalAlpha=1}
 if(C.cap){g.globalAlpha=C.cap.a;serif(C.cap.s,VW/2,VH-27,10,'#efe6d8','center',true);g.globalAlpha=1}
 const hint=padOn?'HOLD ✕ TO SKIP':'HOLD SPACE TO SKIP';txt(hint,VW-8,VH-6,'rgba(220,210,230,.55)','right',3.6);
 if(C.skip>0){g.strokeStyle='#fff7ea';g.lineWidth=1;g.beginPath();g.arc(VW-8-g.measureText(hint).width-8,VH-7.5,3.5,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,C.skip/45));g.stroke()}}

// ---- who appears in a cutscene: the party ----
function partyActors(fy,x0){const L=PL.length?PL:[{spr:HSPR}];return L.map((P,k)=>({spr:P.spr||HSPR,pose:'idle',x:x0+[0,-16,16,-32][k],y:fy,face:1,a:0}))}
function raven(x,y){return {spr:'raven',pose:'fly',x,y,face:-1,a:1,i:0}}
function titleOf(cd){return cd.bonus?{n:cd.side?'A NEW REGION':'A BONUS TRIAL',t:cd.title,s:cd.sub}:{n:'CHAPTER '+cd.num,t:cd.title,s:cd.sub}}
function titleStep(cd,d=120){return {d,f:(C,t)=>{C.title=C.title||Object.assign(titleOf(cd),{a:0});C.title.a=Math.min(1,t/20,(d-t)/20)}}}

// the first awakening: a sealed sarcophagus cracks open
function cutAwaken(){const hx=me.x,fy=me.y+me.hh,cof={x:hx,y:fy,lid:0,lidY:0,lidR:0,crack:0,sh:0,draw(a){const s=a.sh?(rnd(tick)-.5)*a.sh:0,X=a.x+s,Y=a.y;
   R(X-18,Y-12,36,12,'#3a3646');R(X-18,Y-12,36,1.5,'#5a566a');R(X-16,Y-9,32,1,'#2a2636');for(let i=0;i<4;i++)R(X-14+i*9,Y-6,5,4,'#2e2a3a');
   if(a.crack>0){g.globalAlpha=a.crack;g.strokeStyle='#bffcff';g.lineWidth=.8;g.beginPath();g.moveTo(X-10,Y-12);g.lineTo(X-6,Y-8);g.lineTo(X-2,Y-11);g.lineTo(X+4,Y-7);g.lineTo(X+9,Y-12);g.stroke();glow(X,Y-12,26*a.crack,'#7ff6ff',a.crack*.8);g.globalAlpha=1}
   g.save();g.translate(X+a.lid,Y-12-a.lidY);g.rotate(a.lidR);R(-19,-4,38,4,'#4a4658');R(-19,-4,38,1,'#6a6678');R(-3,-3.5,6,2.5,'#2a2636');R(-.5,-6,1,4,'#8a8698');R(-2.5,-5,5,1,'#8a8698');g.restore()}};
 const hero=partyActors(fy-12,hx);const rv=raven(hx+170,fy-90);rv.hidden=true;
 return [
  {d:1,f:C=>{C.cam=[hx,fy-24];C.camK=1;C.dark=1;C.act=[cof,...hero,rv];C.hide=true}},
  {d:70,f:(C,t,k)=>{C.camK=.1;C.dark=1-k*.55;if(t==30){C.cap={s:'Three hundred years in the dark.',a:0}}if(C.cap)C.cap.a=Math.min(1,(t-30)/15)}},
  {d:56,f:(C,t,k)=>{cof.sh=2+k*2;cof.crack=k;if(t%14==0){shake=Math.max(shake,8);sfx('crumble')}if(C.cap)C.cap.a=Math.max(0,1-t/12)}},
  {d:28,f:(C,t,k)=>{if(t==0){sfx('shard');shake=14;C.flash=8}cof.sh=0;cof.lid=ease(k)*30;cof.lidR=k*.25;C.dark=.45-k*.3}},
  {d:16,f:(C,t,k)=>{cof.lidY=-k*k*14;cof.lidR=.25+k*.7;if(t==15){sfx('slam');shake=16;burst(hx+34,fy-2,'#9a92b8',18,1.6,30,.05,false,2)}}},
  {d:54,f:(C,t,k)=>{for(const h of hero){h.a=Math.min(1,k*1.6);h.y=fy-4-ease(k)*8;h.pose=k<.7?'veil':'idle';h.glow='#7ff6ff';h.ga=.7*(1-k)}C.dark=Math.max(0,.15-k*.15);cof.crack=1-k;
   if(t%3==0)parts.push({x:hx+(rnd(tick)-.5)*20,y:fy-6,vx:0,vy:-1.2,g:0,t:30,m:30,c:'#bffcff',glow:true,s:1.4});if(t==0)sfx('veil')}},
  {d:44,f:(C,t,k)=>{rv.hidden=false;rv.x=lerp(hx+170,hx+30,ease(k));rv.y=lerp(fy-90,fy-30,ease(k));rv.i=(tick>>2)%4;if(t==0)sfx('swoop')}},
  {d:26,f:(C,t,k)=>{for(const h of hero){h.y=lerp(fy-12,fy,ease(k));h.pose=k<.5?'fall':'idle';h.glow=null}if(t==25){dust(hx,fy,6);sfx('land')}}},
  titleStep(CD),
  {d:16,f:C=>{C.lbT=0;C.title=null}}]}

// arriving anywhere else: the camera looks ahead, then a portal opens and the party steps out
function cutArrive(){const hx=me.x,fy=me.y+me.hh,hero=partyActors(fy,hx),ahead=Math.min(hx+230,MW*T-VW/2);
 return [
  {d:1,f:C=>{C.cam=[ahead,me.y-10];C.camK=1;C.act=hero;C.px=hx;C.py=fy}},
  {d:84,f:(C,t,k)=>{C.camK=.03+.05*k;C.cam=[lerp(ahead,hx,ease(k)),me.y]}},
  {d:34,f:(C,t,k)=>{C.portal=ease(k);if(t%2==0){const a=rnd(tick)*6.28;parts.push({x:hx+Math.cos(a)*22,y:fy-14+Math.sin(a)*22,vx:-Math.cos(a)*1.2,vy:-Math.sin(a)*1.2,g:0,t:18,m:18,c:'#1a1020',s:2})}if(t==0)sfx('tele')}},
  {d:34,f:(C,t,k)=>{for(const h of hero){h.a=Math.min(1,k*2);h.pose=k<.6?'veil':'idle';h.glow='#c070ff';h.ga=.6*(1-k)}if(t==0){burst(hx,fy-12,'#d890ff',24,2,28,0,true);sfx('veil')}}},
  {d:20,f:(C,t,k)=>{C.portal=1-k;for(const h of hero)h.glow=null}},
  titleStep(CD,110),
  {d:16,f:C=>{C.lbT=0;C.title=null}}]}
function introCut(){return CH==0&&!CD.bonus?cutAwaken():cutArrive()}

// a guardian's entrance
function cutBoss(b){const y0=b.y,x=b.x;let f=[];
 const look={d:1,f:C=>{C.cam=[x,y0];C.camK=.06;C.hide=false}};
 const ai=b.k.ai||b.id;
 if(ai=='warden')f=[look,{d:1,f:()=>{b.y=y0-170}},
  {d:46,f:(C,t)=>{if(t%10==0)sfx('chain')}},
  {d:20,f:(C,t,k)=>{b.y=y0-170+170*k*k;if(t==19){b.y=y0;slamFx(x,y0+b.hh,true);shake=24;C.flash=4}}},
  {d:44,f:(C,t)=>{if(t==10){sfx('roar');C.flash=6;burst(x,y0-10,'#ffd27a',26,2.4,30,0,true)}}}];
 else if(ai=='colossus')f=[look,{d:1,f:()=>{b.y=y0+60;b.ghost=.9}},
  {d:80,f:(C,t,k)=>{b.y=y0+60-60*ease(k);b.ghost=.9*(1-k);shake=Math.max(shake,4);if(t%6==0)burst(x+(rnd(t)-.5)*60,y0+b.hh-4,'#ff8a3a',8,2.4,30,.08,true);if(t%20==0)sfx('crumble')}},
  {d:40,f:(C,t)=>{b.ghost=0;if(t==4){sfx('roar');C.flash=6;shake=20}}}];
 else f=[look,{d:1,f:()=>{b.y=y0-120;b.ghost=1}},
  {d:90,f:(C,t,k)=>{b.y=y0-120+120*ease(k);b.ghost=1-k;if(t%28==0){C.flash=7;sfx('tele')}if(t%3==0)parts.push({x:x+(rnd(tick)-.5)*30,y:b.y+(rnd(tick+1)-.5)*40,vx:0,vy:-.6,g:0,t:24,m:24,c:'#ff3a5a',glow:true,s:1.4})}},
  {d:36,f:(C,t)=>{b.ghost=0;if(t==6){sfx('roar');C.flash=8;shake=16}}}];
 f.push({d:10,f:C=>{C.lbT=0}});return f}
{const _sa=startArena;startArena=function(a){_sa(a);if(a.boss&&boss&&boss.intro&&state=='story'){const sc=script,th=storyThen,b=boss,y0=b.y;
 playCut(cutBoss(b),()=>{b.y=y0;b.ghost=0;talk(sc,th)},{hide:false,cleanup:()=>{b.y=y0;b.ghost=0}})}}}

// stepping through the gate at a chapter's end
function cutExit(){const fy=me.y+me.hh,x0=me.x,gx=exitPos?exitPos.x:x0+40,hero=partyActors(fy,x0).map(h=>(h.a=1,h));
 return [
  {d:1,f:C=>{C.cam=[(x0+gx)/2,me.y];C.camK=.08;C.act=hero;C.bx=gx;C.by=fy;hero.forEach(h=>h.x0=h.x)}},
  {d:Math.min(70,Math.max(20,Math.abs(gx-x0)*1.4)),f:(C,t,k)=>{for(const [j,h] of hero.entries()){h.x=lerp(h.x0,gx-j*10*(sgn(gx-x0)||1),ease(k));h.pose='run';h.i=(tick>>2)%8;h.face=sgn(gx-x0)||1}}},
  {d:40,f:(C,t,k)=>{C.beam=ease(k);for(const h of hero){h.pose='idle';h.mode='flash';h.a=1-k*.6}if(t==0)sfx('shard')}},
  {d:30,f:(C,t,k)=>{for(const h of hero){h.a=.4*(1-k);h.y=fy-k*30}C.flash=Math.max(C.flash,Math.round(12*k));if(t==29)C.flash=12}}]}
{const _nc=nextChapter;nextChapter=function(){if(CUTEXIT||state=='cut')return;CUTEXIT=true;playCut(cutExit(),()=>{CUTEXIT=false;_nc()})}}
{const _ds=drawScene;drawScene=function(){_ds();const C=CUT;if(!C||state!='cut')return;if(C.dark>0)R(0,0,VW,VH,`rgba(0,0,0,${C.dark})`);if(C.flash)R(0,0,VW,VH,`rgba(255,250,240,${C.flash/12})`)}}
