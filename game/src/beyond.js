// ===== the expansion: new enemies, three new guardians, the arc beyond the door, Boss Rush and Endless Survival =====

// ---------------- tinted sprites (new foes and guardians wear old bones in new colours) ----------------
{const _spr=spr;spr=function(name,pose,i=0,mode=''){if(!mode||(mode[0]!='#'&&mode!='sil'))return _spr(name,pose,i,mode);
 const k=name+'|'+pose+'|'+i+'|'+mode;let c=SCACHE.get(k);if(c)return c;const base=_spr(name,pose,i),[c2,x]=cv(base.width,base.height);x.drawImage(base,0,0);
 if(mode=='sil'){x.globalCompositeOperation='source-in';x.fillStyle='#05020a';x.fillRect(0,0,c2.width,c2.height)}
 else{x.globalCompositeOperation='source-atop';x.globalAlpha=.5;x.fillStyle=mode;x.fillRect(0,0,c2.width,c2.height);x.globalAlpha=1}
 SCACHE.set(k,c2);return c2}}

// ---------------- four new foes, built on the old ones' bodies with new tricks ----------------
// map letters: k ash knight, y veil stalker, n bombardier, q iron sentinel, z grave hound
const VARS={
 k:{base:'a',name:'ASH KNIGHT',hp:11,chase:1.5,tint:'#ff6a3a'},
 y:{base:'w',name:'VEIL STALKER',hp:6,tint:'#b070ff'},
 n:{base:'b',name:'BOMBARDIER',hp:5,tint:'#ffb347'},
 q:{base:'e',name:'IRON SENTINEL',hp:20,tint:'#8aa8d0',scale:1.35,hw:8,hh:12,chase:.6},
 z:{base:'d',name:'GRAVE HOUND',hp:6,tint:'#8affc8',chase:2.5}};
for(const [c,v] of Object.entries(VARS))EK[c]=Object.assign({},EK[v.base],v);
for(const [c,v] of Object.entries(VARS))ETYPE[c]=ETYPE[v.base];
{const _sf=spawnFoe;spawnFoe=function(c,x,feetY,alert){const f=_sf(c,x,feetY,alert);if(VARS[c]){f.var=c;f.kind=VARS[c].base}return f}}
let REVIVE=[];
{const _kf=killFoe;killFoe=function(f){_kf(f);if(f.var=='z'&&!f.revived&&f!==host){REVIVE.push({o:f.origin,x:f.x,y:f.y+f.hh,t:70,arena:f.arena})}}}
{const _fu=foeUpdate;foeUpdate=function(f){const nShots=shots.length;_fu(f);if(!f.var||f===host)return;const tg=foeTarget();
 if(f.var=='k'&&f.st=='atk'&&f.at==1)shots.push({k:'wave',x:f.x+f.face*14,y:f.y+f.hh-5,vx:f.face*3,vy:0,r:5,dmg:1,life:50,c:'#ff8a3a',ground:1,from:f});
 if(f.var=='q'&&f.st=='atk'&&f.at==1){slamFx(f.x+f.face*16,f.y+f.hh,false);for(const s of [-1,1])shots.push({k:'wave',x:f.x+s*16,y:f.y+f.hh-5,vx:s*2.4,vy:0,r:6,dmg:1,life:60,c:'#bfd8ff',ground:1,from:f})}
 if(f.var=='n')for(let j=nShots;j<shots.length;j++){const s=shots[j];if(s.from===f&&s.k=='arrow'&&tg){const dx=tg.x-f.x;Object.assign(s,{k:'glob',vx:clamp(dx/44,-3.6,3.6),vy:-4.3,g:.17,r:4,c:'#ff8a3a',life:200})}}
 if(f.var=='y'&&tg&&f.alert>0){f.blink=(f.blink||0)+1;if(f.blink>170){f.blink=0;burst(f.x,f.y,'#b070ff',16,1.8,24,0,true);f.x=clamp(tg.x-(tg.face||1)*44,16,MW*T-16);f.y=tg.y-26;burst(f.x,f.y,'#e0b0ff',16,1.8,24,0,true);sfx('tele')}}}}
{const _up=update;update=function(k){_up(k);for(const r of REVIVE){if(--r.t==0){const f=spawnFoe(r.o[0],r.x,r.y,true);f.revived=true;f.arena=r.arena;burst(f.x,f.y,'#8affc8',20,2,30,0,true);sfx('summon')}}REVIVE=REVIVE.filter(r=>r.t>0)}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);REVIVE=[]}}

