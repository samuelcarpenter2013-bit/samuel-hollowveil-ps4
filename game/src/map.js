// ---------------- exploration memory + world map ----------------
let seen=null,mapTab=0,mapT=0,mapImg=null,worldImg=null,revT=0;
const MAPKEY='hollowveil-map';
function loadSeen(i){seen=new Uint8Array(MW*MH);try{const all=JSON.parse(localStorage.getItem(MAPKEY)||'{}'),s=all[i];
 if(s){const b=atob(s);for(let k=0;k<seen.length;k++)seen[k]=(b.charCodeAt(k>>3)>>(k&7))&1}}catch(e){}reveal()}
function saveSeen(){if(!seen||!CD)return;try{const a=new Uint8Array(Math.ceil(seen.length/8));for(let k=0;k<seen.length;k++)if(seen[k])a[k>>3]|=1<<(k&7);
 let s='';for(const v of a)s+=String.fromCharCode(v);const all=JSON.parse(localStorage.getItem(MAPKEY)||'{}');all[CH]=btoa(s);localStorage.setItem(MAPKEY,JSON.stringify(all))}catch(e){}}
function clearSeen(){try{localStorage.removeItem(MAPKEY)}catch(e){}}
// reveal what the hero can see (a screen-sized oval around him)
function reveal(){if(!seen||!me)return;const cx=me.x/T,cy=me.y/T,rx=12,ry=8;
 for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){if(x<0||y<0||x>=MW||y>=MH)continue;const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)seen[y*MW+x]=1}}
function revealTick(){if(++revT%4==0)reveal();if(revT%600==0)saveSeen()}
const isSolidCh=c=>c=='#'||c=='x';
const seenAt=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&seen[y*MW+x];

// ---- area map: cached at 8 real pixels per tile ----
function buildMapImg(){const k=8,[c,x]=cv(MW*k,MH*k);
 const rock=mix(TH.stone,'#000000',.35),edge=mix(TH.top,'#ffffff',.3),open=mix(mix(TH.sky[2],TH.stone,.5),'#000000',.25),
  liq=TH.liquid=='lava'?'#ff7a30':TH.liquid=='veil'?'#8a6cff':'#3f8fe0';
 const F=(px,py,w,h,col)=>{x.fillStyle=col;x.fillRect(px,py,w,h)};
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(!seenAt(tx,ty))continue;const ch=map[ty][tx],X=tx*k,Y=ty*k;
  if(isSolidCh(ch)){F(X,Y,k,k,rock);
   // inner grain so stone reads as masonry, not a flat fill
   if((tx*7+ty*13)%5==0)F(X+2,Y+3,3,1,mix(rock,'#ffffff',.08));
   const op=(a,b)=>!isSolidCh(tileAt(a,b))&&seenAt(a,b);
   if(op(tx,ty-1))F(X,Y,k,2,edge);if(op(tx,ty+1))F(X,Y+k-1,k,1,mix(edge,'#000000',.4));
   if(op(tx-1,ty))F(X,Y,1.5,k,mix(edge,'#000000',.2));if(op(tx+1,ty))F(X+k-1.5,Y,1.5,k,mix(edge,'#000000',.2));
   if(ch=='x'){x.strokeStyle='#120c10';x.lineWidth=1;x.beginPath();x.moveTo(X+1,Y+2);x.lineTo(X+4,Y+5);x.lineTo(X+3,Y+7);x.moveTo(X+4,Y+5);x.lineTo(X+7,Y+4);x.stroke()}}
  else{F(X,Y,k,k,open);
   if(ch=='=')F(X,Y,k,2,'#c9a46a');
   else if(ch=='^'){x.fillStyle='#ff4a5a';x.beginPath();for(let i=0;i<2;i++){x.moveTo(X+i*4,Y+k);x.lineTo(X+i*4+2,Y+k-5);x.lineTo(X+i*4+4,Y+k)}x.fill()}
   else if(ch=='~'){F(X,Y+1,k,k-1,liq);if((tx+ty)%2==0)F(X+1,Y+1,4,1,mix(liq,'#ffffff',.5))}
   else if(ch=='|'){F(X+2,Y,4,k,gates.has(tx+','+ty)?'#b48cff':'#4a3e60')}}}
 return c}

