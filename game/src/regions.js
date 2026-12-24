// ---------------- four new regions off the main road ----------------
Object.assign(THEMES,{
 mines:{stone:'#4a3a2e',top:'#b08a5a',moss:'#6a5030',sky:['#050302','#1a1008','#3a2412'],far:'#22160c',mid:'#140c06',accent:'#ffc070',amb:.42,amc:'#050302',weather:'dust',liquid:'lava',dust:'#a08868',moon:'#ffd8a0'},
 marsh:{stone:'#2e3a2a',top:'#7aa060',moss:'#4a6a3a',sky:['#030604','#10201a','#2a4030'],far:'#14241c',mid:'#0a1610',accent:'#b0ff9a',amb:.5,amc:'#020604',weather:'rain',liquid:'water',dust:'#8aa080',moon:'#e0ffd0'},
 frost:{stone:'#3a4a62',top:'#e8f4ff',moss:'#9ab8d8',sky:['#04060c','#142038','#3a5a80'],far:'#1a2a44',mid:'#0e182a',accent:'#cfefff',amb:.62,amc:'#04060c',weather:'snow',liquid:'water',dust:'#c8d8f0',moon:'#ffffff'},
 library:{stone:'#3a2a3a',top:'#c8a070',moss:'#6a4a3a',sky:['#050306','#1e1220','#3e2438'],far:'#20141e',mid:'#120a12',accent:'#ffd8a0',amb:.48,amc:'#050306',weather:'dust',liquid:'veil',dust:'#b09888',moon:'#ffe8c8'}});