// ---------------- three new guardians ----------------
Object.assign(BK,{
 bell:{spr:'warden',hp:90,hw:15,hh:27,name:'THE DROWNED BELLRINGER',p2:.45,ai:'warden',tint:'#5fd8c8',p2msg:'THE BELL TOLLS FOR YOU'},
 shepherd:{spr:'corvin',hp:150,hw:9,hh:20,name:'THE HOLLOW SHEPHERD',p2:.5,fly:1,ai:'corvin',tint:'#e8e8ff',p2msg:'THE SHEPHERD CALLS ITS FLOCK'},
 doorkeeper:{spr:'colossus',hp:190,hw:22,hh:35,name:'DEATH\'S DOORKEEPER',p2:.5,ai:'colossus',tint:'#8a4aff',song:'final',p2msg:'THE DOOR BEHIND IT SHUDDERS'}});
Object.assign(ETYPE,{bell:'STEEL',shepherd:'SPIRIT',doorkeeper:'SHADOW'});
const NEWBOSSES=[['bell','THE BELLRINGER','#5fd8c8'],['shepherd','THE SHEPHERD','#e8e8ff'],['doorkeeper','THE DOORKEEPER','#8a4aff']];
{const _bu=bossUpdate;bossUpdate=function(b){_bu(b);if(b.dead||b.intro||!arena)return;const tg=bossTarget();if(!tg)return;b.tk=(b.tk||0)+1;
 if(b.id=='bell'&&b.tk%150==75){// a toll: rings of water both ways, and spray from above
  sfx('chain');addShake(8);for(const s of [-1,1])shots.push({k:'wave',x:b.x+s*20,y:b.y+b.hh-5,vx:s*2.8,vy:0,r:6,dmg:1,life:80,c:'#8ff8e8',ground:1});
  if(b.phase==2)for(let i=0;i<3;i++)shots.push({k:'shardfall',x:clamp(tg.x+(i-1)*36,arena.x0*T+16,arena.x1*T-8),y:arena.top*T+10,vx:0,vy:5,r:4,dmg:1,life:120,tele:36+i*8,c:'#8ff8e8'})}
 if(b.id=='shepherd'&&b.st=='summon'&&b.at==30){spawnFoe('y',b.x,b.y-20,true);sfx('summon')}
 if(b.id=='doorkeeper'&&b.tk%200==100){for(let i=0;i<(b.phase==2?3:2);i++){const a=-1.57+(i-.5)*1.1;shots.push({k:'orb',x:b.x,y:b.y-b.hh+20,vx:Math.cos(a)*1.8,vy:Math.sin(a)*1.8,r:5,dmg:1,life:240,home:140,c:'#b070ff',parry:1})}sfx('orb')}}}
{const _bd=bossDefeat;bossDefeat=function(){const id=boss&&boss.id;_bd();if(!id||(CD&&CD.mode)||CX['got_'+id]||!BK[id].tint)return;CX['got_'+id]=1;if(id=='doorkeeper')grant('mana');else grant('mask')}}
{const _db=drawBoss;drawBoss=function(b){if(b.k.tint)glow(b.x,b.y-b.hh*.3,b.hh*2,b.k.tint,.35);_db(b)}}

