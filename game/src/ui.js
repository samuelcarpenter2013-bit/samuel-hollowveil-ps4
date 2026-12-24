// a heart-shaped path centred on (x,y), r is half its width
function heartPath(x,y,r){g.beginPath();g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.4,y+r*.1,x-r*1.05,y-r*1.1,x,y-r*.42);g.bezierCurveTo(x+r*1.05,y-r*1.1,x+r*1.4,y+r*.1,x,y+r);g.closePath()}
// ===== HUD, dialogue, menus =====
// one player's HUD: mana heart, masks, veil gauge and form badge, drawn for whoever is the current player
function drawPlayerHUD(){const p=me;
 // mana vessel
 const vx=16,vy=15,r=11;g.fillStyle='#0a0612';heartPath(vx,vy,r+1.8);g.fill();g.save();heartPath(vx,vy,r);g.clip();R(vx-r-2,vy-r-2,r*2+4,r*2+4,'#141026');
 const lvl=vy+r-(p.mana/99)*r*1.85;g.fillStyle='#2a9fc0';g.beginPath();g.moveTo(vx-r,vy+r);for(let x=-r;x<=r;x+=1)g.lineTo(vx+x,lvl+Math.sin(tick/9+x*.5)*1);g.lineTo(vx+r,vy+r);g.fill();
 g.fillStyle='#9ffcff';g.fillRect(vx-r,lvl-1+Math.sin(tick/9)*.6,r*2,1);g.restore();g.strokeStyle='#d8d4ee';g.lineWidth=1;heartPath(vx,vy,r);g.stroke();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(vx-r*.45,vy-r*.45,r*.22,r*.14,-.6,0,7);g.fill();
 for(const k of [1/3,2/3]){const y=vy+r-k*r*1.85;R(vx-r-3,y-.25,3,.5,'#d8d4ee')}if(p.mana>=33)glow(vx,vy,16,'#7ff6ff',.35+.15*Math.sin(tick/10));
 // masks
 for(let i=0;i<p.maxHp;i++){const x=32+i*10,y=8,full=i<p.hp,fill=!full&&i==p.hp&&p.heal?p.heal/42:0;
  const dia=(c,s)=>{g.fillStyle=c;g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.75,y+1);g.lineTo(x,y+s+2);g.lineTo(x-s*.75,y+1);g.fill()};
  dia('#0a0612',6.5);dia(full?'#f4f2ff':'#2a2440',5);if(full){dia('#c9d4ff',3);R(x-1,y-3,1,3,'#ffffff')}if(fill){g.save();g.beginPath();g.rect(x-5,y+7-fill*12,10,12);g.clip();dia('#9ffcff',5);g.restore()}}
 // veil gauge
 const gx=32,gy=20;g.fillStyle='#0a0612';g.fillRect(gx-1,gy-1,52,5);R(gx,gy,50,3,'#1c1630');
 if(host){const hh=host;R(gx,gy,50*hh.hp/hh.max,3,exposed?'#ff6060':'#c9a0ff');txt(exposed?'EXPOSED':'DISGUISED  ·  '+hh.k.name,gx+54,gy+3,exposed?'#ff8080':'#d8c8ff','left',4)}
 else if(veil){R(gx,gy,50*veil/VEIL,3,'#c9a0ff');txt('VEILED  '+Math.ceil(veil/60),gx+54,gy+3,'#e0d0ff','left',4)}
 else if(cool){R(gx,gy,50*(1-cool/COOL),3,'#5a5070');txt('VEIL',gx+54,gy+3,'#8a80a0','left',4)}else{R(gx,gy,50,3,'#8b5fe0');txt(padOn?'VEIL  ·  △':'VEIL  ·  E',gx+54,gy+3,'#c9b8ff','left',4)}
 drawFormBadge()}
