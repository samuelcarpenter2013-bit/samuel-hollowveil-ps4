const OUT='/tmp/px/out3/';
function CLX_BOOT(){const document={getElementById:()=>{const c=globalThis.document.createElement('canvas');c.width=1280;c.height=768;return c},createElement:t=>globalThis.document.createElement(t)};
const requestAnimationFrame=()=>{};let onkeydown,onkeyup,onpointerdown,onblur;const AudioContext=undefined;

function make(draw){const S=2,n=40*S,px=Array(n*n).fill(null);   // shapes use a 40x40 grid, rasterised at 80x80
 const fill=(test,c)=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(test((x+.5)/S,(y+.5)/S))px[y*n+x]=c};
 const E=(cx,cy,rx,ry,c)=>fill((x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1,c);
 const B=(bx,by,w,h,c)=>fill((x,y)=>x>=bx&&x<bx+w&&y>=by&&y<by+h,c);
 const P=(pts,c)=>fill((x,y)=>{let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[a,b]=pts[i],[d,e]=pts[j];if((b>y)!=(e>y)&&x<(d-a)*(y-b)/(e-b)+a)inside=!inside}return inside},c);
 draw(E,B,P);
 const cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d');
 const mix=(hex,to,a)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.substr(i,2),16)*(1-a)+to[(i-1)/2]*a).toString(16).padStart(2,'0')).join('');
 const base=px.slice(),get=(x,y)=>x<0||y<0||x>=n||y>=n?null:base[y*n+x],glows=['#7ff6ff','#ffffff','#ff5050'];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=get(x,y);if(!c||c.length!=7||glows.includes(c))continue;let o=c;const dith=(x+y)&1;
  if(!get(x+2,y)||!get(x+4,y)&&dith)o=mix(c,[12,6,40],.5);else if(!get(x,y+2)||get(x,y+3)!=c&&dith)o=mix(c,[12,6,40],.38);
  if(!get(x-2,y)||!get(x,y-2))o=mix(c,[255,244,214],.45);else if((!get(x-4,y)||!get(x,y-4))&&dith||get(x,y-3)!=c&&dith)o=mix(c,[255,244,214],.22);
  if(!get(x+1,y))o=mix(c,[120,200,255],.35);                       // rim light
  if(y>52)o=mix(o,[12,6,40],Math.min(.3,(y-52)*.011));
  px[y*n+x]=o}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let c=px[y*n+x];
  if(!c&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>x+a>=0&&x+a<n&&y+b>=0&&y+b<n&&px[(y+b)*n+x+a]))c='#0b0614';
  if(c){g.fillStyle=c;g.fillRect(x,y,1,1)}}
 return cv}
const ART={
 // Vael, the archmage: broad shoulders, white hair and beard, long storm cloak
 hero:f=>make((E,B,P)=>{const w=[0,3,5,3][f],st=[0,3,0,-3][f];
  P([[13,17],[24,17],[20,36],[1+w/2,37-w],[5,28]],'#2b1b52');P([[13,19],[17,19],[10,34-w/2],[5,33-w]],'#4a2f8a');
  B(14+st,31,5,f==1?7:8,'#1d1a33');B(22-st,31,5,f==3?7:8,'#1d1a33');B(14+st,36,6,3,'#c9a23a');B(22-st,36,6,3,'#c9a23a');
  P([[12,17],[29,17],[27,33],[14,33]],'#3b2a78');P([[19,18],[23,18],[22,33],[20,33]],'#7ff6ff');B(13,27,15,3,'#c9a23a');
  E(11,19,5,4,'#c9a23a');E(30,19,5,4,'#c9a23a');E(11,18,3,2,'#ffe58a');E(30,18,3,2,'#ffe58a');
  E(21,11,7,7,'#e8b890');P([[13,13],[12,4],[20,1],[29,4],[29,8],[18,7],[17,16]],'#eef0ff');P([[17,14],[27,14],[24,23],[21,20],[19,23]],'#eef0ff');
  B(21,10,3,2,'#7ff6ff');B(26,10,2,2,'#7ff6ff');B(20,8,9,1,'#8a6a5a');
  B(34,9,2,30,'#5a3820');P([[31,8],[35,0],[39,8],[35,13]],'#7ff6ff');B(34,4,1,4,'#ffffff');B(32,11,6,2,'#c9a23a');E(34,24,3,3,'#e8b890');P([[26,19],[33,22],[32,27],[25,24]],'#3b2a78');
  for(const[x,y] of [[17,16],[19,18],[23,18],[25,16],[21,19]])B(x,y,.5,4,'#b9bee0');B(19,15,6,1,'#c9cdea');B(22,12,1,2.5,'#c9906a');B(21,7,4,.5,'#c9cdea');B(14,4,.5,6,'#b9bee0');B(16,3,.5,4,'#b9bee0');
  for(const y of [21,24,30])B(20.5,y,1,1,'#ffffff');B(14,32,13,.5,'#c9a23a');for(const x of [15,18,23,25])B(x,30.5,1,1,'#ffe58a');B(13,28,15,.5,'#ffe58a');B(20,27,2,3,'#ff5050');
  for(const y of [15,18,30,33])B(33.5,y,3,.5,'#c9a23a');P([[35,3],[35,11],[33,8]],'#d9ffff')}),
 sword:f=>make((E,B,P)=>{const st=[0,2,0,-2][f];B(14+st,31,5,f==1?7:8,'#3a4260');B(22-st,31,5,f==3?7:8,'#3a4260');
  P([[13,19],[28,19],[30,33],[11,33]],'#d6425a');B(12,28,17,3,'#ffd24a');B(18,21,5,7,'#8e2440');
  E(20,14,8,8,'#f4c8a0');E(20,10,9,7,'#aab4cc');B(11,11,19,3,'#6b7594');B(19,3,3,7,'#d6425a');B(17,15,2,3,'#14101f');B(24,15,2,3,'#14101f');
  E(11,23,3,4,'#aab4cc');B(32,8,3,19,'#eef3ff');B(29,26,9,2,'#ffd24a');E(32,29,3,3,'#f4c8a0');B(33.5,9,.5,17,'#ffffff');for(let y=22;y<28;y+=2)for(let x=15;x<27;x+=2)B(x+(y%4?0:1),y,.5,.5,'#8e2440');B(14,8,12,.5,'#e8eeff')}),
 archer:f=>make((E,B,P)=>{const st=[0,2,0,-2][f];B(15+st,31,5,f==1?7:8,'#5a3820');B(22-st,31,5,f==3?7:8,'#5a3820');
  P([[13,19],[27,19],[29,33],[11,33]],'#3f8f5a');P([[13,19],[18,19],[27,32],[22,32]],'#8a5a35');
  E(20,13,10,10,'#2c6b42');E(22,15,7,7,'#f4c8a0');B(20,15,2,3,'#14101f');B(26,15,2,3,'#14101f');P([[10,12],[4,6],[14,7]],'#2c6b42');
  for(let y=10;y<=34;y++){const x=31+Math.round(5*Math.sin((y-10)/24*Math.PI));B(x,y,2,1,'#c98a4b')}B(31,11,1,23,'#ddd');B(24,22,13,1,'#eef3ff');E(30,23,3,3,'#f4c8a0')}),
 raven:f=>make((E,B,P)=>{const w=[0,5,9,5][f];E(20,24,9,7,'#2a2a46');E(27,17,6,6,'#33335a');P([[31,15],[39,19],[31,20]],'#ffb347');B(28,15,2,2,'#ffffff');
  P([[14,23],[24,22],[8,8+w],[3,12+w]],'#454578');P([[12,26],[3,31],[5,24]],'#2a2a46');B(18,30,2,5,'#ffb347');B(24,30,2,5,'#ffb347')}),
 king:f=>make((E,B,P)=>{P([[11,20],[29,20],[37,39],[3,39]],'#5a1830');P([[16,20],[24,20],[27,39],[13,39]],'#3a4260');E(9,22,5,4,'#aab4cc');E(31,22,5,4,'#aab4cc');
  E(20,14,8,9,'#8b93a7');B(13,12,14,3,'#14101f');B(15,12,3,2,f==2?'#fff':'#ff5050');B(23,12,3,2,f==2?'#fff':'#ff5050');B(17,18,7,1,'#4c5468');
  P([[11,8],[11,0],[16,5],[20,0],[24,5],[29,0],[29,8]],'#ffd24a');E(20,28,3,3,'#5ee7e7')}),
 brute:f=>make((E,B,P)=>{const st=[0,2,0,-2][f];B(9+st,31,9,f==1?7:8,'#4c5468');B(23-st,31,9,f==3?7:8,'#4c5468');
  E(20,24,16,12,'#7d879f');E(20,27,9,7,'#8e2440');B(8,30,24,3,'#ffd24a');
  E(20,12,9,8,'#5d667e');B(14,12,12,3,'#14101f');B(16,12,2,2,'#ff5050');B(23,12,2,2,'#ff5050');
  P([[12,10],[3,2],[13,5]],'#f1e7cf');P([[28,10],[37,2],[27,5]],'#f1e7cf');E(6,27,5,6,'#aab4cc');E(34,27,5,6,'#aab4cc')})};
