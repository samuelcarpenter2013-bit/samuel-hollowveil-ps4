// ===== MEMORIES: what happened to the Archmage's family, shown between chapters =====
// No dialogue: drawn scenes like old paintings, slow camera drift, film grain, a narrator's lines. Each plays once
// (per save) after the chapter it belongs to, before the next one; hold ✕ to skip as with any scene.
// The family: VAEL the Archmage, his wife ILSE, their eldest son ALDRIC, CORVIN, and the youngest, WREN.
//  I    THE LIGHTHOUSE YEARS: a happy house by the sea; Vael teaches Corvin the Veil by candlelight.
//  I·B  BROTHERS: Aldric and Corvin sparring on the beach; Aldric gives him his wooden sword.
//  II   THE RAVEN STAIR: war comes; Aldric falls on the stair. Vael could call him back, and keeps the law. Ilse stops speaking to him.
//  III  THE BELLS: Ilse walks into the sea the next spring. The bells ring for her. Corvin finds her shawl on the rocks.
//  IV   THE GREY FEVER: Wren falls ill. Corvin, fifteen, forges a key to the Veil in secret, night after night.
//  V    THE WORD: the night Wren dies. Corvin begs. Vael says no. A raven lands on the sill.
//  V·C  THE REGENT: Corvin opens the door, crowns himself, and seals his father asleep in the crypt.
const MEMV={id:null,shot:0,t:0,a:0};
const silhouette=(x,y,h,col,kind,o={})=>{const w=h*.32,bob=o.bob||0;g.fillStyle=col;
 if(kind=='man'||kind=='vael'){g.beginPath();g.moveTo(x-w*.55,y);g.lineTo(x-w*.38,y-h*.72+bob);g.lineTo(x+w*.38,y-h*.72+bob);g.lineTo(x+w*.55,y);g.fill();g.beginPath();g.arc(x,y-h*.82+bob,h*.11,0,7);g.fill();
  if(kind=='vael'){R(x+w*.55,y-h*1.02,1.2,h*1.02,col);glow(x+w*.55+.6,y-h*1.02,6,'#7ff6ff',.6)}}
 else if(kind=='woman'){g.beginPath();g.moveTo(x-w*.7,y);g.quadraticCurveTo(x-w*.3,y-h*.4,x-w*.28,y-h*.7+bob);g.lineTo(x+w*.28,y-h*.7+bob);g.quadraticCurveTo(x+w*.3,y-h*.4,x+w*.7,y);g.fill();g.beginPath();g.arc(x,y-h*.8+bob,h*.1,0,7);g.fill();R(x-h*.1,y-h*.82+bob,h*.06,h*.3,col)}
 else{const c=kind=='girl';g.beginPath();g.moveTo(x-w*(c?.62:.45),y);g.lineTo(x-w*.32,y-h*.66+bob);g.lineTo(x+w*.32,y-h*.66+bob);g.lineTo(x+w*(c?.62:.45),y);g.fill();g.beginPath();g.arc(x,y-h*.79+bob,h*.13,0,7);g.fill();if(c){R(x+h*.08,y-h*.86+bob,h*.07,h*.22,col)}}};