function drawHUD(){
 if(!MP())drawPlayerHUD();else drawPartyHUD();
 // boss bar
 if(boss&&!boss.intro&&!boss.dead){const w=200,x=VW/2-w/2,y=VH-14;R(x-1,y-1,w+2,5,'#0a0612');R(x,y,w,3,'#2a0a14');R(x,y,w*boss.hp/boss.max,3,boss.phase==2?'#d04aff':'#e0344e');R(x,y,w*boss.hp/boss.max,1,'#ff9aaa');
  serif(boss.phase==2&&boss.id=='corvin'?'CORVIN, THE HOLLOW CROWN':boss.name,VW/2,y-3,6.5,'#f3ead8')}
 if(toastT){g.globalAlpha=Math.min(1,toastT/20);const w=Math.min(310,toast.length*4.7+24);const ty=MP()&&PL.length>2?VH-66:VH-34;R(VW/2-w/2,ty-1,w,13,'rgba(5,3,10,.75)');txt(toast,VW/2,ty+8,'#f4eeff','center',6.5);g.globalAlpha=1}
 if(bannerT&&banner){const a=Math.min(1,bannerT/40,(260-bannerT)/40);g.globalAlpha=Math.max(0,a);serif(banner[0],VW/2,62,7,'#c9b8a0',undefined,true);serif(banner[1],VW/2,84,17,'#fff7ea');
  g.strokeStyle='#e8dcc488';g.lineWidth=.5;g.beginPath();g.moveTo(VW/2-80,92);g.lineTo(VW/2+80,92);g.stroke();serif(banner[2]||'',VW/2,104,7,'#d8c8b8',undefined,true);g.globalAlpha=1}}
// boss title cards
let cardT=0,cardTx=null;function card(a,b){cardTx=[a,b];cardT=220;sfx('card')}
function drawCard(){if(!cardT)return;cardT--;const a=Math.min(1,(220-cardT)/30,cardT/40);g.globalAlpha=a;const gr=g.createLinearGradient(0,96,0,150);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,96,VW,54);
 serif(cardTx[1],VW/2,113,7,'#d8c0b0',undefined,true);g.save();g.shadowColor='#ff3050';g.shadowBlur=10;serif(cardTx[0],VW/2,134,cardTx[0].length>16?15:19,'#fff7ea');g.restore();g.globalAlpha=1}
// dialogue
let script=[],line=0,typed=0,storyThen=null;
function talk(lines,then){if(!lines||!lines.length){then&&then();return}script=lines;line=0;typed=0;storyThen=then;state='story'}
function drawDialog(){const [who,s]=script[line],W=WHO[who];if(typed<s.length){typed+=who=='N'?.8:1;if(Math.floor(typed)%3==0&&who!='N'&&who!='echo')sfx('voice:'+who)}
 const shown=s.slice(0,Math.floor(typed));
 if(who=='N'){R(0,0,VW,VH,'rgba(0,0,0,.45)');const ls=wrapLines(s,220,'italic 600 9px '+FSERIF);let c=0;ls.forEach((l,i)=>{const part=l.slice(0,Math.max(0,Math.floor(typed)-c));c+=l.length+1;serif(part,VW/2,VH/2-ls.length*6+i*12+4,9,'#efe6d8','center',true)});}
 else{const x=14,y=VH-62,w=VW-28,h=54;g.fillStyle='rgba(4,2,8,.86)';g.fillRect(x,y,w,h);g.strokeStyle='#e8dcc4';g.lineWidth=.6;g.strokeRect(x+2,y+2,w-4,h-4);g.strokeStyle='#e8dcc455';g.strokeRect(x+.5,y+.5,w-1,h-1);
  for(const [cx,cy] of [[x+2,y+2],[x+w-2,y+2],[x+2,y+h-2],[x+w-2,y+h-2]]){g.fillStyle='#e8dcc4';g.beginPath();g.moveTo(cx,cy-2);g.lineTo(cx+2,cy);g.lineTo(cx,cy+2);g.lineTo(cx-2,cy);g.fill()}
  let tx=x+12;if(W[2]){const [S]=SPRITES[W[2]];const sz=Math.min(46,S.n/2*(W[2]=='hero'||W[2]=='raven'||W[2]=='sword'?1.4:.8));g.save();g.beginPath();g.rect(x+5,y+5,50,h-10);g.clip();
   drawSpr(W[2],W[3],W[2]=='raven'?(tick>>3)%4:(tick>>4)%(W[2]=='hero'||W[2]=='warden'||W[2]=='corvin'?4:2),x+30,y+h-4,1,{sx:sz/(S.n/2),sy:sz/(S.n/2)});g.restore();tx=x+62}
  if(who=='echo'){glow(x+30,y+h/2,24,'#9fb4ff',.6);serif('◆',x+30,y+h/2+3,10,'#cfe0ff');tx=x+62}
  serif(W[0],tx,y+13,7,W[1],'left');const ls=wrapLines(s,w-(tx-x)-10,'600 8.5px '+FSERIF);let c=0;ls.forEach((l,i)=>{const part=l.slice(0,Math.max(0,Math.floor(typed)-c));c+=l.length+1;serif(part,tx,y+25+i*10,8.5,'#efe6d8','left')});
  if(typed>=s.length&&tick%40<26)serif('▾',x+w-10,y+h-6,8,'#e8dcc4')}}