const cache={};
function sprite(name,frame=0,flash=false){const key=name+frame+flash;if(cache[key])return cache[key];let cv=ART[name](frame);
 if(flash){const c2=document.createElement('canvas');c2.width=c2.height=80;const x=c2.getContext('2d');x.drawImage(cv,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,80,80);cv=c2}
 return cache[key]=cv}
// ---------------- levels (side view) ----------------
const T=16,VEIL=30*60,COOL=3*60,ROWS=16;
// # stone, x cracked, ^ spikes, o spirit lantern (strike down on it to bounce), * shard, > gate, a swordsman, b archer, c brute, k the Regent
function mk(w,f){const g=Array.from({length:ROWS},()=>Array(w).fill('.'));f((x,y,c,n=1,m=1)=>{for(let j=0;j<m;j++)for(let i=0;i<n;i++)g[y+j][x+i]=c});return g}
const LEVELS=[
{name:'I  THE SEALED CRYPT',col:['#32385a','#6a74b0','#141628','#2a2f55'],w:50,build:p=>{p(0,13,'#',50,3);p(0,0,'#',1,13);p(49,0,'#',1,13);
  p(9,11,'#',3,2);p(15,13,'.',4,2);p(15,15,'^',4);p(24,8,'#',2,5);p(33,11,'a');p(38,9,'#',4);p(40,8,'*');p(46,12,'>')},
 story:[["N","Three hundred years ago, a child died, a master said no, and his student swore the whole world would pay for it."],["N","The Archmage Vael Morrow was chained beneath his own tower. Tonight, the last chain breaks."],["raven","Wake, Vael. WAKE. The sky has been burning for nine nights."],["hero","...Who dares raise me from my grave?"],["raven","A friend. Your apprentice wears your crown now. He is feeding cities to the Veil."],["hero","Corvin. I raised that boy as a son."],["raven","Then rise and bury him. Space to leap, twice to defy the earth. Shift to cut the air."]],
 after:[["hero","A shard of my crown. It burns... and it REMEMBERS."],["hero","A boy on his knees in the snow. 'Save her, Father.' He called me Father."],["raven","And what did you answer?"],["hero","I shut the door."]]},
{name:'II  THE RAVEN STAIR',col:['#47323c','#9a6a6a','#1e1218','#442a34'],w:58,build:p=>{p(0,13,'#',58,3);p(0,0,'#',1,13);p(57,0,'#',1,13);
  p(10,5,'#',2,8);p(12,8,'#',6);p(19,13,'.',14,2);p(19,15,'^',14);p(22,11,'o');p(26,10,'o');p(30,11,'o');p(37,11,'b');p(42,4,'#',2,7);p(47,3,'#',2,10);p(49,6,'#',5);p(51,5,'*');p(54,12,'>')},
 story:[["sword","The bells are ringing. The Old One walks."],["sword","Then pray. He drowned the Ember Legion with a single word."],["sword","Pray to whom? The Regent ate the gods."],["raven","Cling to the walls and leap away. Over the thorns, strike the lanterns from above. Down and X."],["hero","You know this tower well, bird."],["raven","I have had a very long time to watch it."]],
 after:[["hero","Wren. Nine winters old. Fever-bright, holding my sleeve."],["hero","She was not afraid to die. She was afraid her brother would be alone."],["raven","...You remember that?"],["hero","I remember that I did not stay to hear the rest."]]},
{name:'III  THE IRON FOUNDRY',col:['#2e4a44','#5e9c88','#10201c','#24443c'],w:52,build:p=>{p(0,13,'#',52,3);p(0,0,'#',1,13);p(51,0,'#',1,13);
  p(10,11,'#',4);p(18,11,'c');p(27,0,'#',1,11);p(27,11,'x',1,2);p(33,13,'.',6,2);p(33,15,'^',6);p(36,9,'o');p(43,10,'b');p(46,9,'#',4);p(48,8,'*');p(48,12,'>')},
 story:[["raven","The foundry. Here he forges crowns from the names of the dead."],["hero","That wall drinks sorcery. Who built it?"],["raven","Someone who learned from the best."],["raven","Become a shadow with E. Draw close, press Q, and take the brute. Let his fists do it."],["hero","I burned students for less than this."],["raven","You did. Their names are on the furnace."]],
 after:[["hero","Corvin did not steal my crown for power. He stole it to open death's door."],["raven","And every soul he burns holds it open a little wider."],["raven","At dawn it opens fully. Nothing that lives will close it again."],["hero","Then there will be no dawn until I have my son."]]},
{name:'IV  THE REGENT\'S SPIRE',col:['#43284e','#9a5cb0','#180c20','#3a1e48'],w:48,build:p=>{p(0,13,'#',48,3);p(0,0,'#',1,13);p(47,0,'#',1,13);
  p(8,10,'#',4);p(13,7,'#',4);p(17,11,'a');p(22,13,'.',5,2);p(22,15,'^',5);p(28,9,'#',4);p(36,9,'o');p(33,11,'k')},
 story:[["king","FATHER. You came. Three hundred years too late, but you came."],["hero","Close the door, Corvin. The dead are clawing through."],["king","LET THEM! Let every mother get her child back. Let every child get her morning!"],["king","I have her voice in this jar. It says my name. All night, it says my name."],["hero","That is an echo wearing your sister's voice."],["king","Then you will die calling her a liar."],["raven","His shadow is too strong to wear. Break him, Vael... but please. Do not kill my brother."],["hero","...What did you say?"]],
 after:[]}];
const ENDING=[["N","The Regent falls. Behind the throne, the door of death yawns wide, and it is hungry."],["king","The jar... it's empty. It was always empty."],["raven","Because I was never in it, Corvin."],["king","...Wren?"],["raven","I flew back to you the night I died. You were too busy screaming at the sky to hear a bird."],["king","Three hundred years. All those people. Oh, gods, what have I done?"],["hero","What I taught you to do. Choose a law over a living heart."],["N","The door groans. It will not close without a soul of great power to hold it from the other side."],["king","Let it be me."],["hero","No. A father should have gone first."],["raven","Vael... you could stay. You only just woke."],["hero","I slept three hundred years. Tonight I was awake. Look after him, little one."],["N","The Archmage walked into the dark with his staff held high, and the door shut behind him."],["N","At dawn, a man and a raven lit a single candle at the foot of the tower. It has never gone out."]];
const WHO={hero:['VAEL','#7ff6ff'],raven:['SABLE','#b9b9ff'],king:['REGENT CORVIN','#ff6060'],sword:['GUARD','#ff9aa8'],N:['','#8b93a7']};
let ac,musicOn=true,song='',step=0,clock=0;
function tone(f,d,type,vol,when=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+when;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+d);o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+d)}
function beep(f,d=.08,type='square'){try{tone(f,d,type,.04)}catch(e){}}
// original chiptune loops: semitones above A3, '.' = rest
const n=s=>s.trim().split(/\s+/).map(v=>v=='.'?null:+v);
const SONGS={
 title:{sp:12,lead:n("12 . 15 . 19 . 17 15 14 . . . 10 . 14 . 12 . 15 . 19 . 22 20 19 . . . . . . ."),bass:n("0 . 7 . 0 . 7 . -2 . 5 . -2 . 5 . -4 . 3 . -4 . 3 . -5 . 2 . -5 . 2 .")},
 talk:{sp:18,lead:n("15 . . 19 . . 17 . 14 . . 17 . . 15 ."),bass:n("3 . . . 10 . . . 2 . . . 7 . . .")},
 sneak:{sp:11,lead:n(". . 12 . . . 13 12 . . 8 . . . . . . . 12 . . . 15 13 . . 12 . 7 . . ."),bass:n("0 . . 0 3 . 0 . -1 . . -1 3 . -1 . 0 . . 0 3 . 0 . 1 . . 1 -1 . . .")},
 alert:{sp:6,lead:n("12 15 12 18 12 15 19 18 13 16 13 19 13 16 20 19"),bass:n("0 0 . 0 0 . 0 0 1 1 . 1 1 . 1 1")},
 boss:{sp:8,lead:n("12 . 12 15 17 . 18 17 15 . 12 . 10 12 . . 12 . 12 15 17 . 19 22 20 . 19 . 18 17 15 ."),bass:n("0 0 12 0 0 12 0 0 -4 -4 8 -4 -2 -2 10 -2")},
 end:{sp:14,lead:n("15 . 19 . 22 . 24 . 22 . 19 . 17 . 19 . 20 . 19 . 15 . 17 . 15 . . . . . . ."),bass:n("3 . 10 . 7 . 14 . 8 . 15 . 3 . 10 .")}};