// ---------------- beyond the door: three themes ----------------
Object.assign(THEMES,{
 shore:{stone:'#4a5262',top:'#dfe6f2',moss:'#8a9ab8',sky:['#0c1018','#2a3448','#8a96b0'],far:'#2a3242',mid:'#1a2030',accent:'#e8f0ff',amb:.5,amc:'#080a10',weather:'ash',liquid:'water',dust:'#c8d0e0',moon:'#ffffff'},
 names:{stone:'#4a4a3a',top:'#d8d0a0',moss:'#8a9a5a',sky:['#0a0a06','#262614','#6a6a3a'],far:'#26261a',mid:'#16160e',accent:'#fff0b0',amb:.48,amc:'#060604',weather:'feathers',liquid:'veil',dust:'#c8c098',moon:'#fff8d8'},
 lastdoor:{stone:'#3a2a52',top:'#c8a8ff',moss:'#6a4a9a',sky:['#06030c','#1e1036','#5a2a8a'],far:'#1a0e30',mid:'#0e0820',accent:'#d8b8ff',amb:.52,amc:'#05020a',weather:'redash',liquid:'veil',dust:'#b098d8',moon:'#f0e0ff',storm:1}});
{const _bg=bgLayers;bgLayers=function(name){if(!['shore','names','lastdoor'].includes(name))return _bg(name);const k='bg'+name;if(ART[k])return ART[k];const th=THEMES[name];
 for(const q in ART)if(/^(bg|shaft|mist)/.test(q))delete ART[q];const mk=()=>{const [c,x]=cv(WVW*WS,WVH*WS);x.scale(WVW*WS/320,WVH*WS/180);return [c,x]};const [sky,s]=mk(),[far,f]=mk(),[mid,m]=mk();
 const W=(ctx,fn)=>{for(const o of [-320,0,320]){ctx.save();ctx.translate(o,0);fn(ctx);ctx.restore()}};
 const gr=s.createLinearGradient(0,0,0,180);gr.addColorStop(0,th.sky[0]);gr.addColorStop(.6,th.sky[1]);gr.addColorStop(1,th.sky[2]);s.fillStyle=gr;s.fillRect(0,0,320,180);
 for(let i=0;i<140;i++){s.fillStyle=i%6?'rgba(255,255,255,.3)':'rgba(255,255,255,.8)';s.fillRect(rnd(i+7)*320,rnd(i+77)*130,i%11?.5:1,i%11?.5:1)}
 if(name=='shore'){// a pale sun that gives no warmth, a still sea, broken piers
  const h=s.createRadialGradient(250,60,6,250,60,90);h.addColorStop(0,'#ffffff55');h.addColorStop(1,'#ffffff00');s.fillStyle=h;s.fillRect(0,0,320,180);s.fillStyle='#f4f6ff';s.beginPath();s.arc(250,60,16,0,7);s.fill();
  s.fillStyle='#5a6478';s.fillRect(0,128,320,52);for(let i=0;i<40;i++){s.fillStyle='rgba(255,255,255,.15)';s.fillRect(rnd(i*3)*320,130+rnd(i*5)*48,6+rnd(i)*20,.5)}
  W(f,c=>{c.fillStyle=th.far;for(let i=0;i<5;i++){const x=i*64+10;c.fillRect(x,96,4,40);c.fillRect(x+20,104,4,32);c.fillRect(x-4,96,30,3)}});
  W(m,c=>{c.fillStyle=th.mid;for(let i=0;i<3;i++){const x=i*110+30;c.beginPath();c.moveTo(x,180);c.lineTo(x+14,110);c.lineTo(x+40,104);c.lineTo(x+56,180);c.fill();c.fillRect(x+18,90,18,20);c.beginPath();c.arc(x+27,90,9,Math.PI,0);c.fill()}})}
 else if(name=='names'){// the orchard: every tree bears a name
  s.fillStyle='rgba(255,250,210,.08)';for(let i=0;i<5;i++)s.fillRect(0,40+i*24,320,10);
  W(f,c=>{for(let i=0;i<8;i++){const x=i*40+12,h=60+rnd(i)*40;c.fillStyle=th.far;c.fillRect(x,180-h,5,h);c.beginPath();c.ellipse(x+2,180-h,18,14,0,0,7);c.fill()}});
  W(m,c=>{for(let i=0;i<4;i++){const x=i*80+30;c.fillStyle=th.mid;c.fillRect(x,96,8,84);c.beginPath();c.ellipse(x+4,96,30,22,0,0,7);c.fill();for(let k=0;k<5;k++){c.fillStyle='#e8d88a';c.fillRect(x-18+k*9,100+rnd(i+k)*10,1.5,3)}}})}
 else{// the last door: a small plain door hanging in a violet storm
  for(let r=80;r>6;r-=6){s.strokeStyle=`rgba(200,160,255,${.04+(80-r)/500})`;s.lineWidth=2;s.beginPath();s.ellipse(160,70,r,r*.5,0,0,7);s.stroke()}
  s.fillStyle='#120820';s.fillRect(150,44,20,34);s.fillStyle='#fff0c8';s.fillRect(158,58,4,4);
  W(f,c=>{c.fillStyle=th.far;for(let i=0;i<6;i++){const x=i*56+8;c.beginPath();c.moveTo(x,180);c.lineTo(x+10,120-rnd(i)*30);c.lineTo(x+22,180);c.fill()}});
  W(m,c=>{c.fillStyle=th.mid;for(let i=0;i<4;i++){const x=i*84;for(let k=0;k<10;k++)c.fillRect(x+30+k*3,180-k*9,10,3)}})}
 const fog=(ctx,y,col,a)=>{const g2=ctx.createLinearGradient(0,y-30,0,y+20);g2.addColorStop(0,col+'00');g2.addColorStop(.6,col+a);g2.addColorStop(1,col+'00');ctx.fillStyle=g2;ctx.fillRect(0,y-30,320,50)};fog(f,170,th.accent,'28');
 return ART[k]=[sky,far,mid]}}