// title cover: painted once
let COVER=null;function paintCover(){if(COVER)return COVER;const [c,x]=cv(640,360);x.scale(2,2);
 const sky=x.createLinearGradient(0,0,0,180);sky.addColorStop(0,'#05030a');sky.addColorStop(.55,'#2a0818');sky.addColorStop(1,'#7a1426');x.fillStyle=sky;x.fillRect(0,0,320,180);
 const h=x.createRadialGradient(232,78,10,232,78,130);h.addColorStop(0,'#ffd9c8bb');h.addColorStop(.35,'#d0394a55');h.addColorStop(1,'#d0394a00');x.fillStyle=h;x.fillRect(0,0,320,180);
 x.fillStyle='#f6e6da';x.beginPath();x.arc(232,76,44,0,7);x.fill();x.fillStyle='#e8d0c4';for(const [dx,dy,r] of [[-14,-10,9],[12,12,7],[16,-16,4],[-8,18,5]]){x.beginPath();x.arc(232+dx,76+dy,r,0,7);x.fill()}
 for(let i=0;i<9;i++){const X=i*40-6,hh=26+rnd(i+3)*46;x.fillStyle='#1a0510';x.beginPath();x.moveTo(X,180);x.lineTo(X+3,180-hh);x.lineTo(X+9,180-hh-20-rnd(i)*18);x.lineTo(X+15,180-hh);x.lineTo(X+19,180);x.fill()}
 x.fillStyle='#050205';x.beginPath();x.moveTo(150,180);x.lineTo(180,150);x.lineTo(198,154);x.lineTo(210,140);x.lineTo(240,136);x.lineTo(258,144);x.lineTo(272,160);x.lineTo(300,154);x.lineTo(320,170);x.lineTo(320,180);x.fill();
 const mist=x.createLinearGradient(0,140,0,180);mist.addColorStop(0,'#8a152800');mist.addColorStop(1,'#8a152866');x.fillStyle=mist;x.fillRect(0,140,320,40);
 const sh=x.createLinearGradient(0,0,190,0);sh.addColorStop(0,'#000000b0');sh.addColorStop(1,'#00000000');x.fillStyle=sh;x.fillRect(0,0,190,180);return COVER=c}
function flourish(x,y,w,c='#e8dcc4'){g.strokeStyle=c;g.lineWidth=.5;for(const d of [-1,1]){g.beginPath();g.moveTo(x+d*5,y);g.lineTo(x+d*w,y);g.stroke();g.beginPath();g.moveTo(x+d*w*.55,y);g.bezierCurveTo(x+d*w*.75,y-6,x+d*w*.9,y-3,x+d*w*.82,y);g.stroke()}g.fillStyle=c;g.beginPath();g.moveTo(x,y-2.5);g.lineTo(x+2.5,y);g.lineTo(x,y+2.5);g.lineTo(x-2.5,y);g.fill()}
function drawTitleBG(){g.drawImage(paintCover(),0,0,VW,VH);
 // the archmage on the crag, cloak torn by the wind
 g.save();g.translate(0,-10);const c=g,t=tick,w=Math.sin(t/22)*5,v=Math.sin(t/15+1)*4;
 const path=(col,pts)=>{c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))p.length==4?c.quadraticCurveTo(p[0],p[1],p[2],p[3]):c.lineTo(p[0],p[1]);c.fill()};
 path('#0b0410',[[228,70],[206,80,196,104],[188,126,150+w,128+v],[178,130,168+v,140],[180,136,190,136],[176,146,158+w,156],[190,148,204,143],[200,152,192+v,162],[214,152,222,146],[246,147],[252,110,246,76]]);
 path('#2a0a1c',[[229,78],[212,100,196,122],[214,116,224,108],[216,128,212,142],[230,126,234,96]]);
 path('#0b0410',[[220,76],[229,66],[240,66],[252,76],[256,96],[246,92],[244,148],[234,146],[232,118],[226,146],[219,147]]);
 path('#1a0c24',[[229,50],[218,52,206+w,60+v*.6],[214,64,226,62]]);
 path('#1a0c24',[[224,74],[222,57],[230,46],[240,43],[248,51],[250,64],[246,75],[236,79]]);
 path('#050208',[[233,56],[243,55],[246,62],[244,72],[235,73],[232,64]]);
 c.strokeStyle='#c9a23a';c.lineWidth=.7;c.beginPath();c.moveTo(230,52);c.quadraticCurveTo(240,49,247,55);c.stroke();
 glow(240,61.5,6,'#7ff6ff',.8);c.fillStyle='#bffcff';c.fillRect(239,61,2.2,1.2);
 path('#c9a23a',[[222,77],[229,72],[233,80],[224,84]]);path('#c9a23a',[[251,77],[244,72],[241,80],[250,84]]);
 c.strokeStyle='#d0394a';c.lineWidth=.8;c.beginPath();c.moveTo(226,82);c.quadraticCurveTo(212,108,188,124);c.moveTo(225,106);c.lineTo(246,103);c.stroke();
 c.strokeStyle='#150810';c.lineWidth=2.6;c.beginPath();c.moveTo(262,45);c.lineTo(257,148);c.stroke();path('#0b0410',[[244,80],[260,92],[258,99],[243,92]]);
 glow(262.5,36,26+Math.sin(t/20)*3,'#7ff6ff',.95);path('#e8ffff',[[262.5,25],[268,37],[262.5,47],[257,37]]);path('#5ee7e7',[[262.5,25],[262.5,47],[257,37]]);g.restore();
 for(let i=0;i<70;i++){const y=180-((i*47+tick*(.15+i%4*.08))%200),x=(i*83+Math.sin(tick/50+i)*9+320)%320;R(x,y,i%9?.5:1.25,i%9?.5:1.25,i%3?'#ff8a70':'#fff1e0')}
 drawSpr('raven','fly',(tick>>3)%4,282+Math.cos(tick/40)*6,56+Math.sin(tick/30)*5,-1,{sx:.9,sy:.9})}