const KIND={a:{spr:'sword',hp:4,spd:.7},b:{spr:'archer',hp:3,spd:.6},c:{spr:'brute',hp:8,spd:.5},k:{spr:'king',hp:30,spd:.9}};
let L=0,map,me,foes,shots,parts=[],orbs,shard=false,veil=0,cool=0,host=null,exposed=false,state='title',line=0,typed=0,t=0,msg='',msgT=0,shake=0,fade=0,saved=0,stop=0,cam={x:0,y:0},slashes=[],ghosts=[];
let script=[],then=null,menuSel=0;const say=m=>{msg=m;msgT=150};
try{saved=Math.max(0,Math.min(3,+localStorage.getItem('hollowveil2')||0))}catch(e){}
const mkBody=(x,y)=>({x,y,vx:0,vy:0,face:1,on:false,wall:0,coy:0,buf:0,dj:true,air:true,dash:0,dcd:0,lock:0,atk:0,atkDown:false,sprint:false,inv:0,walk:0});
function load(i){L=i;const v=LEVELS[i];map=mk(v.w,v.build);foes=[];shots=[];parts=[];slashes=[];ghosts=[];orbs=[];shard=false;veil=cool=0;host=null;exposed=false;
 map.forEach((r,y)=>r.forEach((c,x)=>{if(KIND[c]){foes.push({...mkBody(x*T+8,y*T+7),...KIND[c],kind:c,max:KIND[c].hp,face:-1,home:x*T+8,cd:60,alert:0,stun:0,flash:0});r[x]='.'}if(c=='o'){orbs.push({x:x*T+8,y:y*T+8});r[x]='.'}}));
 me={...mkBody(40,13*T-9),hp:5,mana:100,safe:{x:40,y:13*T-9}};cam={x:0,y:64}}
function talk(lines,after){script=lines;then=after;line=0;typed=0;state='story'}
function level(i){load(i);saved=i;try{localStorage.setItem('hollowveil2',i)}catch(e){}fade=40;talk(LEVELS[i].story,()=>{state='play';fade=40})}
function burst(x,y,c,n=14){for(let i=0;i<n;i++){const a=i/n*6.28;parts.push({x,y,vx:Math.cos(a)*(.5+i%3*.6),vy:Math.sin(a)*(.5+i%3*.6),c,t:22+i%3*8})}}
const tile=(x,y)=>x<0||x>=map[0].length?'#':(y<0||y>=ROWS?'.':map[y][x]);
const at=(x,y)=>tile(Math.floor(x/T),Math.floor(y/T));
const solid=c=>c=='#'||c=='x';
const hit=(x,y)=>[-5,0,4.9].some(a=>[-9,0,8.9].some(b=>solid(at(x+a,y+b))));
// move one axis at a time, a pixel at a time, so nothing passes through walls
function step1(e,axis,d){const s=Math.sign(d);let left=Math.abs(d);while(left>0){const m=Math.min(1,left)*s;if(hit(e.x+(axis=='x'?m:0),e.y+(axis=='y'?m:0)))return false;e[axis]+=m;left-=1}return true}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function los(a,b){const n=Math.ceil(dist(a,b)/6);for(let i=1;i<n;i++)if(solid(at(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)))return false;return true}
const sees=(f,o)=>{const dx=o.x-f.x;return Math.abs(dx)<120&&Math.abs(o.y-f.y)<40&&(dx*f.face>0||Math.abs(dx)<18)&&los(f,o)};
const body=()=>host||me;
function respawn(){Object.assign(me,{x:me.safe.x,y:me.safe.y,vx:0,vy:0,dash:0,inv:60})}
function hurt(o,n,from){if(o===me){if(me.inv||me.dash>6)return;me.hp-=n;me.inv=60;me.vx=Math.sign(me.x-from)*3;me.vy=-3;me.lock=10;shake=14;stop=5;burst(me.x,me.y,'#e0455a',10);beep(110,.2,'sawtooth');if(me.hp<=0){load(L);say('YOU FELL. TRY AGAIN')}return}
 o.hp-=n;o.flash=10;shake=6;stop=3;burst(o.x,o.y,'#fff',8);beep(180,.1);if(o!==host&&o.kind!='k'){o.alert=180;o.face=Math.sign(from-o.x)||o.face}
 if(o.hp<=0){foes=foes.filter(f=>f!==o);burst(o.x,o.y,'#c9a0ff',24);if(o===host){host=null;exposed=false;cool=COOL;Object.assign(me,{x:o.x,y:o.y,vx:0,vy:-3,inv:60});say('YOUR HOST FELL')}
  if(o.kind=='k'){shake=40;talk(ENDING,()=>{state='end';saved=0;try{localStorage.removeItem('hollowveil2')}catch(e){}})}}}
function swing(b,down){b.atk=18;b.atkDown=down;const dmg=b===me?2:b.kind=='c'?4:2,hx=b.x+(down?0:b.face*17),hy=b.y+(down?18:0);slashes.push({x:hx,y:hy,face:b.face,down,t:10});beep(down?420:330,.05);
 let bounce=false;
 if(!(b===host&&b.kind=='b'))for(const f of [...foes])if(f!==b&&Math.abs(f.x-hx)<18&&Math.abs(f.y-hy)<17){hurt(f,dmg,b.x);bounce=true}
 if(b.kind=='b'&&b===host)shots.push({x:b.x,y:b.y,vx:b.face*5,vy:0,from:b,life:60,dmg:2,c:'#f4e2b0'});
 if(down&&b===me){for(const o of orbs)if(Math.abs(o.x-hx)<13&&Math.abs(o.y-hy)<16){bounce=true;burst(o.x,o.y,'#7ff6ff',10);beep(880,.1)}if(at(hx,hy)=='^')bounce=true;
  if(bounce){b.vy=-5.6;b.dj=true;b.air=true;b.dash=0}}
 if(b===host&&b.kind=='c')for(const d of [10,20])for(const dy of [-6,6]){const gx=Math.floor((b.x+b.face*d)/T),gy=Math.floor((b.y+dy)/T);if(map[gy]?.[gx]=='x'){map[gy][gx]='.';burst(gx*T+8,gy*T+8,'#ffd24a',20);shake=20;beep(70,.3,'sawtooth')}}
 if(b===host&&foes.some(f=>f!==b&&!f.stun&&sees(f,b))){if(!exposed)say('THEY SAW YOU!');exposed=true}}
