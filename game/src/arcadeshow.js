// ===== the Infinite Arcade showpiece =====
// While INFINITE ARCADE is highlighted in a menu, an arcade cabinet stands beside the list: a tiny endless runner
// plays on its screen, a neon infinity sign keeps bursting out of it, and weapons and abilities float round it in
// orbit, passing in front of and behind it. Its island on the world map carries a small one of its own.
const ASHOW_ITEMS=['sword','bow','staff','scythe','shield','ember','storm','frost','grave','void','star'];
function infinityPath(cx,cy,a){g.beginPath();for(let i=0;i<=64;i++){const t=i/64*6.283,d=1+Math.sin(t)**2;const x=cx+a*Math.cos(t)/d,y=cy+a*Math.sin(t)*Math.cos(t)/d;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
function drawInfinity(cx,cy,a,alpha=1){g.save();g.globalAlpha=alpha;g.lineCap='round';g.lineJoin='round';
 g.globalCompositeOperation='lighter';infinityPath(cx,cy,a);g.strokeStyle='rgba(255,74,160,.35)';g.lineWidth=a*.34;g.stroke();
 infinityPath(cx,cy,a);g.strokeStyle='rgba(127,246,255,.55)';g.lineWidth=a*.18;g.stroke();g.globalCompositeOperation='source-over';
 infinityPath(cx,cy,a);g.strokeStyle='#f0ffff';g.lineWidth=Math.max(.6,a*.07);g.stroke();
 // a spark running round it
 const t=tick/18,d=1+Math.sin(t)**2;R(cx+a*Math.cos(t)/d-.8,cy+a*Math.sin(t)*Math.cos(t)/d-.8,1.6,1.6,'#ffffff');g.restore()}
function drawShowItem(id,x,y,s,rot){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
 switch(id){
 case 'sword':R(-.6,-7,1.2,10,'#d8e0f0');R(-.6,-7,.5,10,'#ffffff');R(-3,2.5,6,1.2,'#c9a046');R(-.7,3.6,1.4,3,'#5a3a24');break;
 case 'bow':g.strokeStyle='#a87a4a';g.lineWidth=1.4;g.beginPath();g.arc(-2,0,7,-1.2,1.2);g.stroke();g.strokeStyle='#e8e0d0';g.lineWidth=.4;g.beginPath();g.moveTo(.6,-6.5);g.lineTo(.6,6.5);g.stroke();R(-6,-.3,9,.6,'#d8c8a0');break;
 case 'staff':R(-.6,-6,1.2,13,'#6a4a2a');g.fillStyle='#7ff6ff';g.beginPath();g.moveTo(0,-11);g.lineTo(2.2,-7.5);g.lineTo(0,-5);g.lineTo(-2.2,-7.5);g.fill();break;
 case 'scythe':R(-.6,-7,1.2,14,'#4a3a3a');g.fillStyle='#ff3a5a';g.beginPath();g.moveTo(.6,-7);g.quadraticCurveTo(7,-7,8,-1);g.quadraticCurveTo(5,-5,.6,-4.5);g.fill();break;
 case 'shield':g.fillStyle='#5a6a8a';g.beginPath();g.moveTo(-5,-5);g.lineTo(5,-5);g.lineTo(5,1);g.quadraticCurveTo(0,7,0,7);g.quadraticCurveTo(0,7,-5,1);g.fill();R(-.6,-4,1.2,9,'#c9a046');R(-4,-1.5,8,1.2,'#c9a046');break;
 default:g.restore();g.save();g.translate(x,y);if(typeof sigil=='function'&&FORMS[id]){glow(0,0,9*s,FORMS[id].col,.4);sigil(id,0,0,s*.9)}}
 g.restore()}
function drawArcadeShow(cx,cy,S=1){const t=tick;
 // items in orbit: those behind the cabinet first
 const orbit=ASHOW_ITEMS.map((id,i)=>{const a=t/90+i*6.283/ASHOW_ITEMS.length;return {id,a,x:cx+Math.cos(a)*58*S,y:cy-4*S+Math.sin(a)*16*S+Math.sin(t/20+i)*3*S,z:Math.sin(a)}});
 for(const o of orbit)if(o.z<0){g.globalAlpha=.55;drawShowItem(o.id,o.x,o.y,S*(.8+o.z*.15),Math.sin(t/30+o.a)*.4);g.globalAlpha=1}
 // the cabinet
 const W=40*S,H=74*S,X=cx-W/2,Y=cy-H/2+8*S;glow(cx,cy,60*S,'#7a2aa0',.35);
 g.fillStyle='#120a1e';g.beginPath();g.moveTo(X,Y+H);g.lineTo(X,Y+10*S);g.lineTo(X+4*S,Y);g.lineTo(X+W-4*S,Y);g.lineTo(X+W,Y+10*S);g.lineTo(X+W,Y+H);g.fill();
 R(X,Y+H-2*S,W,2*S,'#2a1a3a');R(X+1*S,Y+10*S,1*S,H-12*S,'#3a2a5a');R(X+W-2*S,Y+10*S,1*S,H-12*S,'#3a2a5a');
 // the marquee
 R(X+3*S,Y+2*S,W-6*S,8*S,'#2a0a2a');const mq=g.createLinearGradient(X,0,X+W,0);mq.addColorStop(0,'#ff4aa0');mq.addColorStop(1,'#7ff6ff');g.fillStyle=mq;g.globalAlpha=.75+.25*Math.sin(t/10);g.fillRect(X+4*S,Y+3*S,W-8*S,6*S);g.globalAlpha=1;
 txt('ARCADE',cx,Y+7.6*S,'#1a0420','center',3.6*S,FPIX,null);
 // the screen: a tiny endless runner
 const sx=X+5*S,sy=Y+14*S,sw=W-10*S,sh=26*S;R(sx-1*S,sy-1*S,sw+2*S,sh+2*S,'#05030a');g.save();g.beginPath();g.rect(sx,sy,sw,sh);g.clip();
 R(sx,sy,sw,sh,'#0a1428');for(let i=0;i<6;i++){const px=sx+((i*13-t*.6)%(sw+12)+sw+12)%(sw+12)-6,ph=4+(i*7)%6;R(px,sy+sh-ph*S*.7,8*S,ph*S*.7,'#22406a')}
 const gy=sy+sh-4*S;R(sx,gy,sw,4*S,'#3a6a9a');for(let i=0;i<5;i++){const px=sx+((i*14-t*1.2)%(sw+10)+sw+10)%(sw+10)-5;R(px,gy-3*S,1.5*S,3*S,'#ff4aa0')}
 const hop=Math.abs(Math.sin(t/14))*7*S;R(sx+sw*.35,gy-5*S-hop,3*S,5*S,'#7ff6ff');R(sx+sw*.35+1*S,gy-4*S-hop,1*S,1*S,'#0a1428');
 g.restore();R(sx,sy,sw,1*S,'rgba(255,255,255,.12)');
 // controls
 R(X+3*S,Y+43*S,W-6*S,8*S,'#2a1a3a');R(X+8*S,Y+45*S,1.2*S,3*S,'#8a8098');g.fillStyle='#ff4a5e';g.beginPath();g.arc(X+8.6*S,Y+45*S,1.6*S,0,7);g.fill();
 for(let i=0;i<3;i++){g.fillStyle=['#7ff6ff','#ffd27a','#ff4aa0'][i];g.beginPath();g.arc(X+20*S+i*5*S,Y+47*S,1.5*S,0,7);g.fill()}
 R(X+12*S,Y+56*S,W-24*S,3*S,'#05030a');R(X+13*S,Y+57*S,W-26*S,1*S,'#ffd27a');
 // the infinity sign bursting out of the screen: it swells, rises and fades, again and again
 const ph=(t%120)/120,rise=ph*22*S,sc=(6+ph*14)*S,al=ph<.15?ph/.15:Math.max(0,1-(ph-.55)/.45);
 drawInfinity(cx,sy+sh/2-rise,sc,al);drawInfinity(cx,sy+sh/2-2*S,6*S,.5+.2*Math.sin(t/8));
 for(let i=0;i<8;i++){const a=i*.785+t/40,r=(ph*26+i%3*3)*S;g.globalAlpha=al*.8;R(cx+Math.cos(a)*r,sy+sh/2-rise+Math.sin(a)*r*.6,1*S,1*S,i%2?'#7ff6ff':'#ff4aa0');g.globalAlpha=1}
 // and the items in front
 for(const o of orbit)if(o.z>=0)drawShowItem(o.id,o.x,o.y,S*(.85+o.z*.2),Math.sin(t/30+o.a)*.4)}
// in the menus: beside the list while INFINITE ARCADE is highlighted
{const _dt=drawTitleScreen;drawTitleScreen=function(){_dt();if(state!='title'||(sub!='main'&&sub!='extras'))return;const it=menuItems()[menuSel];if(!it||it[1]!='arcade')return;
 g.save();R(200,22,120,112,'rgba(4,2,8,.35)');drawArcadeShow(258,74,1);g.restore()}}
// on the map: a small one floating above the island
{const _in=isleNode;isleNode=function(st,k,top){if(st.x&&st.x.k=='arcade'){g.save();drawArcadeShow(st.x.x,st.x.y-42,.3);g.restore()}_in(st,k,top)}}
