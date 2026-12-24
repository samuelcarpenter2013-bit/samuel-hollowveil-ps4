// ===== GRAPHICS: HIGH / STANDARD (Settings) =====
// HIGH adds light shafts, drifting motes and embers, torch sparks, glinting water and a foreground mist.
// It's the default on computers; the PS4 starts on STANDARD to keep its frame rate, and either can be changed.
if(OPT.gfx===undefined)OPT.gfx=CONSOLE?0:1;
const GFXHI=()=>OPT.gfx==1;
// pre-drawn layers, made once per theme, so the effects cost a straight copy each frame
function shaftLayer(){const k='shaft'+CD.theme;if(ART[k])return ART[k];const th=TH,[c,x]=cv(WVW,WVH);
 for(let i=0;i<4;i++){const x0=40+i*120+rnd(i*5)*40,w=22+rnd(i*9)*26,sk=90+rnd(i*3)*40,gr=x.createLinearGradient(0,0,0,WVH);
  gr.addColorStop(0,(th.moon||'#ffffff')+'2a');gr.addColorStop(.55,(th.moon||'#ffffff')+'10');gr.addColorStop(1,(th.moon||'#ffffff')+'00');
  x.fillStyle=gr;x.beginPath();x.moveTo(x0,0);x.lineTo(x0+w,0);x.lineTo(x0+w+sk,WVH);x.lineTo(x0+sk-w*.4,WVH);x.closePath();x.fill()}
 return ART[k]=c}
function mistLayer(){const k='mist'+CD.theme;if(ART[k])return ART[k];const th=TH,[c,x]=cv(WVW,44);
 for(let i=0;i<14;i++){const cx=rnd(i*7)*WVW,cy=26+rnd(i*3)*14,r=30+rnd(i*11)*36,gr=x.createRadialGradient(cx,cy,2,cx,cy,r);gr.addColorStop(0,(th.dust||'#a0a0c0')+'30');gr.addColorStop(1,(th.dust||'#a0a0c0')+'00');x.fillStyle=gr;
  for(const o of [-WVW,0,WVW]){x.save();x.translate(o,0);x.fillRect(cx-r,cy-r,r*2,r*2);x.restore()}}
 return ART[k]=c}
function moteDot(col){const k='mote'+col;if(ART[k])return ART[k];const [c,x]=cv(7,7),gr=x.createRadialGradient(3.5,3.5,0,3.5,3.5,3.5);gr.addColorStop(0,col+'ff');gr.addColorStop(.4,col+'88');gr.addColorStop(1,col+'00');x.fillStyle=gr;x.fillRect(0,0,7,7);return ART[k]=c}
const MOTES=[];for(let i=0;i<46;i++)MOTES.push({x:rnd(i*13)*WVW,y:rnd(i*29)*WVH,vx:(rnd(i*5)-.5)*.25,vy:-.08-rnd(i*7)*.22,ph:rnd(i)*6.28,big:i%5==0});
function drawHighFx(){const th=TH,cx=wpx(cam.x),cy=wpx(cam.y);
 // light shafts, slowly breathing, drifting a little with the camera
 const sh=shaftLayer(),so=Math.round(((cx*.05)%WVW+WVW)%WVW);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.26+.1*Math.sin(tick/110);g.drawImage(sh,-so,0,WVW,WVH);g.drawImage(sh,WVW-so,0,WVW,WVH);g.restore();
 // motes: embers in the foundry and spire, dust and specks elsewhere
 const hot=th.weather=='embers'||th.weather=='redash',col=hot?'#ffb347':(th.moon||'#e0e0ff');
 g.save();g.globalCompositeOperation='lighter';for(const m of MOTES){m.x+=m.vx+Math.sin(tick/60+m.ph)*.12;m.y+=m.vy*(hot?2:1);if(m.y<-6){m.y=WVH+4;m.x=rnd(tick+m.ph*99)*WVW}if(m.x<-6)m.x+=WVW+12;if(m.x>WVW+6)m.x-=WVW+12;
  const a=.45+.4*Math.sin(tick/25+m.ph*5),X=Math.round(((m.x-cx*.3)%(WVW+12)+WVW+12)%(WVW+12))-6,Y=Math.round(m.y);g.globalAlpha=a;if(m.big)g.drawImage(moteDot(col),X-3,Y-3);else{g.fillStyle=col;g.fillRect(X,Y,1,1)}}g.restore();
 // foreground mist along the bottom, moving faster than the world
 const ms=mistLayer(),mo=Math.round(((cx*1.25+tick*.15)%WVW+WVW)%WVW);g.globalAlpha=.45;g.drawImage(ms,-mo,WVH-44);g.drawImage(ms,WVW-mo,WVH-44);g.globalAlpha=1}
{const _dw=drawWeather;drawWeather=function(){_dw();if(GFXHI())drawHighFx()}}
// glints running along the surface of water, lava and the Veil
{const _dl=drawLiquids;drawLiquids=function(cx,cy){_dl(cx,cy);if(!GFXHI())return;const x0=Math.floor(cx/T),x1=x0+Math.ceil(VW/T)+1,y0=Math.floor(cy/T),y1=y0+Math.ceil(VH/T)+1,lq=TH.liquid,c=lq=='lava'?'#fff0a0':lq=='veil'?'#c8ffff':'#d8ecff';
 for(let ty=Math.max(0,y0);ty<Math.min(MH,y1);ty++)for(let tx=Math.max(0,x0);tx<=Math.min(MW-1,x1);tx++){if(tileAt(tx,ty)!='~'||tileAt(tx,ty-1)=='~')continue;
  for(let q=0;q<2;q++){const ph=(tick*.6+rnd(tx*7+q)*200)%200;if(ph>16)continue;g.globalAlpha=1-Math.abs(ph-8)/8;R(tx*T+Math.floor(rnd(tx*3+q)*12),ty*T+1+q,ph<8?3:2,1,c)}}g.globalAlpha=1}}
// sparks rising off torches and shrine candles
{const _up=update;update=function(k){_up(k);if(!GFXHI()||tick%5)return;for(const o of [...torches,...shrines.filter(s=>s.lit)]){if(Math.abs(o.x-cam.x-VW/2)>VW/2+20||Math.abs(o.y-cam.y-VH/2)>VH/2+20)continue;
 parts.push({x:o.x+(rnd(tick+o.x)-.5)*4,y:o.y-6,vx:(rnd(tick*3+o.y)-.5)*.5,vy:-.5-rnd(tick+o.x*3)*.6,g:-.004,t:34,m:34,c:'#ffb347',glow:true,s:1})}}}