function control(b,k){const full=b===me,dir=(k.r?1:0)-(k.l?1:0),boost=full&&veil?1.5:1;   // ghost mode is 1.5x faster
 if(b.lock)b.lock--;else{if(dir)b.face=dir;const want=dir*(full?(b.sprint?3.4:2.2):1.6)*boost;b.vx+=(want-b.vx)*(b.on?.45:.25)}
 if(full&&k.dashP&&!b.dcd&&b.air){if(b.wall){b.face=-b.wall}b.dash=11;b.dcd=24;if(!b.on)b.air=false;burst(b.x,b.y,'#7ff6ff',8);beep(520,.08,'sawtooth')}
 b.sprint=full&&k.dash&&dir!=0&&(b.sprint||b.dash>0||b.on);
 if(k.jumpP)b.buf=8;else if(b.buf)b.buf--;
 b.coy=b.on?7:Math.max(0,b.coy-1);
 if(b.buf){if(b.coy){b.vy=full?-5.2:-4.6;b.coy=b.buf=0;b.dash=0;beep(300,.05)}
  else if(full&&b.wall){b.vy=-5.1;b.face=-b.wall;b.vx=b.face*3.2;b.lock=9;b.buf=0;b.dj=b.air=true;b.dash=0;burst(b.x+b.wall*6,b.y,'#aaa',7);beep(360,.06)}
  else if(full&&b.dj){b.vy=-4.8;b.dj=false;b.buf=0;b.dash=0;burst(b.x,b.y+8,'#c9a0ff',12);beep(460,.08,'triangle')}}
 if(!k.jump&&b.vy<-2)b.vy=-2;                      // short hop when the button is released early
 if(b.dash){b.dash--;b.vx=b.face*6*boost;b.vy=0;if(t%2==0)ghosts.push({x:b.x,y:b.y,face:b.face,t:14})}else b.vy=Math.min(b.vy+.28,5.5);
 b.wall=0;if(full&&!b.on&&dir&&hit(b.x+dir*1.5,b.y)){b.wall=dir;if(b.vy>1){b.vy=1;if(t%5==0)parts.push({x:b.x+dir*5,y:b.y+8,vx:0,vy:.3,c:'#aaa',t:16})}b.dj=b.air=true;
   if(!solid(at(b.x+dir*8,b.y-9))&&solid(at(b.x+dir*8,b.y+2))&&b.vy>=0){b.vy=-4;b.wall=0}}        // catch a ledge and pull up
 if(full&&k.jump&&!b.dj&&b.vy>1.2&&!b.wall){b.vy=1.2;if(t%4==0)parts.push({x:b.x-b.face*6,y:b.y,vx:-b.face*.3,vy:.2,c:'#c9a0ff',t:18})}   // glide
 if(!step1(b,'x',b.vx)){b.vx=0;b.dash=0}
 b.on=false;if(!step1(b,'y',b.vy)){if(b.vy>0){b.on=true;b.dj=b.air=true}b.vy=0}
 if(!b.on&&b.vy>=0&&hit(b.x,b.y+1)){b.on=true;b.vy=0;b.dj=b.air=true}
 if(Math.abs(b.vx)>.3&&b.on)b.walk=8;else if(b.walk)b.walk--}
function update(k){t++;if(msgT)msgT--;if(stop){stop--;return}if(me.inv)me.inv--;if(me.dcd)me.dcd--;me.mana=Math.min(100,me.mana+.25);
 if(veil&&!--veil){cool=COOL;say('THE VEIL FADES')}else if(cool)cool--;
 if(k.veilP&&!host){if(veil){veil=0;cool=COOL;beep(250)}else if(!cool){veil=VEIL;burst(me.x,me.y,'#8b4fe0',20);beep(900,.2,'sine')}else say('VEIL RECHARGING')}
 if(k.possP){if(host){const h=host;host=null;exposed=false;h.stun=240;h.alert=0;h.vx=0;Object.assign(me,{x:h.x,y:h.y,vx:0,vy:-2,inv:60});cool=COOL;beep(300,.15,'sine')}
  else if(veil){const f=foes.filter(f=>f.kind!='k'&&dist(f,me)<28).sort((a,b)=>dist(a,me)-dist(b,me))[0];
   if(f){burst(me.x,me.y,'#7ff6ff',12);burst(f.x,f.y,'#c9a0ff',20);host=f;Object.assign(f,{stun:0,alert:0,atk:0,lock:0,vx:0});veil=0;exposed=false;say('YOU WEAR THE '+({a:'SWORDSMAN',b:'ARCHER',c:'BRUTE'})[f.kind]);beep(500,.25,'triangle')}else say('GET CLOSER')}
  else say('VEIL FIRST (E)')}
 const b=body();if(b.atk)b.atk--;
 control(b,k);
 if(k.atkP&&!b.atk){if(veil){veil=0;cool=COOL}swing(b,!!k.d&&!b.on)}
 if(k.boltP&&b===me){if(me.mana>=34){me.mana-=34;if(veil){veil=0;cool=COOL}shots.push({x:me.x+me.face*10,y:me.y-2,vx:me.face*7,vy:0,from:me,life:50,dmg:3,c:'#7ff6ff',pierce:new Set()});shake=5;beep(1100,.15,'sawtooth')}else say('NOT ENOUGH MANA')}
 const bb=body();
 if(bb.y>ROWS*T+20){if(host){hurt(host,99,host.x)}else{me.inv=0;me.dash=0;hurt(me,1,me.x);respawn()}}
 if(at(bb.x,bb.y+7)=='^'&&!(bb.atk>8&&bb.atkDown)){if(host)hurt(host,99,host.x);else{me.inv=0;me.dash=0;hurt(me,1,me.x);if(me.hp>0)respawn()}}
 if(!host&&me.on&&[-12,0,12].every(d=>solid(at(me.x+d,me.y+14))))me.safe={x:me.x,y:me.y};
 for(const f of [...foes]){if(f===host)continue;if(f.flash)f.flash--;if(f.cd)f.cd--;
  f.vy=Math.min(f.vy+.28,5);if(!step1(f,'y',f.vy)){f.vy=0;f.on=true}
  if(f.y>ROWS*T){foes=foes.filter(q=>q!==f);continue}
  if(f.stun){f.stun--;continue}
  const target=host?(exposed?host:null):(veil?null:me);
  if(f.kind=='k'){if(!target)continue;f.face=Math.sign(target.x-f.x)||1;if(dist(f,target)>260)continue;
   const rage=f.hp<15;if(!f.cd){f.cd=rage?55:85;const d=dist(f,target);
     for(const s of rage?[-.3,0,.3]:[0]){const a=Math.atan2(target.y-f.y,target.x-f.x)+s;shots.push({x:f.x,y:f.y-4,vx:Math.cos(a)*2.6,vy:Math.sin(a)*2.6,from:f,life:110,dmg:1,c:'#ff6060'})}beep(200,.2,'sawtooth')}
   if(Math.abs(target.x-f.x)>40&&step1(f,'x',f.face*f.spd*(rage?1.3:.6)))f.walk=8;if(rage&&f.on&&t%150==0){f.vy=-5.5;f.on=false}
   if(Math.abs(f.x-target.x)<12&&Math.abs(f.y-target.y)<16)hurt(target,1,f.x);continue}
  if(target&&sees(f,target)){if(!f.alert)beep(700,.06);f.alert=150;if(host)exposed=true}
  if(!target)f.alert=0;
  const ahead=d=>solid(at(f.x+d*9,f.y+14))&&!solid(at(f.x+d*9,f.y));
  if(f.alert&&target){f.alert--;const dx=target.x-f.x;f.face=Math.sign(dx)||f.face;const range=f.kind=='b'?110:f.kind=='c'?22:19;
   if(Math.abs(dx)<range&&Math.abs(target.y-f.y)<20&&los(f,target)){if(!f.cd){f.cd=f.kind=='b'?80:60;f.atk=18;
      if(f.kind=='b')shots.push({x:f.x,y:f.y-2,vx:f.face*3,vy:0,from:f,life:70,dmg:1,c:'#f4e2b0'});else{slashes.push({x:f.x+f.face*15,y:f.y,face:f.face,t:10});hurt(target,f.kind=='c'?2:1,f.x)}}}
   else if(ahead(f.face)){step1(f,'x',f.face*f.spd*1.6);f.walk=8}}
  else{if(ahead(f.face)&&Math.abs(f.x+f.face*9-f.home)<56){step1(f,'x',f.face*f.spd*.6);f.walk=8}else if(t%50==0)f.face=-f.face}
  if(f.walk)f.walk--;if(f.atk)f.atk--}
 shots=shots.filter(a=>{a.x+=a.vx;a.y+=a.vy;if(--a.life<0||solid(at(a.x,a.y)))return false;if(t%2==0)parts.push({x:a.x,y:a.y,vx:0,vy:0,c:a.c,t:10});
  const o=body();if(a.from===o){for(const f of [...foes])if(f!==o&&Math.abs(f.x-a.x)<9&&Math.abs(f.y-a.y)<13){if(a.pierce){if(!a.pierce.has(f)){a.pierce.add(f);hurt(f,a.dmg,a.x-a.vx*4)}}else{hurt(f,a.dmg,a.x-a.vx*4);return false}}return true}
  if(!(o===me&&veil)&&Math.abs(o.x-a.x)<6&&Math.abs(o.y-a.y)<10){hurt(o,a.dmg,a.x-a.vx*4);return false}return true});
 const p=body(),c=at(p.x,p.y);
 if(c=='*'){map[Math.floor(p.y/T)][Math.floor(p.x/T)]='.';shard=true;me.hp=5;burst(p.x,p.y,'#5ee7e7',30);say('SHARD TAKEN. FIND THE GATE');beep(1200,.3,'triangle');talk(LEVELS[L].after,()=>{state='play'})}
 if(c=='>'){if(!shard){if(!msgT)say('THE GATE WANTS THE SHARD')}else level(L+1)}
 cam.x+=(Math.max(0,Math.min(p.x-160+p.face*30,map[0].length*T-320))-cam.x)*.1;cam.y+=(Math.max(0,Math.min(p.y-110,ROWS*T-192))-cam.y)*.12}