// ---------------- beyond the door: the levels ----------------
// a guardian arena shared by all three: 96..132, one gate behind you, the key drops at 126
const POST_ARENA=(m)=>{for(let y=18;y<22;y++)m.set(96,y,'|');m.fill(104,17,5,1,'=');m.fill(121,17,5,1,'=');m.fill(112,13,5,1,'=');m.set(131,21,'>')};
const POST=[
{num:'VII',title:'THE PALE SHORE',sub:'Where the dead first stand, and do not know it',theme:'shore',music:'vault',w:136,h:26,post:1,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(12,21,'r');
  m.fill(18,22,5,1,'~');m.set(24,16,'y');m.set(30,21,'k');
  m.fill(36,19,4,3,'#');m.fill(41,16,4,6,'#');m.set(43,15,'n');m.fill(46,14,6,1,'=');
  m.fill(54,22,14,1,'^');m.fill(56,19,2,1,'F');m.fill(61,18,2,1,'F');m.fill(65,19,2,1,'F');
  m.set(66,21,'r');m.set(72,21,'z');m.set(76,21,'z');m.set(82,21,'C');m.set(86,21,'H');m.set(90,21,'q');
  POST_ARENA(m);for(const [x,y] of [[6,17],[28,16],[48,10],[70,17],[84,17],[100,14],[128,14]])m.set(x,y,'t')},
 hints:[],
 lore:['A NAME WRITTEN IN THE SAND, OVER AND OVER, BY SOMEONE WHO WAS AFRAID OF FORGETTING IT.','THE SEA HERE IS EVERY TEAR SHED AT EVERY FUNERAL. IT DOES NOT MOVE. IT IS WAITING.'],
 arenas:[{x0:96,x1:132,top:3,bot:22,gates:[[96,18,4]],boss:'bell',bossAt:[118,21],shard:[126,21],card:['THE DROWNED BELLRINGER','He Rang for Every Death'],
  intro:[['N','A shape rises out of the still sea: a bell for a head, a rope for a spine.'],['hero','It has rung for every soul Corvin sent here.'],['hero','Then let it ring for me, once, and be done.']],
  outro:[['N','The bell cracks. For the first time in three hundred years, the shore is quiet.'],['hero','Wren... if you can hear me, tell him to keep the candle lit.']]}],
 intro:[['N','Beyond the door there is no sky. Only a shore of white sand, and a sea that does not move.'],['hero','So this is where they go.'],['N','Somewhere under the water, a bell rings. It rings for every death.']],
 after:[['hero','A key of white glass. It hums the way the shards did.'],['hero','This side of the door has a lock of its own. I mean to find it.']]},
{num:'VIII',title:'THE ORCHARD OF NAMES',sub:'Every tree bears one name, carved deep',theme:'names',music:'orchard',w:136,h:26,post:1,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(13,21,'r');
  m.set(20,21,'z');m.fill(26,19,4,1,'=');m.fill(32,16,4,1,'=');m.fill(38,13,4,1,'=');m.set(39,12,'n');
  m.fill(42,13,12,9,'#');m.set(46,12,'C');m.set(50,12,'r');m.set(56,16,'y');m.set(62,21,'k');m.fill(66,22,5,1,'~');m.set(74,21,'q');
  m.fill(78,19,4,3,'#');m.fill(83,16,4,6,'#');m.fill(88,13,6,9,'#');m.set(90,12,'H');m.set(80,15,'y');
  POST_ARENA(m);for(const [x,y] of [[6,17],[24,15],[44,9],[60,17],[76,17],[90,9],[128,14]])m.set(x,y,'t')},
 hints:[],
 lore:['A TREE WITH A CHILD\'S NAME. SOMEONE HAS TIED A RIBBON AROUND IT. THE RIBBON IS NEW.','THE SHEPHERD COUNTS EVERY NIGHT. THE COUNT IS NEVER THE SAME TWICE, AND IT IS NEVER SMALLER.'],
 arenas:[{x0:96,x1:132,top:3,bot:22,gates:[[96,18,4]],boss:'shepherd',bossAt:[118,15],shard:[126,21],card:['THE HOLLOW SHEPHERD','Keeper of the Lost Flock'],
  intro:[['N','A tall figure in a pale cloak, a crook of bone in its hand.'],['hero','You herd them. He sent them, and you herd them.'],['N','The shepherd does not speak. It only counts. And you are one too many.']],
  outro:[['N','The crook breaks. Between the trees, the souls look up one by one, as if waking.'],['hero','Go home, all of you. The door will stay open a little longer.']]}],
 intro:[['N','Past the shore, an orchard. Every tree bears a single name, carved deep into the bark.'],['hero','Some of these I know. Students. Friends.'],['N','Something walks between the trees, counting.']],
 after:[['hero','Another key. The last lock is close now.']]},
{num:'IX',title:'THE LAST DOOR',sub:'A small, plain door that leads back',theme:'lastdoor',music:'spire',w:136,h:26,post:1,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(12,21,'r');
  m.set(20,21,'q');m.fill(26,22,6,1,'~');m.set(36,16,'y');m.set(38,21,'k');m.set(44,21,'k');
  m.fill(50,22,16,1,'^');m.fill(52,19,2,1,'F');m.fill(57,18,2,1,'F');m.fill(62,19,2,1,'F');
  m.set(70,21,'n');m.set(74,21,'r');m.set(78,21,'C');m.set(84,21,'z');m.set(88,21,'q');m.set(90,16,'y');
  POST_ARENA(m);for(const [x,y] of [[6,17],[24,16],[46,16],[68,17],[80,17],[100,14],[128,14]])m.set(x,y,'t')},
 hints:[],
 lore:['THE DOOR IS SMALL ENOUGH FOR A CHILD. THE HANDLE IS WORN SMOOTH ON THE INSIDE.','WHATEVER GUARDS IT HAS BEEN WAITING SINCE THE FIRST DEATH FOR SOMEONE TO TRY.'],
 arenas:[{x0:96,x1:132,top:3,bot:22,gates:[[96,18,4]],boss:'doorkeeper',bossAt:[120,21],shard:[126,21],final:2,card:['DEATH\'S DOORKEEPER','What Holds the Door'],
  intro:[['N','It has no face. It has been waiting since the first death for someone to try.'],['hero','I held your door shut for them. Now hold this one open for me.']],
  outro:[['N','The doorkeeper kneels. Behind it, the small door swings open on a grey dawn.'],['hero','Wren. Corvin. I did not say goodbye properly, the first time.'],
   ['N','At the foot of the tower the candle flickers... and a second shadow falls beside the first.'],['raven','...You came back.'],['hero','I was told no once. I learned from it.']]}],
 intro:[['N','At the edge of the orchard stands a second door, small and plain. A child could open it.'],['hero','This one leads back. And something is standing in front of it.']],
 after:[]}];