// ---- small icons, drawn in screen units ----
function icoCandle(x,y,lit){R(x-3,y+2.5,6,1,lit?'#c9a46a':'#5a5468');R(x-1.5,y-1,3,3.5,lit?'#efe6d8':'#8a8498');if(lit){g.globalAlpha=.3+.15*Math.sin(tick/6);g.fillStyle='#ffb347';g.beginPath();g.arc(x,y-3,3.2,0,7);g.fill();g.globalAlpha=1;g.fillStyle='#ffd27a';g.beginPath();g.moveTo(x,y-5.5);g.quadraticCurveTo(x+1.5,y-2,x,y-1.5);g.quadraticCurveTo(x-1.5,y-2,x,y-5.5);g.fill()}else{g.strokeStyle='#8a8498';g.lineWidth=.4;g.beginPath();g.moveTo(x,y-5);g.quadraticCurveTo(x+1.3,y-2.2,x,y-1.6);g.quadraticCurveTo(x-1.3,y-2.2,x,y-5);g.stroke()}}
function icoStone(x,y){g.fillStyle='#9fb4ff';g.beginPath();g.moveTo(x,y-3);g.lineTo(x+2,y);g.lineTo(x,y+3);g.lineTo(x-2,y);g.fill();R(x-.5,y-1,1,1,'#ffffff')}
function icoCrown(x,y,col){g.fillStyle=col;g.beginPath();g.moveTo(x-4,y+2);g.lineTo(x-4,y-2);g.lineTo(x-2,y);g.lineTo(x,y-3.5);g.lineTo(x+2,y);g.lineTo(x+4,y-2);g.lineTo(x+4,y+2);g.fill();R(x-4,y+2.5,8,1,col)}
function icoSwords(x,y,col){g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(x-3,y-3);g.lineTo(x+3,y+3);g.moveTo(x+3,y-3);g.lineTo(x-3,y+3);g.stroke();R(x-3.5,y+1.5,2,.8,col);R(x+1.5,y+1.5,2,.8,col)}
function icoDoor(x,y){g.fillStyle='#ffd27a';g.beginPath();g.moveTo(x-3,y+3);g.lineTo(x-3,y-1);g.arc(x,y-1,3,Math.PI,0);g.lineTo(x+3,y+3);g.fill();R(x-1.5,y-1,3,4,'#2a1a10')}
function icoShard(x,y){g.globalAlpha=.6+.4*Math.sin(tick/5);g.fillStyle='#ffe08a';g.beginPath();g.moveTo(x,y-3.5);g.lineTo(x+1.5,y);g.lineTo(x,y+3.5);g.lineTo(x-1.5,y);g.fill();g.globalAlpha=1}
function icoHero(x,y){const p=1+.5*Math.sin(tick/5);g.strokeStyle='rgba(127,246,255,.7)';g.lineWidth=.6;g.beginPath();g.arc(x,y,3.5+p,0,7);g.stroke();
 R(x-1.5,y-1.5,3,3,host?'#c9a0ff':'#7ff6ff');R(x-.5,y-.5,1,1,'#ffffff');g.fillStyle='#ffffff';g.beginPath();const f=me.face||1;g.moveTo(x+f*3,y-1.5);g.lineTo(x+f*5,y);g.lineTo(x+f*3,y+1.5);g.fill()}

function frameBox(x,y,w,h){R(x-3,y-3,w+6,h+6,'#0b0810');g.strokeStyle='#8a6a3a';g.lineWidth=.8;g.strokeRect(x-2,y-2,w+4,h+4);g.strokeStyle='#c9a46a';g.lineWidth=.4;g.strokeRect(x-.8,y-.8,w+1.6,h+1.6);
 for(const [cx,cy] of [[x-2,y-2],[x+w+2,y-2],[x-2,y+h+2],[x+w+2,y+h+2]]){g.fillStyle='#e8c87a';g.beginPath();g.moveTo(cx,cy-2.5);g.lineTo(cx+2.5,cy);g.lineTo(cx,cy+2.5);g.lineTo(cx-2.5,cy);g.fill()}}
function hatch(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();R(x,y,w,h,'#0d0a14');g.strokeStyle='rgba(120,100,150,.10)';g.lineWidth=.5;g.beginPath();for(let i=-h;i<w;i+=4){g.moveTo(x+i,y+h);g.lineTo(x+i+h,y)}g.stroke();g.restore()}
function compass(x,y){g.save();g.translate(x,y);g.rotate(Math.sin(tick/90)*.05);g.fillStyle='#c9a46a';for(let i=0;i<4;i++){g.beginPath();g.moveTo(0,-7);g.lineTo(1.6,0);g.lineTo(-1.6,0);g.fill();g.rotate(Math.PI/2)}
 g.fillStyle='#ff6a7a';g.beginPath();g.moveTo(0,-7);g.lineTo(1.6,0);g.lineTo(-1.6,0);g.fill();g.restore();txt('N',x,y-9,'#e8dcc4','center',3.5)}