// painted backdrops for the new places
{const _bg=bgLayers;bgLayers=function(name){if(!['mines','marsh','frost','library'].includes(name))return _bg(name);const k='bg'+name;if(ART[k])return ART[k];const th=THEMES[name];
 for(const q in ART)if(/^(bg|shaft|mist)/.test(q))delete ART[q];const mk=()=>{const [c,x]=cv(WVW*WS,WVH*WS);x.scale(WVW*WS/320,WVH*WS/180);return [c,x]};const [sky,s]=mk(),[far,f]=mk(),[mid,m]=mk();
 const W=(ctx,fn)=>{for(const o of [-320,0,320]){ctx.save();ctx.translate(o,0);fn(ctx);ctx.restore()}};
 const shape=(ctx,col,pts)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill()};
 const fog=(ctx,y,col,a)=>{const g2=ctx.createLinearGradient(0,y-30,0,y+20);g2.addColorStop(0,col+'00');g2.addColorStop(.6,col+a);g2.addColorStop(1,col+'00');ctx.fillStyle=g2;ctx.fillRect(0,y-30,320,50)};
 const gr=s.createLinearGradient(0,0,0,180);gr.addColorStop(0,th.sky[0]);gr.addColorStop(.6,th.sky[1]);gr.addColorStop(1,th.sky[2]);s.fillStyle=gr;s.fillRect(0,0,320,180);
 const moon=(x,y,r)=>{const h=s.createRadialGradient(x,y,r*.6,x,y,r*5);h.addColorStop(0,th.moon+'55');h.addColorStop(1,th.moon+'00');s.fillStyle=h;s.fillRect(0,0,320,180);s.fillStyle=th.moon;s.beginPath();s.arc(x,y,r,0,7);s.fill()};
 if(name!='mines'&&name!='library')for(let i=0;i<140;i++){s.fillStyle=i%7?'rgba(255,255,255,.35)':'rgba(255,255,255,.8)';s.fillRect(rnd(i+40)*320,rnd(i+90)*110,.6,.6)}
 if(name=='mines'){
  W(f,c=>{c.fillStyle=th.far;for(let x=0;x<320;x+=18){const h=14+rnd(x)*30;shape(c,th.far,[[x,0],[x+18,0],[x+10,h]])}c.fillRect(0,150,320,30);for(let x=10;x<320;x+=70){c.fillRect(x,40,10,140);shape(c,th.far,[[x-6,40],[x+16,40],[x+5,26]])}
   for(let x=0;x<320;x+=8){const h=8+rnd(x+3)*20;shape(c,th.far,[[x,180],[x+8,180],[x+4,180-h]])}});
  W(m,c=>{c.fillStyle=th.mid;for(let x=30;x<320;x+=120){c.fillRect(x,60,5,120);c.fillRect(x+44,60,5,120);c.fillRect(x-4,56,57,6);c.save();c.strokeStyle=th.mid;c.lineWidth=1.4;c.beginPath();c.moveTo(x,70);c.lineTo(x+48,110);c.moveTo(x+48,70);c.lineTo(x,110);c.stroke();c.restore();
   c.fillStyle='#ffb347';c.fillRect(x+22,64,3,4);c.fillStyle=th.mid}c.fillRect(0,170,320,10);for(let x=0;x<320;x+=10)c.fillRect(x,166,6,2)});fog(f,176,'#ff9a4a','30')}
 if(name=='marsh'){moon(250,40,16);
  W(f,c=>{c.fillStyle=th.far;c.fillRect(0,140,320,40);for(let i=0;i<6;i++){const x=i*56+20,h=70+rnd(i)*40;c.fillRect(x,180-h,6,h);c.strokeStyle=th.far;c.lineWidth=1;for(let k=0;k<9;k++){const bx=x+3+(k-4)*7,by=180-h+4;c.beginPath();c.moveTo(x+3,180-h);c.quadraticCurveTo(bx,by-8,bx+(k-4)*1.5,by+30+rnd(k+i)*20);c.stroke()}}});
  W(m,c=>{c.fillStyle=th.mid;c.fillRect(0,166,320,14);for(let x=0;x<320;x+=6){const h=8+rnd(x)*18;c.fillRect(x,166-h,1,h)}for(const x of [60,210]){c.fillRect(x,90,8,90);shape(c,th.mid,[[x-14,100],[x+4,84],[x+22,96],[x+4,92]])}
   c.fillStyle='#b0ff9a';for(let i=0;i<8;i++)c.fillRect(rnd(i+7)*320,120+rnd(i+2)*40,1.5,1.5)});fog(f,160,th.accent,'40');fog(m,172,th.accent,'30')}
 if(name=='frost'){moon(70,40,18);
  W(f,c=>{for(let i=0;i<5;i++){const x=i*72-10,h=90+rnd(i+5)*50;shape(c,th.far,[[x,180],[x+40,180-h],[x+80,180]]);shape(c,'#c8dcf0',[[x+40,180-h],[x+28,180-h+22],[x+36,180-h+18],[x+44,180-h+26],[x+52,180-h+22]])}});
  W(m,c=>{c.fillStyle=th.mid;c.fillRect(0,164,320,16);for(let x=6;x<320;x+=22){const h=30+rnd(x)*30;for(let k=0;k<4;k++)shape(c,th.mid,[[x-10+k*2,180-h*k/4-8],[x,180-h-8],[x+10-k*2,180-h*k/4-8]]);c.fillRect(x-1,170,2,10);
   c.fillStyle='#e8f4ff';c.fillRect(x-3,180-h-4,6,1.5);c.fillStyle=th.mid}c.fillStyle='#dceaf8';c.fillRect(0,162,320,2)});fog(f,170,'#e8f4ff','40')}
 if(name=='library'){
  W(f,c=>{for(let x=0;x<320;x+=64){c.fillStyle=th.far;c.fillRect(x,20,52,160);for(let y=30;y<176;y+=16){c.fillStyle='#2a1a26';c.fillRect(x+3,y,46,12);for(let b=0;b<12;b++){c.fillStyle=['#5a2a2a','#2a3a5a','#4a4a2a','#3a2a4a'][(b+y+x)%4];const bh=8+rnd(b+y+x)*4;c.fillRect(x+4+b*3.8,y+12-bh,3,bh)}}
   c.fillStyle=th.far;c.beginPath();c.arc(x+58,20,6,Math.PI,0);c.fill();c.fillRect(x+52,20,12,160)}});
  W(m,c=>{c.fillStyle=th.mid;for(let x=40;x<320;x+=100){c.fillRect(x,0,1,60+rnd(x)*40);const y=60+rnd(x)*40;c.save();c.translate(x,y);c.rotate(.3);c.fillRect(-8,-5,16,10);c.fillStyle='#c8a070';c.fillRect(-7,-4,14,1);c.restore();c.fillStyle=th.mid}
   c.fillRect(0,166,320,14);for(let x=20;x<320;x+=50){c.fillRect(x,156,3,10);c.fillStyle='#ffd8a0';c.fillRect(x,152,3,4);c.fillStyle=th.mid}});fog(f,176,'#ffd8a0','25')}
 return ART[k]=[sky,far,mid]}}
// snow
{const _dw=drawWeather;drawWeather=function(){if(TH.weather!='snow')return _dw();for(const q of WX){const X=((q.x-cam.x*q.z*.6+Math.sin(tick/40+q.p)*10)%(VW+20)+VW+20)%(VW+20)-10,Y=((q.y+tick*.55*q.z-cam.y*q.z*.5)%(VH+20)+VH+20)%(VH+20)-10;g.fillStyle=`rgba(240,248,255,${.5*q.z})`;const r=q.z>1?1.4:.8;g.fillRect(X,Y,r,r)}}}