// ---------------- music ----------------
function music(){const want=state=='title'||state=='help'?'title':state=='end'?'end':state=='story'?(script.some(l=>l[0]=='king')?'boss':'talk'):L==3?'boss':foes.some(f=>f.alert&&f!==host)?'alert':'sneak';
 if(want!=song){song=want;step=clock=0}
 if(!musicOn||!ac||state=='pause')return;if(clock--<=0){const S=SONGS[song],hz=v=>220*2**(v/12),a=S.lead[step%S.lead.length],b=S.bass[step%S.bass.length],d=S.sp/60;
  if(a!=null)tone(hz(a),d*1.8,'square',.022);if(b!=null)tone(hz(b-12),d*1.5,'triangle',.07);if((song=='alert'||song=='boss')&&step%2==0)tone(step%4?900:70,.04,step%4?'square':'sine',step%4?.008:.08);step++;clock=S.sp-1}}
// ---------------- drawing ----------------
const g=document.getElementById('c').getContext('2d');g.imageSmoothingEnabled=false;g.scale(4,4);
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x*4)/4,Math.round(y*4)/4,w,h)};
function txt(s,x,y,c='#fff',al='center',sz=8){g.font=`bold ${sz}px monospace`;g.textAlign=al;g.fillStyle='#000';g.fillText(s,x+1,y+1);g.fillStyle=c;g.fillText(s,x,y)}
function dialog(y){const [who,s]=script[line],[name,col]=WHO[who];
 if(typed<s.length){typed+=.7;if((typed*10|0)%28<7&&who!='N')beep({hero:200,raven:760,king:130,sword:250}[who],.025)}
 R(10,y,300,74,'#fff');R(13,y+3,294,68,'#000');const x=who=='N'?22:68;
 if(who!='N')g.drawImage(sprite(who,who=='raven'?(t>>3)%4:0),18,y+14,42,42);
 txt(name,x,y+14,col,'left');let l='',row=y+(name?28:20),left=Math.floor(typed);const max=who=='N'?54:45;
 for(const w of s.split(' ')){if((l+w).length>max){txt(l.slice(0,Math.max(0,left)),x,row,'#fff','left');left-=l.length;row+=11;l=''}l+=w+' '}txt(l.slice(0,Math.max(0,left)),x,row,'#fff','left')}
const mixc=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-k)+parseInt(b.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
const art={};
function rnd(n){const v=Math.sin(n*127.1+311.7)*43758.5;return v-Math.floor(v)}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}
function stone(l,variant){const key=l+':'+variant;if(art[key])return art[key];const [wall,top]=LEVELS[l].col,[c,x]=canvas(64,64),dk=mixc(wall,'#05030c',.65);
 x.scale(2,2);const F=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};F(0,0,32,32,dk);
 [[0,0,18,10],[19,0,13,10],[0,11,9,10],[10,11,22,10],[0,22,22,10],[23,22,9,10]].forEach(([a,b,w,h],i)=>{const v=rnd(variant*17+i)*.22,m=mixc(wall,'#05030c',v);
  F(a,b,w,h,m);F(a,b,w,1,mixc(m,'#ffffff',.28));F(a,b+1,1,h-2,mixc(m,'#ffffff',.16));F(a,b+h-2,w,2,mixc(m,'#05030c',.45));F(a+w-1,b,1,h,mixc(m,'#05030c',.4));
  for(let k=0;k<7;k++){const px=a+1+Math.floor(rnd(variant*31+i*9+k)*(w-3)),py=b+2+Math.floor(rnd(variant*13+i*5+k*3)*(h-5));F(px,py,1+(k&1),1,k%3?mixc(m,'#05030c',.3):mixc(m,'#ffffff',.18))}
  if(rnd(variant*7+i)>.8)for(let k=0;k<6;k++)F(a+3+k/1.5,b+3+Math.floor(k/2)/1.5+(k&1)/2,.7,.7,dk);
  for(let k=0;k<26;k++){const gx=a+.5+Math.floor(rnd(variant*41+i*23+k)*(w-1.5)*2)/2,gy=b+1+Math.floor(rnd(variant*43+i*19+k*7)*(h-3)*2)/2;F(gx,gy,.5,.5,k%2?mixc(m,'#05030c',.22):mixc(m,'#ffffff',.12))}
  F(a,b,.5,.5,dk);F(a+w-.5,b,.5,.5,dk);F(a+1+rnd(i+variant)*(w-4),b,1,.5,mixc(m,'#05030c',.3));F(a+1,b+.5,w-2,.5,mixc(m,'#ffffff',.4))});
 return art[key]=c}
function glow(x,y,r,col,a=1){const key='g'+col;let c=art[key];if(!c){let q;[c,q]=canvas(64,64);const gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col+'aa');gr.addColorStop(.4,col+'44');gr.addColorStop(1,col+'00');q.fillStyle=gr;q.fillRect(0,0,64,64);art[key]=c}
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(c,x-r,y-r,r*2,r*2);g.restore()}
// each chapter's sky and architecture is painted once, then scrolled
function layers(l){const key='bg'+l;if(art[key])return art[key];const [wall,top,dark,far]=LEVELS[l].col;
 const [sky,a]=canvas(1280,768);a.scale(2,2);const gr=a.createLinearGradient(0,0,0,384);gr.addColorStop(0,dark);gr.addColorStop(.65,far);gr.addColorStop(1,mixc(far,top,.35));a.fillStyle=gr;a.fillRect(0,0,640,384);
 const mx=460,my=96,halo=a.createRadialGradient(mx,my,20,mx,my,200);halo.addColorStop(0,top+'99');halo.addColorStop(1,top+'00');a.fillStyle=halo;a.fillRect(0,0,640,384);
 a.fillStyle=mixc(top,'#fff6df',.75);a.beginPath();a.arc(mx,my,38,0,7);a.fill();a.fillStyle=mixc(top,'#fff6df',.45);for(const [dx,dy,r] of [[-12,-8,9],[10,12,7],[14,-14,4],[-6,16,5]]){a.beginPath();a.arc(mx+dx,my+dy,r,0,7);a.fill()}
 for(let i=0;i<140;i++){a.fillStyle=i%9?'#ffffff55':'#ffffffcc';a.fillRect(rnd(i)*640,rnd(i+500)*240,i%11?1:2,i%11?1:2)}
 const arches=(col,edge,step,w,base,seed)=>{const [c,x]=canvas(1280,768);x.scale(2,2);
  for(let X=0;X<640;X+=step){const h=base+rnd(seed+X)*60,y=384-h;x.fillStyle=col;x.fillRect(X,y,w,h);x.fillStyle=edge;x.fillRect(X,y,3,h);x.fillRect(X-6,y,w+12,6);x.fillStyle=col;
   x.beginPath();x.moveTo(X-6,y);x.lineTo(X+w/2,y-34-rnd(seed+X+1)*40);x.lineTo(X+w+6,y);x.fill();
   x.fillRect(X+w,y+30,step-w,16);x.beginPath();x.moveTo(X+w,y+46);x.quadraticCurveTo(X+step/2+w/2,y+38,X+step,y+100);x.lineTo(X+step,y+30);x.fill();
   for(let wy=y+24;wy<340;wy+=54){x.fillStyle=rnd(X+wy+seed)>.7?mixc(top,'#ffd27a',.6):mixc(col,'#000000',.4);x.fillRect(X+w/2-4,wy,8,18);x.beginPath();x.arc(X+w/2,wy,4,3.14,0);x.fill()}x.fillStyle=col}
  return c};
 return art[key]=[sky,arches(mixc(far,top,.14),mixc(far,top,.4),128,30,170,l*10),arches(mixc(dark,far,.45),mixc(far,top,.2),160,46,120,l*10+5)]}