const POST0=CHAPTERS.length;CHAPTERS.push(...POST);
// where the story goes: VII -> VIII -> IX; for saving, the arc counts as past the last chapter
{const _m=mainOf;mainOf=function(i){const c=CHAPTERS[i];return c&&c.post?MAINN-1:_m(i)}}
{const _n=nextOf;nextOf=function(i){const c=CHAPTERS[i];if(c&&c.post)return i+1<POST0+POST.length?i+1:CHAPTERS.length;return _n(i)}}
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.post){const n=nextOf(CH);if(n>=POST0+POST.length)return;sfx('select');fade(()=>{CS=newProgress();loadChapter(n);save();fadeIn();playSong(CD.music);playCut(introCut(),()=>talk(CD.intro,()=>{state='play';banner=['CHAPTER '+CD.num,CD.title,CD.sub];bannerT=260}))});state='trans';return}_nc()}}
const beyondOpen=()=>!!(CX.beyond||loadSave()?.top>=MAINN-1&&CX.ended);
// the first ending opens the arc; the second ending closes the tale
let ENDING2=false;
{const _f=finishArena;finishArena=function(a){if(a.final==2){ENDING2=true;CX.ended2=true;saveX();state='end';endT=0;playSong('ending');save();return}if(a.final){CX.ended=true;CX.beyond=true;saveX()}_f(a)}}
{const _rn=render;render=function(){if(state=='end'&&ENDING2){g.setTransform(SC,0,0,SC,0,0);drawTitleBG();R(0,0,VW,VH,`rgba(0,0,0,${Math.min(.55,endT/200)})`);const a=Math.min(1,endT/120);g.globalAlpha=a;drawLogo(54);
 serif('The door is open both ways now.',104,98,8,'#efe6d8',undefined,true);serif('THE TALE IS WHOLE',104,118,8,'#ffd9a0');serif('Thank you for walking it to the end',104,134,6.5,'#c9b9b0',undefined,true);if(endT>200)serif(padOn?'PRESS ✕':'PRESS SPACE',104,160,6.5,'#a9939a');g.globalAlpha=1;if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}_rn()}}
{const _st=step;step=function(k){if(state!='end')ENDING2=state=='end'&&ENDING2;_st(k)}}