const sea=(y,col,t)=>{R(0,y,VW,VH-y,col);for(let i=0;i<14;i++){g.globalAlpha=.25;R(((i*37+t*.2)%(VW+40))-20,y+3+i*5,24+i*2,.6,'#ffffff')}g.globalAlpha=1};
const sky=(a,b,c)=>{const gr=g.createLinearGradient(0,0,0,VH);gr.addColorStop(0,a);gr.addColorStop(.6,b);gr.addColorStop(1,c);g.fillStyle=gr;g.fillRect(0,0,VW,VH)};
const candle=(x,y,t)=>{glow(x,y-6,26+Math.sin(t/7)*2,'#ffb050',.7);R(x-1,y-5,2,6,'#efe6d8');R(x-.5,y-8+Math.sin(t/5)*.4,1,2.5,'#fff2c0')};
const ravenS=(x,y,t,col='#14101a',s=1)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,4*s,2.4*s,0,0,7);g.fill();const w=Math.sin(t/5)*2.4*s;g.beginPath();g.moveTo(x-1,y);g.lineTo(x-9*s,y-1-w);g.lineTo(x-3,y+1);g.fill();g.beginPath();g.moveTo(x+1,y);g.lineTo(x+8*s,y-1+w);g.lineTo(x+3,y+1);g.fill();g.beginPath();g.moveTo(x+4*s,y-1);g.lineTo(x+6.5*s,y);g.lineTo(x+4*s,y+.6);g.fill()};
const snow=(t,n=50)=>{for(let i=0;i<n;i++){const x=(rnd(i*3)*VW+Math.sin(t/40+i)*8)%VW,y=(rnd(i*7)*VH+t*(.3+rnd(i)*.4))%VH;R(x,y,1,1,'rgba(255,255,255,.7)')}};
// each memory: title, palette tint, shots (a drawing function and two lines of narration each)
const MEMS={
 lighthouse:{title:'THE LIGHTHOUSE YEARS',tint:'rgba(255,190,120,.10)',shots:[
  {d:(t)=>{sky('#3a2a4a','#e08a6a','#ffcf9a');g.fillStyle='rgba(255,240,200,.9)';g.beginPath();g.arc(240,118,14,0,7);g.fill();sea(122,'#3a4a6a',t);
    R(60,70,10,52,'#e8e0d0');R(60,78,10,4,'#c84a4a');R(60,92,10,4,'#c84a4a');R(58,64,14,6,'#ffe8a0');glow(65,67,18,'#ffe8a0',.7);
    R(90,100,40,22,'#6a5040');g.fillStyle='#7a3a2a';g.beginPath();g.moveTo(86,100);g.lineTo(110,86);g.lineTo(134,100);g.fill();R(104,108,8,8,'#ffcf7a');glow(108,112,14,'#ffb050',.5)},
   l:['Once, before the Regent, there was a house by the sea with a lighthouse beside it.','The Archmage Vael lived there with his wife, Ilse, and their three children.']},
  {d:(t)=>{sky('#1a1018','#2a1a20','#1a1010');R(40,118,240,4,'#3a2418');R(60,122,4,30,'#3a2418');R(256,122,4,30,'#3a2418');candle(160,118,t);candle(110,118,t);
    const c='#120a0c';silhouette(84,150,58,c,'vael');silhouette(236,150,52,c,'woman');silhouette(124,150,40,c,'boy');silhouette(150,150,34,c,'boy');silhouette(190,150,26,c,'girl')},
   l:['Aldric, the eldest, steady as the lighthouse. Corvin, the quiet one. Wren, the youngest, all laughter.','Every night the candles were lit, and nobody at that table was ever afraid.']},
  {d:(t)=>{sky('#0e0a14','#1a1220','#120c18');candle(150,128,t);for(let i=0;i<12;i++){const a=t/40+i*.52;R(160+Math.cos(a)*30,110+Math.sin(a)*12,1.4,1.4,'#7ff6ff')}glow(160,110,30,'#7ff6ff',.3);
    silhouette(130,150,60,'#120a0c','vael');silhouette(176,150,38,'#120a0c','boy')},
   l:['Corvin learned the Veil from his father by candlelight: how to step between the living and the dead.','And the one law that came with it: the dead must stay where they fall.']}]},
 brothers:{title:'BROTHERS',tint:'rgba(255,210,150,.10)',shots:[
  {d:(t)=>{sky('#6a8ab0','#e8c8a0','#f0dcb0');sea(118,'#4a6a8a',t);R(0,140,VW,40,'#d8c090');const sw=Math.sin(t/10)*4;
    silhouette(130+sw,150,44,'#2a1a14','boy');silhouette(172-sw,150,34,'#2a1a14','boy');g.strokeStyle='#2a1a14';g.lineWidth=1.4;g.beginPath();g.moveTo(140+sw,128);g.lineTo(152+sw,116+Math.sin(t/5)*3);g.stroke();g.beginPath();g.moveTo(164-sw,132);g.lineTo(154-sw,120-Math.sin(t/5)*3);g.stroke()},
   l:['Aldric taught his little brother to hold a sword on the beach below the lighthouse.','Corvin lost every bout, and asked for another, every single day.']},
  {d:(t)=>{sky('#e08a6a','#ffb88a','#ffd8a8');sea(118,'#6a5a7a',t);R(0,140,VW,40,'#c8a878');silhouette(140,150,46,'#2a1a14','boy');silhouette(166,150,34,'#2a1a14','boy');
    R(150,126,12,1.6,'#6a4a30');glow(156,126,10,'#ffd27a',.4)},
   l:['The summer Aldric joined the King\'s guard, he gave Corvin his wooden sword.','"Keep it till I come home," he said.']}]},
 aldric:{title:'THE RAVEN STAIR',tint:'rgba(150,180,220,.12)',shots:[
  {d:(t)=>{sky('#2a3040','#5a6070','#8a8a90');snow(t);R(0,140,VW,40,'#d8dce0');for(let i=0;i<7;i++){R(40+i*36,120,2,22,'#2a2a30');g.fillStyle=i%2?'#6a1a1a':'#2a2a3a';g.fillRect(42+i*36,120,10,7)}
    R(150,138,20,2,'#5a5a64');R(148,132,1.4,8,'#8a8a90')},
   l:['War came down from the north, and the King\'s guard held the Raven Stair for nine days.','Aldric did not come home. They sent back his sword, and nothing else.']},
  {d:(t)=>{sky('#14161e','#22242e','#2a2a34');snow(t,30);R(0,140,VW,40,'#3a3c44');R(140,128,40,12,'#5a5a64');R(138,126,44,3,'#6a6a74');
    silhouette(116,150,58,'#0a0a10','vael');silhouette(206,150,46,'#0a0a10','woman',{bob:4});glow(124,96,18,'#7ff6ff',.35)},
   l:['Vael could have reached through the Veil and called his son back. He did not. The law was the law.','Ilse knelt at the grave until the snow covered her. After that winter, she never spoke to him again.']}]},
 ilse:{title:'THE BELLS',tint:'rgba(140,190,200,.12)',shots:[
  {d:(t)=>{sky('#2a3a48','#4a6070','#6a7a84');sea(110,'#2a3a48',t);R(240,40,22,72,'#3a3a44');R(236,36,30,6,'#2a2a34');const sw=Math.sin(t/12)*3;g.fillStyle='#8a7040';g.beginPath();g.arc(251+sw,60,6,Math.PI,0);g.fill();
    silhouette(90+t*.08,112,40,'#101418','woman')},
   l:['The next spring, Ilse walked out along the rocks at dawn and kept walking, into the sea.','The bells of the drowned town rang for her all that morning. No one had touched the ropes.']},
  {d:(t)=>{sky('#3a4650','#6a7a84','#8a949a');sea(116,'#3a4a58',t);R(60,124,90,26,'#2a2a30');R(120,120,40,10,'#2a2a30');g.fillStyle='#c8506a';g.beginPath();g.moveTo(126,120);g.quadraticCurveTo(140,112,152,122);g.lineTo(146,126);g.fill();
    silhouette(196,150,36,'#101418','boy')},
   l:['Corvin found her red shawl caught on the rocks. He carried it home and hid it under his bed.','He was thirteen. He decided then that the law his father kept was wrong.']}]},
 fever:{title:'THE GREY FEVER',tint:'rgba(255,140,80,.10)',shots:[
  {d:(t)=>{sky('#140a08','#2a1208','#3a1a0a');glow(110,120,60,'#ff6a2a',.55+.1*Math.sin(t/4));R(96,128,30,10,'#3a3a40');R(102,122,18,6,'#4a4a50');
    silhouette(150,150,44,'#0a0604','boy');g.strokeStyle='#0a0604';g.lineWidth=1.6;g.beginPath();g.moveTo(144,124);g.lineTo(122,116+Math.abs(Math.sin(t/6))*8);g.stroke();
    const kx=112,ky=118;glow(kx,ky,10,'#ffd27a',.8);R(kx-4,ky-.6,8,1.2,'#ffe7a0');R(kx+3,ky-2,1.2,4,'#ffe7a0')},
   l:['Then the grey fever came. Wren caught it first, and the healers shook their heads.','Every night, while his father slept, Corvin crept to the foundry and tried to forge a key to the Veil.']},
  {d:(t)=>{sky('#120c10','#1e141a','#24181e');R(60,126,90,8,'#3a2418');R(62,118,86,8,'#c8b89a');R(64,114,14,7,'#e8dcc4');silhouette(72,120,14,'#8a6a5a','girl');candle(170,124,t);
    silhouette(200,150,40,'#0a0608','boy');R(186,120,10,2,'#ffd27a');glow(190,121,8,'#ffd27a',.4)},
   l:['"I am making something," he told his sister. "Something that will keep you here."','Wren laughed, and coughed, and said he was the cleverest boy in the world.']}]},
 word:{title:'THE WORD',tint:'rgba(255,170,110,.12)',shots:[
  {d:(t)=>{sky('#120a06','#1e120a','#24160c');const wx=250,wy=70;R(wx,wy,34,44,'#2a3a5a');R(wx+16,wy,2,44,'#120a06');R(wx,wy+21,34,2,'#120a06');
    R(40,126,100,8,'#3a2418');R(42,118,96,8,'#c8b89a');R(44,114,14,7,'#e8dcc4');candle(30,124,t);glow(70,110,60,'#ffb060',.25);
    silhouette(150,150,40,'#0a0604','boy',{bob:Math.sin(t/8)});silhouette(214,150,62,'#0a0604','vael')},
   l:['On the last night, Corvin knelt at his father\'s feet and begged him to open the Veil, just once, for her.','"I cannot," said the Archmage. "The dead must stay where they fall. Even her. Even now."']},
  {d:(t)=>{sky('#0a0606','#140c0a','#1a100c');const wx=250,wy=70;R(wx,wy,34,44,'#1a2234');R(wx+16,wy,2,44,'#0a0606');R(wx,wy+21,34,2,'#0a0606');ravenS(wx+17,wy+44,t*.3,'#060406',1.4);
    R(40,126,100,8,'#2a1810');R(42,118,96,8,'#8a7a6a');R(44,114,14,7,'#a89a8a');glow(30,118,10+Math.max(0,20-t*.1),'#ffb060',Math.max(0,.6-t*.003));
    silhouette(150,150,40,'#050304','boy')},
   l:['Wren died a little before dawn. The candle went out on its own.','When the sun came up, a black raven was sitting on the windowsill, watching her brother. It never left him again.']}]},
 regent:{title:'THE REGENT',tint:'rgba(200,120,255,.12)',shots:[
  {d:(t)=>{sky('#0a0414','#2a0a3a','#4a1060');R(150,30,20,150,'#120818');g.fillStyle='#120818';g.beginPath();g.moveTo(146,30);g.lineTo(160,4);g.lineTo(174,30);g.fill();
    const r=20+Math.sin(t/20)*3;glow(228,52,r*3,'#a040ff',.6);g.fillStyle='#e0b0ff';g.beginPath();g.ellipse(228,52,r*.7+2,r+2,0,0,7);g.fill();g.fillStyle='#0a0010';g.beginPath();g.ellipse(228,52,r*.7,r,0,0,7);g.fill();for(let i=0;i<8;i++){const k=((t/60+i/8)%1);g.globalAlpha=1-k;R(228+Math.cos(i)*k*60,52+Math.sin(i*1.7)*k*40,1.4,1.4,'#e8d0ff');g.globalAlpha=1}if(t%90<4)R(0,0,VW,VH,'rgba(255,240,255,.2)');
    silhouette(160,30,26,'#000000','man')},
   l:['Years later, the key was finished. Corvin climbed the highest spire in the kingdom and opened the door.','The dead came walking home. He put on the old crown, and called himself Regent.']},
  {d:(t)=>{sky('#06040a','#0e0a14','#120e1a');R(110,120,100,24,'#2a2434');R(106,116,108,6,'#3a3444');glow(160,118,50,'#7ff6ff',.2);silhouette(160,118,50,'rgba(127,246,255,.18)','vael');
    silhouette(240,150,52,'#000000','man');glow(234,100,14,'#a040ff',.5)},
   l:['His father came to stop him. Corvin could not bring himself to kill him.','So he sealed the Archmage in a crypt beneath the earth, asleep. Three hundred years went by.']}]}};