function backdrop(){const [sky,farL,nearL]=layers(L),top=LEVELS[L].col[1];g.drawImage(sky,0,0,320,192);
 for(const [img,sp,dy] of [[farL,.18,0],[nearL,.4,10]]){const off=(cam.x*sp)%320,y=dy-(cam.y-32)*sp*.3;g.drawImage(img,-off,y,320,192);g.drawImage(img,320-off,y,320,192)}
 g.save();g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const x=((i*140-cam.x*.25)%420+420)%420-60,a=.05+Math.sin(t/70+i*2)*.02;const gr=g.createLinearGradient(x,0,x-50,192);gr.addColorStop(0,`rgba(255,240,210,${a*1.8})`);gr.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x,0);g.lineTo(x+34,0);g.lineTo(x-20,192);g.lineTo(x-90,192);g.fill()}g.restore();
 for(let i=0;i<34;i++)R((i*83-cam.x*.3+3200)%320,192-((i*47+t*.18*(1+i%3))%192),1,1,top+(i%3?'80':'cc'))}
function mist(){for(let i=0;i<7;i++){const x=((i*71+t*(.12+i%3*.05)-cam.x*1.1)%440+440)%440-60;glow(x,186+Math.sin(t/60+i)*5,44,LEVELS[L].col[1],.22)}
 let v=art.vig;if(!v){let q;[v,q]=canvas(320,192);const gr=q.createRadialGradient(160,100,70,160,100,210);gr.addColorStop(0,'#00000000');gr.addColorStop(1,'#000000b8');q.fillStyle=gr;q.fillRect(0,0,320,192);art.vig=v}g.drawImage(v,0,0,320,192)}
function torch(X,Y){R(X+7,Y+6,2,8,'#5a3820');R(X+5,Y+6,6,2,'#c9a23a');const f=Math.sin(t/4+X)*1.2;glow(X+8,Y+2,34+f*2,'#ff9a3c',.8);
 for(const [w,h,c] of [[6,8,'#ff5a1f'],[4,6,'#ff9a3c'],[2,3,'#fff0a0']]){g.fillStyle=c;g.beginPath();g.moveTo(X+8-w/2,Y+6);g.quadraticCurveTo(X+8-w/2,Y+3,X+8+f*.6,Y+6-h-f*.5);g.quadraticCurveTo(X+8+w/2,Y+3,X+8+w/2,Y+6);g.fill()}
 if(t%9==0)parts.push({x:X+8,y:Y,vx:Math.sin(t+X)*.2,vy:-.5,c:'#ffb060',t:26})}
function tiles(){const [wall,top]=LEVELS[L].col,x0=Math.floor(cam.x/T),x1=Math.floor((cam.x+320)/T)+1;
 for(let x=Math.max(2,x0-2);x<=Math.min(map[0].length-1,x1+2);x++)if(x%9==4)for(let y=12;y>2;y--)if(!solid(tile(x,y))&&!solid(tile(x,y-1))&&solid(tile(x,y+1))&&tile(x,y)!='>'){torch(x*T,(y-2)*T);break}
 for(let y=0;y<ROWS;y++)for(let x=x0;x<=x1;x++){const c=map[y][x];if(!c)continue;const X=x*T,Y=y*T;
 if(solid(c)){g.drawImage(stone(L,(x*7+y*13)%6),X,Y,16,16);
  if(!solid(tile(x,y-1))){R(X,Y,16,4,mixc(top,wall,.3));R(X,Y,16,1.5,mixc(top,'#ffffff',.45));R(X,Y+4,16,1,'#0009');for(let i=0;i<5;i++){const h=.5+rnd(x*9+i)*1.5,b=X+i*3.2+1;R(b,Y-h+1,1,h,i%2?top:mixc(top,'#ffffff',.3))}
   for(let i=0;i<3;i++)R(X+2+i*5,Y+4,1.5,1+rnd(x+i*7)*4,mixc(top,wall,.5))}
  if(!solid(tile(x,y+1))&&y<ROWS-1){R(X,Y+15,16,1,'#05030c');R(X,Y+16,16,3,'#0006');R(X,Y+19,16,3,'#0003');if(rnd(x*3+y)>.6)for(let i=0;i<9;i+=2)R(X+7+Math.sin(i+t/40)*.7,Y+16+i,1.5,1.5,mixc(wall,top,.35))}
  if(!solid(tile(x-1,y)))R(X,Y,1,16,mixc(top,'#ffffff',.25));if(!solid(tile(x+1,y))){R(X+14,Y,2,16,'#0007');R(X+16,Y+2,3,14,'#0003')}
  if(c=='x'){glow(X+8,Y+8,16,'#ffb347',.6);[[7,1],[8,3],[7,5],[6,7],[7,9],[8,11],[9,13],[5,8],[4,9],[10,12]].forEach(([a,b])=>{R(X+a,Y+b,1.5,2,'#ffd24a');R(X+a+.5,Y+b,.5,2,'#fff6c0')})}}
 if(c=='^'){R(X,Y+14,16,2,'#2a2438');for(let i=0;i<4;i++){const h=9+(i%2)*3;g.fillStyle='#eef0ff';g.beginPath();g.moveTo(X+i*4,Y+16);g.lineTo(X+i*4+2,Y+16-h);g.lineTo(X+i*4+2,Y+16);g.fill();g.fillStyle='#6a6f94';g.beginPath();g.moveTo(X+i*4+2,Y+16);g.lineTo(X+i*4+2,Y+16-h);g.lineTo(X+i*4+4,Y+16);g.fill()}}
 if(c=='*'){const o=Math.sin(t/12)*2;glow(X+8,Y+8+o,30,'#5ee7e7',.9);for(let k=0;k<6;k++){const a=t/40+k*1.047;R(X+8+Math.cos(a)*11,Y+8+o+Math.sin(a)*11,1,1,'#d9ffff')}
  for(let i=0;i<22;i++){const w=i<9?i*.8:(22-i)*.55;R(X+8-w/2,Y+2+i*.55+o,w/2,.5,'#b8ffff');R(X+8,Y+2+i*.55+o,w/2,.5,'#2f9fb8')}}
 if(c=='>'){if(shard)glow(X+8,Y,46,'#ffd24a',.9);R(X-4,Y-19,24,35,'#05030c');R(X-3,Y-18,22,34,mixc(wall,'#ffffff',.15));R(X-1,Y-16,18,32,'#05030c');for(let i=0;i<8;i++)R(X+1+i*.5,Y-14+i*.5,14-i,29-i*.5,shard?mixc('#8a5a10','#fff6c0',i/7):mixc('#111018','#2a2838',i/7))}}
 for(const o of orbs){const y=o.y+Math.sin(t/20+o.x)*1.5;glow(o.x,y,24,'#7ff6ff',.85);R(o.x-.5,y-14,1,9,'#667');R(o.x-3,y-4,6,8,'#3fbfd8');R(o.x-3,y-4,3,8,'#9ff6ff');R(o.x-4,y-5.5,8,2,'#c9a23a');R(o.x-3,y+4,6,1.5,'#8a6a20');R(o.x-1,y-2,2,3,'#fff')}}
function actor(f,spr,alpha=1){const fr=f.walk?(t>>2+(f.sprint?0:1))%4:!f.on&&spr=='hero'?2:spr=='hero'?((t>>5)&1):0,size=spr=='brute'?34:spr=='king'?40:28,swingT=f.atk>8?(f.atk-8)/10:0;
 g.save();g.globalAlpha=alpha;g.translate(f.x,f.y+9);if(f.stun){g.rotate(1.3*f.face)}g.scale(f.face,1);g.rotate(f.dash?.3:swingT*.3+(f.wall?-.15:0)+(f.walk?.06:0));
 const sq=f.dash?[1.25,.85]:!f.on&&Math.abs(f.vy)>3?[.88,1.14]:[1,1+(f.walk?0:Math.sin(t/22)*.015)];g.scale(...sq);g.drawImage(sprite(spr,fr,f.flash%2==1),-size/2,-size*.96,size,size);g.restore()}