// ---------------- modes: Boss Rush and Endless Survival ----------------
const RUSHLIST=['warden','colossus','corvin','bell','shepherd','doorkeeper'];
const MODE_ARENA={x0:2,x1:57,top:3,bot:22,gates:[]};
function modeMap(m){m.fill(0,0,60,3,'#');m.fill(0,0,2,26,'#');m.fill(58,0,2,26,'#');m.fill(0,22,60,4,'#');m.set(6,21,'S');m.fill(12,17,6,1,'=');m.fill(42,17,6,1,'=');m.fill(27,13,6,1,'=');for(const x of [8,22,38,52])m.set(x,16,'t')}
CHAPTERS.push({num:'✦',title:'BOSS RUSH',sub:'Every guardian, one after another',theme:'spire',music:'boss',w:60,h:26,mode:'rush',hints:[],lore:[],intro:[],after:[],build:modeMap,
 arenas:[{...MODE_ARENA,boss:'warden',bossAt:[40,21],card:['',''],intro:[['N','Every guardian you have ever faced is waiting. One after another, without rest.']],outro:[]}]});
const RUSH_CH=CHAPTERS.length-1;
CHAPTERS.push({num:'✦',title:'ENDLESS SURVIVAL',sub:'How long can you hold the line?',theme:'foundry',music:'gauntlet',w:60,h:26,mode:'surv',hints:[],lore:[],intro:[],after:[],build:modeMap,
 arenas:[{...MODE_ARENA,label:'HOLD THE LINE',waves:[[['a',40,21]]]}]});