// which memory follows which chapter
const MEM_AFTER={};
MEM_AFTER[0]='lighthouse';MEM_AFTER[1]='aldric';MEM_AFTER[2]='ilse';MEM_AFTER[3]='fever';MEM_AFTER[4]='word';
if(typeof STORY3_0!='undefined'){MEM_AFTER[STORY3_0]='brothers';MEM_AFTER[STORY3_0+3]='regent'}
// drawing: an old painting, framed by the letterbox, drifting slowly, with grain and a soft vignette
{const _dc=drawCut;drawCut=function(){const M=MEMS[MEMV.id];if(M&&MEMV.a>0){const sh=M.shots[MEMV.shot];if(sh){g.save();g.globalAlpha=MEMV.a;
  const z=1+MEMV.t*.00025,dx=-MEMV.t*.03;g.translate(VW/2,VH/2);g.scale(z,z);g.translate(-VW/2+dx,-VH/2);try{sh.d(MEMV.t)}catch(e){}g.restore();
  g.save();g.globalAlpha=MEMV.a;R(0,0,VW,VH,M.tint);const vg=g.createRadialGradient(VW/2,VH/2,VH*.3,VW/2,VH/2,VW*.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=vg;g.fillRect(0,0,VW,VH);
  for(let i=0;i<40;i++){R(rnd(tick*1.3+i)*VW,rnd(tick*2.1+i*3)*VH,1,1,`rgba(255,240,220,${.06+rnd(i+tick)*.08})`)}if(tick%37<2)R(rnd(tick)*VW,0,.6,VH,'rgba(255,240,220,.08)');
  if(MEMV.cap&&MEMV.ca>0){const L=wrapLine(MEMV.cap,58);g.globalAlpha=MEMV.a*MEMV.ca;L.forEach((l,i)=>{const y=VH-31+(i-(L.length-1))*9;serif(l,VW/2+.6,y+.6,6.6,'#000000');serif(l,VW/2,y,6.6,'#f4ead8')})}g.restore()}}_dc()}}
function playMemory(id,done){const M=MEMS[id];if(!M){done();return}MEMV.id=id;MEMV.a=0;MEMV.shot=0;MEMV.t=0;const prevSong=songName;try{playSong('home')}catch(e){}
 const steps=[{d:1,f:C=>{C.hide=true;C.act=[];C.dark=1;C.lbT=1}},
  {d:70,f:(C,t,k)=>{C.title={n:'A MEMORY',t:M.title,s:'',a:Math.min(1,t/14,(70-t)/14)}}},{d:1,f:C=>{C.title=null}}];
 M.shots.forEach((sh,i)=>{const per=150;
  steps.push({d:per*2,f:(C,t)=>{MEMV.shot=i;MEMV.t=t;MEMV.a=Math.min(1,t/30,(per*2-t)/30);C.dark=0;C.cap=null;const tt=t%per;MEMV.cap=sh.l[t<per?0:1];MEMV.ca=Math.max(0,Math.min(1,tt/16,(per-tt)/16))}})});
 steps.push({d:20,f:(C,t,k)=>{MEMV.a=0;C.cap=null;C.dark=k}});
 playCut(steps,()=>{MEMV.id=null;MEMV.a=0;MEMV.cap=null;try{if(prevSong)playSong(prevSong)}catch(e){}done()},{cleanup:()=>{MEMV.id=null;MEMV.a=0}})}
// play the memory once, when the chapter it follows is finished
{const _nc=nextChapter;nextChapter=function(){const id=CD&&!CD.mode&&!CD.edit?MEM_AFTER[CH]:null;cxHome&&cxHome();CX.mems=CX.mems||[];
 if(id&&!CX.mems.includes(id)&&state=='play'){CX.mems.push(id);saveX();playMemory(id,()=>{state='play';_nc()});return}_nc()}}