function drawLogo(y=46){flourish(104,y-28,62);g.save();g.shadowColor='#ff3050';g.shadowBlur=16;serif('H O L L O W V E I L',104,y,19,'#fff7ea');g.restore();flourish(104,y+9,78);serif('R E M A S T E R E D',104,y+22,7,'#e9b9a8')}
function menuList(items,sel,y,x=104){items.forEach((m,i)=>{const on=i==sel,lab=typeof m=='string'?m:m[0];serif(lab,x,y+i*12,on?10:8.5,on?'#ffffff':'#c9b9b0');if(on){g.font='600 10px '+FSERIF;const w=g.measureText(lab).width/2+9,p=Math.sin(tick/10);for(const d of [-1,1]){const X=x+d*(w+p),Y=y+i*12-3.5;g.fillStyle='#ff4560';g.beginPath();g.moveTo(X-d*3,Y);g.lineTo(X+d*3,Y-2.5);g.lineTo(X+d*9,Y);g.lineTo(X+d*3,Y+2.5);g.fill()}}})}
const CONTROLS=[['MOVE','← →  /  A D','LEFT STICK'],['JUMP · DOUBLE JUMP · GLIDE','SPACE (HOLD TO GLIDE)','CROSS / A'],['DASH','SHIFT','R2 / RT'],['STRIKE  (↑ UP · ↓ IN AIR: BOUNCE)','X','SQUARE / X'],
 ['ARCANE BOLT','F','R1 / RB'],['MEND A WOUND','HOLD R','L1 / LB'],['FORM WHEEL','HOLD TAB  ·  1-4','HOLD L2 / LT'],['WEAR THE VEIL','E','TRIANGLE / Y'],['POSSESS · LEAVE','Q','CIRCLE / B'],['READ · LOOK UP','↑','UP'],['MAP · PAUSE','M · ESC','SHARE · OPTIONS'],['MOD MENU','`','TOUCHPAD']];
function drawControls(){R(0,0,VW,VH,'rgba(4,2,8,.88)');serif('CONTROLS',VW/2,20,11,'#fff7ea');flourish(VW/2,26,60);CONTROLS.forEach(([a,b,c],i)=>{const y=37+i*10.4;serif(a,30,y,7,'#d8c8b8','left');if(!CONSOLE)txt(b,206,y,'#f4eeff','center',4.5);txt(c,CONSOLE?240:276,y,'#b8a8d8','center',4.5)});if(!CONSOLE)txt('KEYBOARD',206,32,'#8a80a0','center',4);txt('CONTROLLER',CONSOLE?240:276,32,'#8a80a0','center',4);serif(CONSOLE?'○  TO RETURN':'ESC / SPACE TO RETURN',VW/2,172,6.5,'#a9939a')}