const SURV_CH=CHAPTERS.length-1;
let MODE=null;
function bestOf(k){try{return JSON.parse(localStorage.getItem('hollowveil-best')||'{}')[k]}catch(e){return null}}
function setBest(k,v,better){try{const b=JSON.parse(localStorage.getItem('hollowveil-best')||'{}');if(b[k]==null||better(v,b[k])){b[k]=v;localStorage.setItem('hollowveil-best',JSON.stringify(b));return true}}catch(e){}return false}
function startMode(kind){MODE={kind,t:0,n:0,done:false};const i=kind=='rush'?RUSH_CH:SURV_CH;if(kind=='rush'){CHAPTERS[i].arenas[0].boss=RUSHLIST[0];CHAPTERS[i].arenas[0].card=[BK[RUSHLIST[0]].name,'GUARDIAN 1 OF '+RUSHLIST.length]}
 else CHAPTERS[i].arenas[0].waves=[survWave(0)];CS=newProgress();startChapter(i,false)}
function survWave(n){const pool=['a','d','b',...(n>=2?['w','e','k','z']:[]),...(n>=5?['c','n','y','q']:[])],cnt=Math.min(9,2+Math.floor(n*.7)),W=[];
 for(let i=0;i<cnt;i++){const c=pool[Math.floor(rnd(n*31+i*7.7)*pool.length)],fly=c=='w'||c=='y';W.push([c,6+Math.floor(rnd(n*13+i*3.3)*48),fly?15:21])}return W}
function endMode(win){if(!MODE||MODE.done)return;MODE.done=true;let line;
 if(MODE.kind=='rush'){const s=(MODE.t/60).toFixed(1);if(win){const nb=setBest('rush',+s,(a,b)=>a<b);line=['BOSS RUSH CLEARED',s+' SECONDS'+(nb?'  ·  NEW BEST':'  ·  BEST '+bestOf('rush'))]}else line=['THE RUSH ENDS','GUARDIAN '+(MODE.n+1)+' OF '+RUSHLIST.length]}
 else{const nb=setBest('surv',MODE.n,(a,b)=>a>b);line=['THE LINE BROKE',MODE.n+' WAVES HELD'+(nb?'  ·  NEW BEST':'  ·  BEST '+bestOf('surv'))]}
 card(line[0],line[1]);sfx(win?'shard':'death');setTimeout(()=>{fade(()=>{MODE=null;state='title';sub='extras';menuSel=0;fadeIn();songName='';playSong('title')})},3200)}
{const _f=finishArena;finishArena=function(a){if(CD&&CD.mode=='rush'&&MODE&&!MODE.done){MODE.n++;if(MODE.n>=RUSHLIST.length){a.state='done';arena=null;boss=null;endMode(true);return}
  const id=RUSHLIST[MODE.n];a.boss=id;a.card=[BK[id].name,'GUARDIAN '+(MODE.n+1)+' OF '+RUSHLIST.length];a.state='idle';arena=null;camB=null;boss=null;me.hp=Math.min(me.maxHp,me.hp+2);me.mana=99;say('THE NEXT GUARDIAN COMES',90);return}
 _f(a)}}
{const _au=arenaUpdate;arenaUpdate=function(){if(CD&&CD.mode=='surv'&&arena&&MODE&&!MODE.done){const a=arena;if(a.wave>=0&&a.wave>=a.waves.length-1&&!foes.some(f=>f.arena===a)){MODE.n=a.waves.length;a.waves.push(survWave(a.waves.length));
  if(MODE.n%3==0){me.hp=Math.min(me.maxHp,me.hp+1);say('WAVE '+MODE.n+' HELD  ·  A MASK MENDS',90)}else say('WAVE '+MODE.n+' HELD',70)}}_au()}}
{const _up=update;update=function(k){_up(k);if(MODE&&!MODE.done&&CD&&CD.mode){MODE.t++;if(CD.mode=='rush'&&arena==null&&!boss&&state=='play'){const a=arenas[0];if(a&&a.state=='idle')startArena(a)}}}}
{const _rs=respawnAtShrine;respawnAtShrine=function(){if(CD&&CD.mode&&MODE){endMode(false);return}_rs()}}
{const _sv=save;save=function(){if(CD&&CD.mode)return;_sv()}}
{const _dh=drawHUD;drawHUD=function(){_dh();if(!MODE||!CD||!CD.mode)return;const s=CD.mode=='rush'?'TIME '+(MODE.t/60).toFixed(1)+'  ·  '+Math.min(MODE.n+1,RUSHLIST.length)+'/'+RUSHLIST.length:'WAVE '+(MODE.n+1)+'  ·  BEST '+(bestOf('surv')||0);
 R(VW/2-46,3,92,11,'rgba(6,3,10,.75)');txt(s,VW/2,10.5,'#ffd27a','center',4.4)}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(CD.mode||CD.post)CS.shard=CD.mode?true:CS.shard}}