function mapTabs(){const L=['AREA','WORLD'];L.forEach((s,i)=>{const on=i==mapTab,x=VW/2+(i?34:-34);serif(s,x,13,on?9:7.5,on?'#fff7ea':'#8a8098');if(on){R(x-14,16,28,.6,'#c9a46a')}});
 }

function drawAreaMap(){if(!mapImg)mapImg=buildMapImg();
 serif('CHAPTER '+CD.num+'  ·  '+CD.title,VW/2,28,7.5,'#e9d9c0');compass(VW-18,22);
 const PX=12,PY=36,PW=VW-24,PH=112;frameBox(PX,PY,PW,PH);hatch(PX,PY,PW,PH);
 const s=Math.min((PW-8)/MW,(PH-8)/MH),w=MW*s,h=MH*s,ox=PX+(PW-w)/2,oy=PY+(PH-h)/2;
 g.imageSmoothingEnabled=true;g.drawImage(mapImg,ox,oy,w,h);g.imageSmoothingEnabled=false;
 const P=(wx,wy)=>[ox+wx/T*s,oy+wy/T*s],vis=(wx,wy)=>seenAt(Math.floor(wx/T),Math.floor(wy/T));
 // arenas
 for(const a of arenas){const cx=(a.x0+a.x1+1)/2*T,cy=(a.top+a.bot)/2*T;if(!vis(cx,cy)&&!vis(a.x0*T+24,(a.bot-1)*T))continue;const [x,y]=P(cx,cy),done=a.state=='done';
  if(a.boss){icoCrown(x,y,done?'#6a6478':'#ff5a6a');if(!done){g.globalAlpha=.25+.2*Math.sin(tick/8);g.strokeStyle='#ff5a6a';g.lineWidth=.5;g.beginPath();g.arc(x,y,7,0,7);g.stroke();g.globalAlpha=1}}
  else icoSwords(x,y,done?'#6a6478':'#ffb070')}
 for(const o of stones)if(vis(o.x,o.y)){const [x,y]=P(o.x,o.y);icoStone(x,y)}
 for(const o of shrines)if(vis(o.x,o.y)){const [x,y]=P(o.x,o.y);icoCandle(x,y,o.lit)}
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)if(map[ty][tx]=='*'&&seenAt(tx,ty)){const [x,y]=P(tx*T+8,ty*T+8);icoShard(x,y)}
 if(exitPos&&vis(exitPos.x,exitPos.y)){const [x,y]=P(exitPos.x,exitPos.y);icoDoor(x,y)}
 {const [x,y]=P(me.x,me.y);icoHero(x,y)}
 // legend + stats
 const LG=[[icoCandle,'SHRINE',1],[icoStone,'ECHO STONE'],[icoCrown,'GUARDIAN','#ff5a6a'],[icoSwords,'ARENA','#ffb070'],[icoDoor,'WAY ONWARD'],[icoHero,'VAEL']];
 let lx=22;for(const [f,s,a] of LG){f(lx,159,a);txt(s,lx+6,161,'#cfc4d8','left',4);g.font='4px '+FPIX;lx+=g.measureText(s).width+20}
 let open=0,known=0;for(let i=0;i<seen.length;i++){const c=map[(i/MW)|0][i%MW];if(!isSolidCh(c)){open++;if(seen[i])known++}}
 const lit=shrines.filter(s=>s.lit).length;
 txt('EXPLORED '+Math.round(known/open*100)+'%     SHRINES LIT '+lit+'/'+shrines.length+'     ECHO STONES '+stones.length,VW/2,172,'#a9a0b8','center',4)}

/*WORLD*/
function drawMapScreen(){mapT++;R(0,0,VW,VH,'#07060c');if(mapTab==0){drawAreaMap();txt('↑↓ ←→  WORLD MAP     M / SELECT  CLOSE',VW-8,VH-2,'#7a7088','right',3.5)}else drawWorldMap();mapTabs()}
function openMap(tab=0){if(deadT||!CD)return;reveal();mapImg=null;mapTab=tab;mapT=0;wSel=CH;wPos=CH;wConfirm=0;wTravel=false;state='map';sfx('menu')}
function closeMap(){state='play';saveSeen();sfx('menu')}
function mapInput(k){if(wTravel)return;if(mapT>4&&(k.mapP||k.backP||k.pauseP)){closeMap();return}
 if(mapTab==0){if(k.lP||k.rP||k.uP||k.dP){mapTab=1;mapT=0;sfx('menu')}return}
 if(k.uP||k.dP){mapTab=0;sfx('menu');return}
 worldInput(k,Math.max(CH,loadSave()?.top||0))}
// keep the exploration record in step with chapter loads
{const _lc=loadChapter;loadChapter=function(i,keep){if(seen&&CD)saveSeen();_lc(i,keep);loadSeen(i)}}