const MENU=()=>[...(saved?['CONTINUE - CHAPTER '+(saved+1)]:[]),'NEW GAME','HOW TO PLAY','MUSIC: '+(musicOn?'ON':'OFF')];
const PAUSE=()=>['RESUME','RESTART CHAPTER','MUSIC: '+(musicOn?'ON':'OFF'),'MAIN MENU'];
function serif(s,x,y,sz,c='#f3ead8',al='center'){g.font=`${sz}px 'Cormorant Garamond',Garamond,'Palatino Linotype',Georgia,serif`;g.textAlign=al;g.fillStyle='#000c';g.fillText(s,x+.75,y+1);g.fillStyle=c;g.fillText(s,x,y)}
function flourish(x,y,w,c='#e8dcc4'){g.strokeStyle=c;g.lineWidth=.6;for(const d of [-1,1]){g.beginPath();g.moveTo(x+d*5,y);g.lineTo(x+d*w,y);g.stroke();g.beginPath();g.moveTo(x+d*w*.55,y);g.bezierCurveTo(x+d*w*.75,y-7,x+d*w*.9,y-3,x+d*w*.82,y);g.stroke();g.beginPath();g.moveTo(x+d*w*.3,y);g.quadraticCurveTo(x+d*w*.2,y+4,x+d*w*.12,y+2);g.stroke()}
 g.fillStyle=c;g.beginPath();g.moveTo(x,y-3);g.lineTo(x+3,y);g.lineTo(x,y+3);g.lineTo(x-3,y);g.fill()}
function list(items,y,x=160){items.forEach((m,i)=>{const on=i==menuSel%items.length;serif(m,x,y+i*12,on?10.5:9,on?'#ffffff':'#c9b9b0');if(on){const w=g.measureText(m).width/2+9,p=Math.sin(t/10);for(const d of [-1,1]){const X=x+d*(w+p),Y=y+i*12-3.5;g.fillStyle='#ff4560';g.beginPath();g.moveTo(X-d*3,Y);g.lineTo(X+d*3,Y-2.5);g.lineTo(X+d*9,Y);g.lineTo(X+d*3,Y+2.5);g.fill()}}})}
// cover art is painted at half size and scaled up so it keeps a pixel edge
let cover;
function paintCover(){if(!cover){cover=document.createElement('canvas');cover.width=640;cover.height=384}const c=cover.getContext('2d');c.setTransform(2,0,0,2,0,0);
 const path=(col,pts)=>{c.fillStyle=col;c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))p.length==4?c.quadraticCurveTo(...p):c.lineTo(...p);c.fill()};
 const sky=c.createLinearGradient(0,0,0,192);sky.addColorStop(0,'#07040a');sky.addColorStop(.55,'#38081c');sky.addColorStop(1,'#8a1528');c.fillStyle=sky;c.fillRect(0,0,320,192);
 const halo=c.createRadialGradient(232,84,10,232,84,120);halo.addColorStop(0,'#ffd9c8cc');halo.addColorStop(.35,'#d0394a66');halo.addColorStop(1,'#d0394a00');c.fillStyle=halo;c.fillRect(0,0,320,192);
 c.fillStyle='#f6e6da';c.beginPath();c.arc(232,82,46,0,7);c.fill();c.strokeStyle='#f6e6da55';c.lineWidth=.7;for(const r of [53,62]){c.beginPath();c.arc(232,82,r,t/300*(r%2?1:-1),t/300*(r%2?1:-1)+5.2);c.stroke()}
 for(let i=0;i<9;i++){const x=i*42-10,h=30+rnd(i+3)*48;path('#1c0612',[[x,192],[x+3,192-h],[x+9,192-h-22-rnd(i)*18],[x+15,192-h],[x+19,192]])}
 // hanging broken chains
 c.strokeStyle='#0a0308';c.lineWidth=1.4;for(const [x,n] of [[18,17],[40,9],[292,13],[308,21]])for(let i=0;i<n;i++){c.beginPath();c.ellipse(x+Math.sin(t/60+x)*i*.18,i*5,i%2?1:2.2,3.4,0,0,7);c.stroke()}
 // crag
 path('#050205',[[160,192],[188,160],[203,165],[214,146],[236,143],[252,149],[264,166],[290,160],[320,178],[320,192]]);
 // Vael: a tall silhouette, cloak torn by the wind
 const w=Math.sin(t/22)*5,v=Math.sin(t/15+1)*4;
 path('#0b0410',[[228,70],[206,80,196,104],[188,126,150+w,128+v],[178,130,168+v,140],[180,136,190,136],[176,146,158+w,156],[190,148,204,143],[200,152,192+v,162],[214,152,222,146],[246,147],[252,110,246,76]]);
 path('#2a0a1c',[[229,78],[212,100,196,122],[214,116,224,108],[216,128,212,142],[230,126,234,96]]);
 path('#0b0410',[[220,76],[229,66],[240,66],[252,76],[256,96],[246,92],[244,148],[234,146],[232,118],[226,146],[219,147]]);
 path('#e8b890',[[230,58],[241,58],[243,66],[238,71],[231,68]]);
 path('#f3eef8',[[227,68],[224,52,232,49],[240,45,245,54],[241,55],[234,54],[232,62],[222,70,208+w,66+v*.6],[218,72,227,68]]);
 path('#f3eef8',[[232,65],[242,65],[244,70],[240,86,236+w*.4,90],[236,78,230,72]]);
 c.fillStyle='#7ff6ff';c.fillRect(235,60,2.5,1.5);c.fillRect(240,60,2,1.5);
 path('#c9a23a',[[222,77],[229,72],[233,80],[224,84]]);path('#c9a23a',[[251,77],[244,72],[241,80],[250,84]]);
 c.strokeStyle='#d0394a';c.lineWidth=.8;c.beginPath();c.moveTo(226,82);c.quadraticCurveTo(212,108,188,124);c.moveTo(225,106);c.lineTo(246,103);c.stroke();
 c.strokeStyle='#150810';c.lineWidth=2.6;c.beginPath();c.moveTo(262,45);c.lineTo(257,148);c.stroke();path('#0b0410',[[244,80],[260,92],[258,99],[243,92]]);
 const gl=c.createRadialGradient(262.5,36,1,262.5,36,26);gl.addColorStop(0,'#bffcffee');gl.addColorStop(1,'#7ff6ff00');c.fillStyle=gl;c.fillRect(236,10,54,54);
 path('#e8ffff',[[262.5,25],[268,37],[262.5,47],[257,37]]);path('#5ee7e7',[[262.5,25],[262.5,47],[257,37]]);
 const mist=c.createLinearGradient(0,150,0,192);mist.addColorStop(0,'#8a152800');mist.addColorStop(1,'#8a152866');c.fillStyle=mist;c.fillRect(0,150,320,42);
 const shade=c.createLinearGradient(0,0,190,0);shade.addColorStop(0,'#000000a0');shade.addColorStop(1,'#00000000');c.fillStyle=shade;c.fillRect(0,0,190,192)}
function title(){paintCover();g.drawImage(cover,0,0,320,192);
 for(let i=0;i<60;i++){const y=192-((i*47+t*(.15+i%4*.08))%200),x=(i*83+Math.sin(t/50+i)*9+320)%320;R(x,y,i%9?.5:1.25,i%9?.5:1.25,i%3?'#ff8a70':'#fff1e0')}
 flourish(104,18,62);g.save();g.shadowColor='#ff3050';g.shadowBlur=18;serif('H O L L O W V E I L',104,46,19,'#fff7ea');g.restore();flourish(104,55,78);serif('T H E   A R C H M A G E \' S   D E B T',104,68,7,'#e9b9a8')}