// ---------------- the EXTRAS menu ----------------
SUBHEAD.extras='EXTRAS';
Object.assign(MENUDESC,{extras:'The intro, Boss Rush, Endless Survival, and what lies beyond the door',op:'Watch the title intro again',rush:'Every guardian back to back. Your best time is kept.',
 surv:'Endless waves in one arena. Your best is kept.',beyond:'Three more chapters, after the end',locked:'Finish the story to open this'});
{const _mi=menuItems;menuItems=function(){if(sub=='extras'){const L=[['WATCH THE INTRO','op'],['BOSS RUSH'+(bestOf('rush')?'   ·   BEST '+bestOf('rush')+'S':''),'rush'],['ENDLESS SURVIVAL'+(bestOf('surv')?'   ·   BEST '+bestOf('surv'):''),'surv'],
  beyondOpen()?['BEYOND THE DOOR','beyond']:['? ? ?','locked'],['BACK','back']];return L}
 const r=_mi();if(sub=='main'&&state=='title')r.splice(r.findIndex(q=>q[1]=='files')+1,0,['EXTRAS','extras']);
 if(sub=='chap'&&beyondOpen()){const at=r.length-1;r.splice(at,0,...POST.map((c,k)=>[c.num+'  ·  '+c.title,'ch'+(POST0+k)]))}return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&(sub=='main'||sub=='extras')&&k.okP){const it=menuItems()[menuSel],id=it&&it[1];
  if(id=='extras'){sub='extras';menuSel=0;sfx('select');return}
  if(sub=='extras'){if(id=='op'){sfx('select');opStart(()=>{state='title';sub='extras';menuSel=0;songName='';playSong('title')});return}
   if(id=='rush'||id=='surv'){sfx('select');csOpen(true,()=>startMode(id));return}
   if(id=='beyond'){sfx('select');csOpen(true,()=>{CX.beyond=true;saveX();startChapter(POST0,false)});return}
   if(id=='locked'){sfx('deny');return}}}
 _mn(k)}}
// UNLOCK EVERY CHAPTER in the mod menu opens the arc too
{const _ma=modAct;modAct=function(id){_ma(id);if(id=='act:chapters'){CX.beyond=true;saveX()}}}
// the modes are for testing your hands, not for unlocking things
{const _g=grant;grant=function(kind,id){if(CD&&CD.mode)return false;return _g(kind,id)}}
