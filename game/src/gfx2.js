// ===== richer level art =====
// Everything here is drawn once, into the level's cached stone layer, so it costs nothing per frame:
// stone darkens the deeper it sits in a wall, soft shadows gather in corners and under ledges, outer
// corners are worn round, and each land dresses its ledges in its own things (skulls and candles in the
// crypt, snow on the peaks, embers in the foundry, reeds in the marsh, books in the library...).
const DECO={crypt:['skull','candle','pebble'],stair:['feather','grass','pebble'],bell:['drip','pebble','bolt'],mines:['crystal','pebble','coal'],
 foundry:['ember','coal','bolt'],marsh:['reed','grass','reed'],choir:['candle','pebble','skull'],frost:['snow','snow','icicle'],library:['books','candle','pebble'],
 spire:['candle','bolt','pebble'],shore:['shell','pebble','grass'],names:['grass','reed','flower'],lastdoor:['crystal','candle','pebble']};
function decoDraw(x,kind,X,Y,s,th){const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(X+a,Y+b,w,h)};
 switch(kind){
 case 'skull':R(s,-3,3,2.5,'#e8e0d0');R(s+.5,-2.2,.7,.7,'#1a1018');R(s+1.8,-2.2,.7,.7,'#1a1018');R(s+.8,-.6,1.4,.6,'#c8c0b0');break;
 case 'candle':R(s,-3.5,1.2,3.5,'#e8dcc0');R(s+.3,-4.6,.6,1,'#ffd27a');x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,180,90,.25)';x.beginPath();x.arc(X+s+.6,Y-4.3,2.6,0,7);x.fill();x.restore();break;
 case 'pebble':R(s,-1,2,1,mix(th.stone,'#ffffff',.25));R(s+3,-.8,1.2,.8,mix(th.stone,'#000000',.2));break;
 case 'feather':x.strokeStyle='#1a1222';x.lineWidth=.5;x.beginPath();x.moveTo(X+s,Y-.3);x.lineTo(X+s+3,Y-1.8);x.stroke();break;
 case 'grass':for(let i=0;i<4;i++)R(s+i*.9,-1.5-((i*7)%3),.6,1.5+((i*7)%3),i%2?th.moss:mix(th.moss,'#ffffff',.25));break;
 case 'drip':R(s,0,1,4+((s*3)%5),'#5fb8a0aa');break;
 case 'bolt':R(s,-1,1.6,1,'#6a6070');R(s+.4,-1.6,.8,.6,'#8a8090');break;
 case 'crystal':x.fillStyle='#7ff6ff';x.beginPath();x.moveTo(X+s,Y);x.lineTo(X+s+1,Y-4);x.lineTo(X+s+2,Y);x.fill();x.fillStyle='#d8ffff';x.fillRect(X+s+.8,Y-3,.4,2);break;
 case 'coal':R(s,-1.2,2.2,1.2,'#1a1214');R(s+.6,-1,.6,.6,'#ff7a30');break;
 case 'ember':x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,120,40,.8)';x.fillRect(X+s,Y-1,.8,.8);x.fillStyle='rgba(255,120,40,.2)';x.beginPath();x.arc(X+s+.4,Y-.6,2,0,7);x.fill();x.restore();break;
 case 'reed':for(let i=0;i<3;i++){R(s+i*1.3,-4-i,.5,4+i,mix(th.moss,'#000000',.1));R(s+i*1.3-.2,-5-i,.9,1.6,'#6a4a2a')}break;
 case 'snow':R(0,-1.2,16,1.4,'#f4f8ff');R(s,-2,5,.9,'#ffffff');break;
 case 'icicle':break;
 case 'books':const C=['#7a2a3a','#2a4a6a','#4a6a3a','#8a6a2a'];for(let i=0;i<3;i++)R(s,-1-i*1.1,3.4-i*.4,1,C[(s+i)%4]);break;
 case 'shell':R(s,-1,1.8,1,'#f0d8d0');R(s+.4,-1.5,1,.5,'#f8e8e0');break;
 case 'flower':R(s,-2.5,.5,2.5,th.moss);R(s-.5,-3.3,1.5,1,'#fff0b0');break}}
function bakeArt(){if(!STATIC)return;const x=STATIC.getContext('2d');x.save();x.setTransform(WS,0,0,WS,0,0);const th=TH,deco=DECO[CD.theme]||DECO.crypt,air=(a,b)=>!solidT(a,b);
 // how deep each solid tile sits in its wall (0 = on a face), up to 4
 const D=new Uint8Array(MW*MH);for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(!solidT(tx,ty))continue;let d=4;
  for(let r=1;r<=3&&d==4;r++)for(let j=-r;j<=r&&d==4;j++)for(let i=-r;i<=r;i++)if((Math.abs(i)==r||Math.abs(j)==r)&&tx+i>=0&&tx+i<MW&&ty+j>=0&&ty+j<MH&&air(tx+i,ty+j)){d=r;break}
  D[ty*MW+tx]=d}
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){const X=tx*T,Y=ty*T,d=D[ty*MW+tx];
  if(solidT(tx,ty)){
   if(d>=2){x.fillStyle=`rgba(4,2,10,${Math.min(.55,(d-1)*.17)})`;x.fillRect(X,Y,16,16)}
   // worn outer corners
   if(air(tx,ty-1)&&air(tx-1,ty)){x.clearRect(X,Y,1,1);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X+1,Y,1,1)}
   if(air(tx,ty-1)&&air(tx+1,ty)){x.clearRect(X+15,Y,1,1)}
   // ledge dressing
   if(air(tx,ty-1)&&tileAt(tx,ty-1)=='.'&&ty>0){const r=rnd(tx*13+ty*29);if(r>.62){const kind=deco[Math.floor(rnd(tx*7+ty*3)*deco.length)];decoDraw(x,kind,X,Y,2+Math.floor(rnd(tx+ty*5)*10),th)}
    if(CD.theme=='frost')decoDraw(x,'snow',X,Y,Math.floor(rnd(tx)*10),th)}}
  else{// soft shadows in the open, against floors, walls and ceilings
   if(solidT(tx,ty+1)){const gr=x.createLinearGradient(0,Y+10,0,Y+16);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=gr;x.fillRect(X,Y+10,16,6)}
   if(solidT(tx-1,ty)){const gr=x.createLinearGradient(X,0,X+5,0);gr.addColorStop(0,'rgba(0,0,0,.28)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(X,Y,5,16)}
   if(solidT(tx+1,ty)){const gr=x.createLinearGradient(X+11,0,X+16,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=gr;x.fillRect(X+11,Y,5,16)}
   if(solidT(tx,ty-1)&&ty>0){const gr=x.createLinearGradient(0,Y,0,Y+8);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(X,Y,16,8)}
   if(solidT(tx,ty-1)&&CD.theme=='frost'&&rnd(tx*3+ty)>.6){x.fillStyle='#e8f4ff';x.beginPath();const ix=X+4+rnd(tx)*8;x.moveTo(ix-1.5,Y);x.lineTo(ix,Y+4+rnd(ty)*4);x.lineTo(ix+1.5,Y);x.fill()}}}
 x.restore()}
{const _bs=buildStatic;buildStatic=function(){_bs();try{bakeArt()}catch(e){console.error(e)}}}