// music for the new regions
Object.assign(SONGS,{
 mines:{bpm:92,chords:[CHD(45,'m'),CHD(41,'M'),CHD(43,'M'),CHD(40,'M'),CHD(45,'m'),CHD(48,'M'),CHD(43,'M'),CHD(40,'M')],mel:'pluck',cm:'bell',melody:'a4 - c5 a4 e5 - d5 c5 | c5 - a4 - f4 - a4 - | g4 - b4 - d5 - g5 - | g#4 - - - e4 - - - | a4 - e5 - a5 - g5 e5 | g5 - e5 - c5 - e5 - | d5 - b4 - g4 - b4 - | g#4 - - - b4 - - -',arp:'soft',arpPat:[0,1,2,1],arpEvery:2,pad:1,bassPat:[0,6,8],drums:{k:'x.......x.......',a:'....x.......x...'},cdrums:{k:'x..x....x..x....',a:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'}},
 marsh:{bpm:66,chords:[CHD(43,'m'),CHD(39,'M'),CHD(46,'M'),CHD(42,'M'),CHD(43,'m'),CHD(39,'M'),CHD(38,'M'),CHD(38,'M')],mel:'choir',cm:'soft',melody:'g4 - - bb4 - - d5 - | eb5 - - d5 - - bb4 - | f4 - - bb4 - - d5 - | f#4 - - - a4 - - - | g4 - bb4 - d5 - g5 - | f5 - eb5 - d5 - bb4 - | a4 - c5 - d5 - f#5 - | d5 - - - - - - -',arp:'pluck',arpPat:[0,2,1,2],arpEvery:4,pad:1,bassPat:[0],drums:null,cdrums:{k:'x.......x.......',t:'....x.......x...'}},
 frost:{bpm:84,chords:[CHD(50,'m'),CHD(46,'M'),CHD(41,'M'),CHD(48,'M'),CHD(50,'m'),CHD(46,'M'),CHD(43,'m'),CHD(45,'M')],mel:'bell',cm:'soft',melody:'d5 - f5 - a5 - d6 - | c6 - bb5 - f5 - d5 - | c5 - f5 - a5 - c6 - | e5 - g5 - c6 - e6 - | d6 - a5 - f5 - d5 - | bb4 - d5 - f5 - bb5 - | g5 - bb5 - d6 - g5 - | c#6 - - - a5 - - -',arp:'bell',arpPat:[0,1,2,3,2,1],arpEvery:2,pad:1,bassPat:[0,8],drums:{k:'x...............',h:'....x.......x...'},cdrums:{k:'x.......x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}},
 library:{bpm:72,chords:[CHD(40,'m'),CHD(45,'m'),CHD(47,'M'),CHD(40,'m'),CHD(48,'M'),CHD(45,'m'),CHD(42,'d'),CHD(47,'M')],mel:'organ',cm:'bell',melody:'e5 - g5 - b5 - g5 e5 | a5 - c6 - e6 - c6 a5 | b5 - - d#6 - - f#6 - | e6 - - - b5 - - - | c6 - b5 - a5 - g5 - | a5 - g5 - e5 - c5 - | c5 - d#5 - f#5 - a5 - | b5 - - - - - - -',arp:'pluck',arpPat:[0,1,2,1],arpEvery:2,pad:1,bassPat:[0,8],drums:{k:'x...............',h:'........x.......'},cdrums:{k:'x.......x.......',t:'....x.......x..x'}}});
for(const n of ['mines','marsh','frost','library']){const s=SONGS[n];s.notes=[];s.melody.split('|').forEach((bar,bi)=>{const toks=bar.trim().split(/\s+/);toks.forEach((tok,i)=>{if(tok=='.'||tok=='-')return;let len=1;for(let j=i+1;j<toks.length&&toks[j]=='-';j++)len++;s.notes.push([bi*16+i*2,nn(tok),len*2])})});s.len=Math.max(s.chords.length,s.melody.split('|').length)*16}

const SIDES=[
{num:'◈',title:'THE HOLLOW MINES',sub:'Where the crown\'s silver was dug from the dark',theme:'mines',music:'mines',w:140,h:26,bonus:1,side:1,req:1,reward:'A MASK VESSEL',
 build(m){m.fill(0,0,140,3,'#');m.fill(0,0,2,26,'#');m.fill(138,0,2,26,'#');m.fill(0,22,140,4,'#');m.set(4,21,'S');m.set(9,21,'C');m.set(14,21,'r');
  m.fill(22,21,16,1,'^');m.fill(24,18,4,1,'=');m.fill(31,16,4,1,'=');m.fill(38,18,8,4,'#');m.set(41,17,'a');
  m.fill(46,3,24,8,'#');m.set(55,21,'d');m.fill(62,18,5,4,'#');m.set(64,17,'b');
  m.fill(72,19,4,3,'#');m.fill(77,16,4,6,'#');m.fill(82,13,4,9,'#');m.fill(87,10,4,12,'#');m.fill(91,10,14,12,'#');m.set(94,9,'C');m.set(99,9,'r');
  for(let y=18;y<22;y++){m.set(106,y,'|');m.set(128,y,'|')}m.fill(110,16,5,1,'=');m.fill(119,14,5,1,'=');m.set(131,21,'H');m.set(135,21,'>');
  for(const [x,y] of [[12,17],[30,12],[50,15],[68,15],[96,6],[117,10],[133,17]])m.set(x,y,'t')},
 hints:[[12,18,'A NEW REGION  ·  FIND THE CHEST, THEN THE WAY BACK']],
 lore:['THE MINERS SANG WHILE THEY DUG. WHEN THE SILVER RAN OUT, CORVIN HAD THEM DIG FOR SOMETHING ELSE. THEY STOPPED SINGING.','THE LAST SHIFT NEVER CAME UP. THE CARTS STILL MOVE AT NIGHT.'],
 arenas:[{x0:106,x1:128,top:3,bot:22,gates:[[106,18,4],[128,18,4]],label:'THE DEEP SHIFT WAKES',waves:[[['a',112,21],['d',120,21]],[['c',116,21],['b',112,21]],[['e',110,21],['a',122,21],['d',118,21]]]}],
 intro:[['raven','The old crown mines. Your crown was forged from what they dug here.'],['hero','Then something of mine is still down there.']],after:[]},
{num:'◈',title:'THE WEEPING MARSH',sub:'Black water, and lights that should not be followed',theme:'marsh',music:'marsh',w:172,h:24,bonus:1,side:1,req:2,reward:'A MASK VESSEL',respawn:['w'],
 build(M){const O=22,m={fill:(x,y,w,h,c)=>M.fill(x+O,y,w,h,c),set:(x,y,c)=>M.set(x+O,y,c)};M.fill(0,0,O+2,24,'.');m.fill(0,0,150,2,'#');m.fill(0,0,2,24,'#');m.fill(148,0,2,24,'#');m.fill(0,20,150,4,'#');m.set(4,19,'S');m.set(10,19,'C');
  const pool=(x,w)=>{m.fill(x,20,w,1,'.');m.fill(x,21,w,1,'~')};
  pool(16,12);m.fill(18,17,3,1,'=');m.fill(23,16,3,1,'=');m.set(38,19,'d');m.set(42,12,'w');
  pool(46,20);m.fill(50,17,3,4,'#');m.fill(56,16,3,5,'#');m.fill(62,17,3,4,'#');m.set(57,15,'b');
  m.set(70,19,'C');m.set(75,19,'r');m.set(82,19,'a');
  pool(86,24);m.fill(89,16,4,1,'=');m.fill(96,14,4,1,'=');m.fill(103,16,4,1,'=');m.set(98,8,'w');
  m.set(120,19,'e');m.set(128,19,'d');m.set(140,19,'H');m.set(145,19,'>');
  for(const [x,y] of [[8,15],[34,14],[72,15],[112,15],[138,15]])m.set(x,y,'t');
  // a frozen-path pocket to the west: too wide to jump, low ceiling, a chest on the far bank
  M.fill(0,0,2,24,'#');M.fill(0,0,172,2,'#');M.fill(0,20,O+2,4,'#');M.fill(2,2,22,11,'#');M.fill(22,13,2,7,'.');M.fill(6,20,15,1,'.');M.fill(6,21,15,1,'~');M.fill(2,20,4,1,'.');M.set(3,20,'H');M.set(23,16,'t')},
 hints:[[34,16,'A NEW REGION  ·  THE WATER HERE IS DEADLY'],[20,15.5,'TOO FAR TO LEAP  ·  FROSTBOUND COULD FREEZE IT']],
 lore:['THE MARSH WAS A LAKE ONCE. THE REGENT\'S SISTER LEARNED TO SWIM HERE. HE DRAINED IT THE WINTER SHE DIED, AND IT FILLED BACK UP WITH SOMETHING DARKER.','DO NOT FOLLOW THE LIGHTS. THEY ARE LOOKING FOR SOMEONE, AND IT IS NOT YOU.'],
 intro:[['raven','The marsh. Keep to the high ground, old man.'],['hero','I remember a lake here. And laughter.']],after:[]},
{num:'◈',title:'THE FROSTFALL PEAKS',sub:'A climb to where the wind keeps its secrets',theme:'frost',music:'frost',w:50,h:64,bonus:1,side:1,req:4,reward:'A MASK VESSEL',
 build(m){m.fill(0,0,3,64,'#');m.fill(47,0,3,64,'#');m.fill(3,60,44,4,'#');m.fill(3,0,44,2,'#');m.set(6,59,'S');m.set(10,59,'C');
  m.fill(16,56,6,1,'=');m.fill(26,52,6,1,'=');m.fill(36,48,8,2,'#');m.set(40,47,'a');m.fill(26,44,6,1,'=');m.fill(14,40,8,2,'#');m.set(17,39,'C');
  m.fill(6,36,5,1,'=');m.fill(14,32,6,1,'=');m.set(24,30,'w');m.fill(24,28,6,1,'=');m.fill(34,24,10,2,'#');m.set(41,23,'b');m.set(36,23,'r');
  m.fill(24,20,6,1,'=');m.fill(12,16,8,1,'=');m.fill(4,12,8,2,'#');m.set(6,11,'H');m.fill(16,9,6,1,'=');m.fill(26,6,21,2,'#');m.set(34,5,'d');m.set(44,5,'>');
  for(const [x,y] of [[8,55],[30,46],[10,34],[38,20],[8,8],[40,2]])m.set(x,y,'t')},
 hints:[[8,56,'A NEW REGION  ·  CLIMB TO THE SUMMIT']],
 lore:['THE WIND UP HERE CARRIES VOICES. MOST ARE THE DEAD. ONE IS A LITTLE GIRL, STILL CALLING FOR HER BROTHER.'],
 intro:[['raven','The Frostfall. Few climb it. Fewer climb down.'],['hero','Then we had best not dawdle.']],after:[]},
{num:'◈',title:'THE SUNKEN LIBRARY',sub:'Every book the Regent wanted the world to forget',theme:'library',music:'library',w:150,h:26,bonus:1,side:1,req:5,reward:'A MASK VESSEL',
 build(m){m.fill(0,0,150,3,'#');m.fill(0,0,2,26,'#');m.fill(148,0,2,26,'#');m.fill(0,22,150,4,'#');m.set(4,21,'S');m.set(9,21,'C');m.set(13,21,'r');
  m.fill(18,22,30,1,'.');m.fill(18,23,30,1,'~');m.fill(21,18,4,5,'#');m.fill(29,16,4,7,'#');m.fill(37,18,4,5,'#');m.fill(44,16,4,7,'#');m.set(30,15,'b');
  m.set(56,21,'e');m.fill(66,17,3,1,'=');m.fill(70,14,2,8,'x');m.set(62,21,'c');
  m.fill(82,18,5,4,'#');m.fill(88,15,5,7,'#');m.fill(94,12,5,10,'#');m.fill(99,12,12,10,'#');m.set(102,11,'C');m.set(106,11,'r');
  for(let y=18;y<22;y++){m.set(112,y,'|');m.set(140,y,'|')}m.fill(118,17,5,1,'=');m.fill(128,15,5,1,'=');m.set(143,21,'H');m.set(147,21,'>');
  for(const [x,y] of [[10,17],[33,11],[60,16],[90,10],[104,7],[126,9],[144,17]])m.set(x,y,'t')},
 hints:[[12,18,'A NEW REGION  ·  MIND THE INK']],
 lore:['HERE LIES EVERY BOOK THAT MENTIONED HER NAME. HE COULD NOT BURN THEM. HE DROWNED THEM INSTEAD.','A CHILD\'S PRIMER, SWOLLEN WITH INK. ON THE FLYLEAF, IN TWO HANDS: "CORVIN AND LISSA. OURS."'],
 arenas:[{x0:112,x1:140,top:3,bot:22,gates:[[112,18,4],[140,18,4]],label:'THE LIBRARIANS RISE',waves:[[['a',120,21],['b',132,21]],[['c',126,21],['e',118,21]],[['w',124,10],['w',130,10],['d',134,21]],[['c',120,21],['a',130,21],['b',126,14]]]}],
 intro:[['raven','A library, drowned on purpose. Someone wanted these words gone.'],['hero','Then they are worth reading.']],after:[]}];
const SIDE0=CHAPTERS.length;CHAPTERS.push(...SIDES);
TOTAL_CHESTS=0;for(const c of CHAPTERS){const mm=buildMap(c);for(const r of mm)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
const EXTRA_N=()=>CHAPTERS.filter((c,i)=>i>=BONUS0&&c.bonus).length;