function draw(){g.save();R(0,0,320,192,'#0c0914');
 if(state=='title'){title();list(MENU(),MENU().length>3?100:106,104);serif('UP / DOWN  ·  SPACE',104,184,7,'#a9939a')}
 else if(state=='help'){title();R(20,70,280,118,'#000e');['A/D MOVE     SPACE JUMP (AGAIN: DOUBLE, HOLD: GLIDE)','SHIFT DASH (HOLD TO SPRINT)    WALLS: SLIDE + KICK OFF','X STRIKE     DOWN+X IN AIR: BOUNCE     F ARCANE BOLT','E VEIL (30 SEC, 3 SEC COOLDOWN)     Q POSSESS / LEAVE','ESC PAUSE    R RESTART','PS4: CROSS, R2, SQUARE, R1, TRIANGLE, CIRCLE'].forEach((s,i)=>txt(s,160,84+i*15,'#fff','center',7));txt('SPACE TO GO BACK',160,180,'#ffd24a')}
 else if(state=='story'){const who=script[line][0];for(let i=0;i<40;i++)R((i*71)%320,(192-(t*(.2+i%3*.1)+i*29)%192+192)%192,1,1,'#3a3a82');
  if(who!='N')g.drawImage(sprite(who,who=='raven'?(t>>3)%4:0),116,22+Math.sin(t/20)*3,88,88);dialog(112);txt('SPACE >',308,12,'#8b93a7','right')}
 else if(state=='end'){title();serif('THE END',104,112,22,'#ffd9a0');serif('Thank you for playing',104,130,10);serif('SPACE',104,184,7,'#a9939a')}
 else{g.save();backdrop();if(shake){shake--;g.translate((shake%3-1)*1.5,((shake>>1)%3-1)*1.5)}g.translate(-Math.round(cam.x*4)/4,-Math.round(cam.y*4)/4);tiles();
  ghosts=ghosts.filter(q=>{g.save();g.globalAlpha=q.t/55;g.translate(q.x,q.y+9);g.scale(q.face,1);g.drawImage(sprite('hero',2),-14,-27,28,28);g.restore();return --q.t>0});
  if(!host)glow(me.x,me.y-4,34,'#4aa8ff',.45);for(const f of foes){if(f.kind=='k')glow(f.x,f.y-8,54,'#ff4060',.7);actor(f,f.spr);if(f.stun)txt('z',f.x+6,f.y-14-(t%40)/10,'#c9a0ff');else if(f.alert&&f!==host&&f.kind!='k')txt('!',f.x,f.y-20,'#ff5050','center',10)}
  if(host)R(host.x-2,host.y-23+Math.sin(t/8),4,3,'#7ff6ff');else actor(me,'hero',veil?.28+Math.sin(t/8)*.08:me.inv%8>4?.35:1);
  for(const a of shots){glow(a.x,a.y,18,a.c,.9);R(a.x-4,a.y-2,8,4,a.c);R(a.x-2,a.y-1,4,2,'#fff')}
  slashes=slashes.filter(e=>{g.strokeStyle=e.t>5?'#fff':'#7ff6ff';g.lineWidth=e.t/2.5;g.beginPath();const a=e.down?1.57:e.face>0?0:3.14;g.arc(e.x-(e.down?0:e.face*8),e.y-(e.down?8:0),14,a-1.2,a+1.2);g.stroke();return --e.t>0});
  parts=parts.filter(q=>{q.x+=q.vx;q.y+=q.vy;R(q.x,q.y,q.t>14?2:1,q.t>14?2:1,q.c);return --q.t>0});
  g.restore();mist();if(veil){g.globalCompositeOperation='saturation';R(0,0,320,192,'#808080');g.globalCompositeOperation='source-over'}
  R(0,0,320,20,'#000a');const hp=host?host.hp:me.hp,max=host?host.max:5;for(let i=0;i<max;i++)R(4+i*8,3,6,6,i<hp?(host?'#c9a0ff':'#e0455a'):'#333');R(4,12,50,4,'#222');R(4,12,me.mana/2,4,'#7ff6ff');
  txt(host?(exposed?'EXPOSED':'DISGUISED'):veil?'VEILED '+Math.ceil(veil/60):cool?'WAIT '+Math.ceil(cool/60):'VEIL READY',120,10,exposed&&host?'#ff6060':'#5ee7e7');
  txt(LEVELS[L].name,316,10,'#ffd24a','right');const boss=foes.find(f=>f.kind=='k');if(boss&&Math.abs(boss.x-body().x)<220){R(60,176,200,5,'#300');R(60,176,200*boss.hp/boss.max,5,'#ff4060');txt('REGENT CORVIN',160,173,'#fff')}
  if(msgT)txt(msg,160,188);if(state=='pause'){R(0,0,320,192,'#000b');txt('PAUSED',160,60,'#5ee7e7','center',18);list(PAUSE(),92)}}
 g.restore();if(fade){R(0,0,320,192,`rgba(0,0,0,${fade--/40})`)}}
// ---------------- input and flow ----------------
const keys={};const wake=()=>{try{ac=ac||new AudioContext();ac.resume()}catch(x){}};onkeydown=e=>{keys[e.code]=true;e.preventDefault();wake()};onkeyup=e=>keys[e.code]=false;onpointerdown=wake;onblur=()=>{for(const k in keys)keys[k]=false};let prev={};
function read(){const p=[...(navigator.getGamepads?.()||[])].find(x=>x)||{buttons:[],axes:[0,0]},b=i=>p.buttons[i]?.pressed;
 const n={l:keys.ArrowLeft||keys.KeyA||b(14)||p.axes[0]<-.4,r:keys.ArrowRight||keys.KeyD||b(15)||p.axes[0]>.4,u:keys.ArrowUp||keys.KeyW||b(12)||p.axes[1]<-.5,d:keys.ArrowDown||keys.KeyS||b(13)||p.axes[1]>.5,
  jump:keys.Space||keys.KeyZ||b(0),ok:keys.Space||keys.Enter||b(0),dash:keys.ShiftLeft||keys.KeyC||b(7),atk:keys.KeyX||keys.KeyJ||b(2),bolt:keys.KeyF||keys.KeyV||b(5),veil:keys.KeyE||b(3),poss:keys.KeyQ||b(1),reset:keys.KeyR||b(8),pause:keys.Escape||b(9)};
 for(const k in n)n[k+'P']=!!n[k]&&!prev[k];prev=n;return n}
function tick(k){music();t++;
 if(state=='play'){if(k.pauseP){state='pause';menuSel=0}else if(k.resetP){load(L);say('RESTARTED')}else update(k);return}
 const items=state=='title'?MENU():state=='pause'?PAUSE():[];
 if(items.length){if(k.uP){menuSel=(menuSel+items.length-1)%items.length;beep(440)}if(k.dP){menuSel=(menuSel+1)%items.length;beep(440)}
  if(state=='pause'&&k.pauseP){state='play';return}if(!k.okP)return;const m=items[menuSel%items.length];beep(880);
  if(m.startsWith('MUSIC'))musicOn=!musicOn;else if(m.startsWith('CONTINUE'))level(saved);else if(m=='NEW GAME')level(0);else if(m=='HOW TO PLAY')state='help';
  else if(m=='RESUME')state='play';else if(m=='RESTART CHAPTER'){load(L);state='play'}else if(m=='MAIN MENU'){state='title';menuSel=0}return}
 if(!k.okP)return;if(state=='help'){state='title';return}if(state=='end'){state='title';menuSel=0;return}
 if(typed<script[line][1].length){typed=999;return}if(++line>=script.length){line=0;then()}else typed=0}
let last=0,acc=0;function loop(ts){acc+=Math.min(100,ts-last);last=ts;while(acc>=1000/60){tick(read());acc-=1000/60}draw();requestAnimationFrame(loop)}
load(0);requestAnimationFrame(loop);

;return {ENDING,WHO,ART,sprite,LEVELS,stone,layers,KIND,cover:()=>{paintCover();return cover}}}
__testFrame=f=>{if(f!=3)return;try{const C=CLX_BOOT();const meta={art:{},levels:[],ending:C.ENDING,who:C.WHO};
 for(const nm in C.ART){let n=0;for(let fr=0;fr<6;fr++){let cvx;try{cvx=C.sprite(nm,fr)}catch(e){break}const d=cvx.getContext('2d').getImageData(0,0,cvx.width,cvx.height).data;let any=0;for(let q=3;q<d.length;q+=4)if(d[q]){any=1;break}if(!any)break;N.shotCtx(cvx.getContext('2d'),OUT+'cspr_'+nm+'_'+fr+'.png');n++}meta.art[nm]=n}
 C.LEVELS.forEach((v,i)=>{const g=Array.from({length:16},()=>Array(v.w).fill('.'));v.build((x,y,c,n=1,m=1)=>{for(let j=0;j<m;j++)for(let k=0;k<n;k++)g[y+j][x+k]=c});
  meta.levels.push({name:v.name,col:v.col,w:v.w,rows:g.map(r=>r.join('')),story:v.story,after:v.after});
  for(let vv=0;vv<4;vv++){try{N.shotCtx(C.stone(i,vv).getContext('2d'),OUT+'cstone_'+i+'_'+vv+'.png')}catch(e){console.log('stone',e);break}}
  try{C.layers(i).forEach((c,j)=>N.shotCtx(c.getContext('2d'),OUT+'cbg_'+i+'_'+j+'.png'))}catch(e){console.log('layers',e)}});
 try{N.shotCtx(C.cover().getContext('2d'),OUT+'ccover.png')}catch(e){console.log('cover',e)}
 console.log('@@JSON@@'+JSON.stringify(meta))}catch(e){console.log('EXPORT3 FAIL',e,e.stack)}N.quit()};
