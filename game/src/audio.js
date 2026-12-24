// ===== audio: synthesised instruments, music and sound effects =====
let AC=null,mfilt=null,muffled=false,master,musicBus,sfxBus,revIn,NOISE;
const OPT={music:7,sfx:8,shake:1};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('hollowveil-opt')||'{}'))}catch(e){}
function saveOpt(){try{localStorage.setItem('hollowveil-opt',JSON.stringify(OPT))}catch(e){}setVolumes()}
function audioInit(){if(AC){if(AC.state=='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 master=AC.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=4;master.connect(AC.destination);
 musicBus=AC.createGain();sfxBus=AC.createGain();mfilt=AC.createBiquadFilter();mfilt.type='lowpass';mfilt.frequency.value=18000;musicBus.connect(mfilt);mfilt.connect(master);sfxBus.connect(master);
 const len=AC.sampleRate*2.8,ir=AC.createBuffer(2,len,AC.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
 const conv=AC.createConvolver();conv.buffer=ir;revIn=AC.createGain();const rg=AC.createGain();rg.gain.value=.32;revIn.connect(conv);conv.connect(rg);rg.connect(master);
 NOISE=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const nd=NOISE.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;setVolumes()}
function setVolumes(){if(!AC)return;musicBus.gain.value=Math.pow(OPT.music/10,1.6)*.6;sfxBus.gain.value=Math.pow(OPT.sfx/10,1.4)*.85}
const mtof=m=>440*Math.pow(2,(m-69)/12);
function nn(s){const m=/^([a-g])(#|b)?(\d)$/.exec(s);return 12*(+m[3]+1)+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0)}
function envG(t,a,peak,hold,rel,dest){const gn=AC.createGain();gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(peak,t+a);gn.gain.setTargetAtTime(peak*.7,t+a,hold*.5);gn.gain.setTargetAtTime(0,t+a+hold,rel/3);gn.connect(dest);return gn}
function osc(type,f,t,end,dest,det=0){const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(dest);o.start(t);o.stop(end);return o}
function lp(f,q,dest){const b=AC.createBiquadFilter();b.type='lowpass';b.frequency.value=f;b.Q.value=q||.7;b.connect(dest);return b}
function send(node,amt){const s=AC.createGain();s.gain.value=amt;node.connect(s);s.connect(revIn)}
// instruments
const INST={
 pluck(m,t,d,v,out){const g=envG(t,.004,v*.5,.05,.9,out);send(g,.35);const f=lp(3200,1,g);osc('triangle',mtof(m),t,t+1.6,f);const g2=AC.createGain();g2.gain.value=.25;g2.connect(f);osc('sine',mtof(m+12),t,t+1,g2)},
 bell(m,t,d,v,out){const g=envG(t,.003,v*.45,.1,2.6,out);send(g,.5);const car=osc('sine',mtof(m),t,t+3.2,g);const mod=AC.createOscillator(),mg=AC.createGain();mod.frequency.value=mtof(m)*3.5;mg.gain.setValueAtTime(mtof(m)*1.6,t);mg.gain.exponentialRampToValueAtTime(1,t+1.8);mod.connect(mg);mg.connect(car.frequency);mod.start(t);mod.stop(t+3.2)},
 pad(m,t,d,v,out){const g=envG(t,.5,v*.18,d,1.4,out);send(g,.5);const f=lp(1100,.8,g);for(const det of [-8,8])osc('sawtooth',mtof(m),t,t+d+2,f,det)},
 lead(m,t,d,v,out){const g=envG(t,.02,v*.2,d*.8,.25,out);send(g,.35);const f=lp(2200,2,g);const o=osc('sawtooth',mtof(m),t,t+d+.6,f);const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+.3);l.connect(lg);lg.connect(o.detune);l.start(t);l.stop(t+d+.6);osc('square',mtof(m),t,t+d+.6,lp(1400,1,g),4)},
 soft(m,t,d,v,out){const g=envG(t,.03,v*.28,d*.8,.4,out);send(g,.45);osc('triangle',mtof(m),t,t+d+.8,lp(1800,1,g));osc('sine',mtof(m+12),t,t+d+.8,g)},
 bass(m,t,d,v,out){const g=envG(t,.008,v*.4,d*.7,.12,out);const f=lp(420,2,g);osc('triangle',mtof(m),t,t+d+.4,f);osc('square',mtof(m),t,t+d+.4,lp(260,1,g))},
 choir(m,t,d,v,out){const g=envG(t,.35,v*.2,d,1,out);send(g,.6);for(const [fq,q] of [[700,4],[1150,5]]){const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=fq;b.Q.value=q;b.connect(g);for(const det of [-10,0,10])osc('sawtooth',mtof(m),t,t+d+1.5,b,det)}},
 organ(m,t,d,v,out){const g=envG(t,.04,v*.14,d,.35,out);send(g,.5);[1,2,3,4].forEach((h,i)=>{const gg=AC.createGain();gg.gain.value=[1,.6,.3,.25][i];gg.connect(g);osc('sine',mtof(m)*h,t,t+d+.6,gg)})}};
function drum(k,t,v,out){if(!AC)return;
 if(k=='k'){const g=envG(t,.002,v*.9,.06,.25,out);const o=osc('sine',120,t,t+.4,g);o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(38,t+.18)}
 if(k=='s'){const g=envG(t,.002,v*.45,.03,.18,out);send(g,.25);const n=AC.createBufferSource();n.buffer=NOISE;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=1800;b.Q.value=.8;n.connect(b);b.connect(g);n.start(t);n.stop(t+.3);osc('triangle',190,t,t+.1,envG(t,.001,v*.3,.02,.06,out))}
 if(k=='h'){const g=envG(t,.001,v*.16,.01,.04,out);const n=AC.createBufferSource();n.buffer=NOISE;const b=AC.createBiquadFilter();b.type='highpass';b.frequency.value=7000;n.connect(b);b.connect(g);n.start(t);n.stop(t+.1)}
 if(k=='t'){const g=envG(t,.002,v*.5,.06,.3,out);send(g,.3);const o=osc('sine',150,t,t+.5,g);o.frequency.exponentialRampToValueAtTime(70,t+.3)}
 if(k=='a'){const g=envG(t,.001,v*.22,.02,.5,out);send(g,.5);for(const f of [1240,1730,2610])osc('square',f,t,t+.6,lp(5000,1,g))}}
// songs: chords one per bar, melody in eighths ('-' holds, '.' rests), drum lines in sixteenths
const CHD=(r,q)=>[r,q];
function chordNotes(r,q){return {m:[0,3,7],M:[0,4,7],s:[0,5,7],d:[0,3,6],m7:[0,3,7,10],M7:[0,4,7,11]}[q].map(x=>r+x)}
const SONGS={
 title:{bpm:64,chords:[CHD(50,'m'),CHD(46,'M'),CHD(53,'M'),CHD(45,'M')],mel:'bell',melody:'d5 - - f5 a5 - g5 f5 | f5 - d5 - c5 - bb4 - | a4 - c5 - f5 - e5 c5 | e5 - - - c#5 - - - | d5 - - f5 a5 - d6 - | c6 - bb5 a5 g5 - f5 - | f5 - e5 - c5 - a4 - | a4 - - - - - - -',arp:'pluck',arpPat:[0,1,2,3,2,1,0,1],arpEvery:2,pad:1,bassPat:[0],drums:null,bars:8},
 crypt:{bpm:80,chords:[CHD(45,'m'),CHD(41,'M'),CHD(48,'M'),CHD(43,'M'),CHD(45,'m'),CHD(41,'M'),CHD(40,'M'),CHD(40,'M')],mel:'soft',melody:'a4 - c5 - e5 - d5 c5 | c5 - a4 - f4 - a4 - | g4 - c5 - e5 - g5 - | f5 - e5 - d5 - - - | e5 - a5 - g5 - e5 - | f5 - e5 c5 a4 - c5 - | b4 - g#4 - e4 - g#4 - | b4 - - - - - - -',arp:'pluck',arpPat:[0,2,1,3,2,1],arpEvery:2,pad:1,bassPat:[0,10],drums:{k:'x.......x.......',h:'....x.......x...'},cdrums:{k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}},
 stair:{bpm:96,chords:[CHD(40,'m'),CHD(48,'M'),CHD(43,'M'),CHD(50,'M'),CHD(40,'m'),CHD(48,'M'),CHD(47,'M'),CHD(47,'M')],mel:'lead',melody:'e5 - g5 - b5 - a5 g5 | g5 - e5 - c5 - e5 - | d5 - g5 - b5 - d6 - | c6 - b5 a5 f#5 - - - | g5 - e5 - b4 - e5 - | c5 - e5 - g5 - c6 - | b5 - a5 - f#5 - d#5 - | b4 - - - - - - -',arp:'pluck',arpPat:[0,1,2,1],arpEvery:2,pad:1,bassPat:[0,6,8,12],drums:{k:'x.......x.......',t:'..........x...x.',h:'..x...x...x...x.'},cdrums:{k:'x..x..x.x..x..x.',s:'....x.......x...',t:'.............xx.',h:'x.x.x.x.x.x.x.x.'}},
 bell:{bpm:76,chords:[CHD(41,'m'),CHD(49,'M'),CHD(44,'M'),CHD(51,'M'),CHD(41,'m'),CHD(49,'M'),CHD(48,'M'),CHD(48,'M')],mel:'bell',melody:'f5 - - ab5 - - c6 - | bb5 - - ab5 - - f5 - | eb5 - - f5 - - ab5 - | g5 - - - eb5 - - - | f5 - ab5 - c6 - db6 - | c6 - bb5 - ab5 - f5 - | e5 - g5 - bb5 - g5 - | e5 - - - - - - -',arp:'soft',arpPat:[0,2,1,2],arpEvery:4,pad:1,bassPat:[0,8],drums:{k:'x...............',h:'........x.......'},cdrums:{k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.'}},
 foundry:{bpm:104,chords:[CHD(48,'m'),CHD(44,'M'),CHD(46,'M'),CHD(43,'M'),CHD(48,'m'),CHD(44,'M'),CHD(41,'m'),CHD(43,'M')],mel:'lead',melody:'c5 - eb5 - g5 - eb5 c5 | ab4 - c5 - eb5 - c5 - | bb4 - d5 - f5 - d5 bb4 | b4 - d5 - g5 - - - | g5 - f5 eb5 d5 - c5 - | eb5 - c5 - ab4 - c5 - | f5 - ab5 - c6 - ab5 - | g5 - - - b4 - - -',arp:'pluck',arpPat:[0,0,2,1],arpEvery:2,pad:1,bassPat:[0,3,8,11],drums:{k:'x.......x.......',a:'....x.......x...'},cdrums:{k:'x..x....x..x....',a:'....x.......x..x',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}},
 choir:{bpm:70,chords:[CHD(46,'m'),CHD(42,'M'),CHD(49,'M'),CHD(41,'M'),CHD(46,'m'),CHD(42,'M'),CHD(39,'m'),CHD(41,'M')],mel:'choir',melody:'bb4 - - db5 - - f5 - | gb5 - - f5 - - db5 - | f5 - - ab5 - - db6 - | c6 - - - a5 - - - | bb5 - - ab5 - - f5 - | gb5 - f5 - db5 - bb4 - | eb5 - gb5 - bb5 - gb5 - | f5 - - - - - - -',arp:'organ',arpPat:[0,1,2,1],arpEvery:4,pad:1,bassPat:[0],drums:null,cdrums:{k:'x.......x.......',t:'....x.......x...'}},
 spire:{bpm:84,chords:[CHD(45,'m'),CHD(50,'m'),CHD(40,'M'),CHD(45,'m'),CHD(41,'M'),CHD(50,'m'),CHD(40,'M'),CHD(40,'M')],mel:'lead',melody:'a4 - - c5 b4 - a4 - | f5 - e5 - d5 - - - | g#4 - b4 - e5 - d5 - | c5 - - - a4 - - - | a5 - - g5 f5 - e5 - | d5 - f5 - a5 - g5 f5 | e5 - - - g#5 - - - | b5 - - - - - - -',arp:'pluck',arpPat:[0,1,2,3],arpEvery:2,pad:1,bassPat:[0,8],drums:{k:'x.......x.......',t:'............x...'},cdrums:{k:'x..x....x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}},
 boss:{bpm:138,chords:[CHD(50,'m'),CHD(46,'M'),CHD(48,'M'),CHD(45,'M')],mel:'lead',melody:'d5 d5 f5 d5 a5 - g5 f5 | f5 - d5 - bb4 - d5 - | e5 e5 g5 e5 c6 - bb5 g5 | a5 - g5 - e5 - c#5 - | d6 - c6 - a5 - f5 - | g5 - f5 - d5 - f5 - | e5 - g5 - c6 - e6 - | c#6 - - - a5 - - -',arp:'pluck',arpPat:[0,1,2,1],arpEvery:1,pad:1,bassPat:[0,2,4,6,8,10,12,14],drums:{k:'x...x...x...x...',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx',t:'..............xx'},bars:8},
 final:{bpm:144,chords:[CHD(45,'m'),CHD(41,'M'),CHD(43,'M'),CHD(40,'M'),CHD(45,'m'),CHD(41,'M'),CHD(38,'m'),CHD(40,'M')],mel:'organ',mel2:'choir',melody:'a5 - e5 - a5 - c6 - | b5 - a5 - f5 - - - | g5 - d5 - g5 - b5 - | g#5 - - - e5 - - - | c6 - b5 - a5 - e5 - | f5 - a5 - c6 - f6 - | e6 - d6 - a5 - f5 - | g#5 - - - - - - -',arp:'pluck',arpPat:[0,1,2,3,2,1],arpEvery:1,pad:1,bassPat:[0,3,6,8,11,14],drums:{k:'x..x..x.x..x..x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',t:'............x.xx'}},
 orchard:{bpm:100,chords:[CHD(50,'m'),CHD(46,'M'),CHD(43,'m'),CHD(45,'M'),CHD(50,'m'),CHD(46,'M'),CHD(43,'m'),CHD(45,'M')],mel:'bell',melody:'d5 - f5 - a5 - f5 - | d5 - bb4 - f5 - d5 - | g5 - bb5 - d6 - bb5 - | a5 - - - c#5 - e5 - | f5 - e5 - d5 - a4 - | bb4 - d5 - f5 - bb5 - | a5 - g5 - f5 - e5 - | c#5 - - - a4 - - -',arp:'pluck',arpPat:[0,1,2,1,0,2],arpEvery:2,pad:1,bassPat:[0,8],drums:{k:'x.......x.......',h:'..x...x...x...x.'},cdrums:{k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}},
 vault:{bpm:72,chords:[CHD(40,'m'),CHD(45,'m'),CHD(48,'M'),CHD(47,'M'),CHD(40,'m'),CHD(45,'m'),CHD(43,'M'),CHD(47,'M')],mel:'soft',cm:'bell',melody:'e5 - - g5 - - b5 - | a5 - - - c6 - b5 a5 | g5 - - e5 - - c5 - | d#5 - - - f#5 - - - | e5 - g5 - b5 - e6 - | c6 - b5 - a5 - e5 - | d5 - g5 - b5 - d6 - | d#6 - - - b5 - - -',arp:'bell',arpPat:[0,2,1,2],arpEvery:4,pad:1,bassPat:[0],drums:{k:'x...............',h:'........x.......'},cdrums:{k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.'}},
 gauntlet:{bpm:132,chords:[CHD(48,'m'),CHD(44,'M'),CHD(46,'M'),CHD(43,'M'),CHD(48,'m'),CHD(44,'M'),CHD(41,'m'),CHD(43,'M')],mel:'lead',mel2:'organ',melody:'c5 c5 eb5 c5 g5 - f5 eb5 | c5 - ab4 - c5 - eb5 - | d5 d5 f5 d5 bb5 - ab5 g5 | g5 - f5 - d5 - b4 - | c6 - bb5 - g5 - eb5 - | ab5 - g5 - eb5 - c5 - | f5 - ab5 - c6 - f6 - | d6 - - - b5 - - -',arp:'pluck',arpPat:[0,1,2,1],arpEvery:1,pad:1,bassPat:[0,2,4,6,8,10,12,14],drums:{k:'x...x...x...x...',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx',a:'x...............'}},
 ending:{bpm:70,chords:[CHD(48,'M'),CHD(43,'M'),CHD(45,'m'),CHD(41,'M'),CHD(48,'M'),CHD(43,'M'),CHD(41,'M'),CHD(48,'M')],mel:'bell',melody:'e5 - - g5 - - c6 - | b5 - - a5 - - g5 - | a5 - - g5 - - e5 - | f5 - - - c5 - - - | e5 - g5 - c6 - e6 - | d6 - c6 - b5 - g5 - | a5 - g5 - f5 - e5 - | c5 - - - - - - -',arp:'pluck',arpPat:[0,1,2,1],arpEvery:2,pad:1,bassPat:[0],drums:null}};
for(const s of Object.values(SONGS)){s.notes=[];s.melody.split('|').forEach((bar,bi)=>{bar.trim().split(/\s+/).forEach((tok,i)=>{if(tok=='.'||tok=='-')return;let len=1;const toks=bar.trim().split(/\s+/);for(let j=i+1;j<toks.length&&toks[j]=='-';j++)len++;s.notes.push([bi*16+i*2,nn(tok),len*2])})});s.len=Math.max(s.chords.length,s.melody.split('|').length)*16}
let songName='',songGain=null,songStep=0,songTime=0,songCalm=false,songHot=false;
function playSong(name){if(!AC||name==songName)return;songName=name;const old=songGain;if(old){old.gain.setTargetAtTime(0,AC.currentTime,.4);setTimeout(()=>old.disconnect(),2500)}
 songGain=AC.createGain();songGain.gain.setValueAtTime(0,AC.currentTime);songGain.gain.linearRampToValueAtTime(1,AC.currentTime+.8);songGain.connect(musicBus);songStep=0;songTime=AC.currentTime+.08}
const CMPAT=[0,2,1,2,3,2,4,2];
function harmony(m,cn){let best=m-12;for(let o=-24;o<=12;o+=12)for(const c of cn){const h=c+o+12;if(h<=m-3&&h>best)best=h}return best}
function musicTick(){if(!AC||!songName||AC.state!='running')return;const S=SONGS[songName],sp=60/S.bpm/4;
 const want=(typeof state!='undefined'&&(state=='pause'||state=='mod'))||(typeof wheelOpen!='undefined'&&wheelOpen);if(want!=muffled&&mfilt){muffled=want;mfilt.frequency.setTargetAtTime(want?650:18000,AC.currentTime,.12)}
 while(songTime<AC.currentTime+.18){const st=songStep%S.len,sec=Math.floor(songStep/S.len)%4,bar=Math.floor(st/16)%S.chords.length,pos=st%16,[r,q]=S.chords[bar],cn=chordNotes(r,q),t=songTime,out=songGain,lastBar=st>=S.len-16;
  // section A: theme · B: counter-melody · A': theme with harmony · C: breakdown
  if(pos==0&&S.pad)for(const n of cn)INST.pad(n+12,t,sp*16,sec==3?1:.8,out);
  if(S.calm&&pos==0)INST[S.arp](r-12,t,sp*16,.5,out);
  if(sec==3&&!S.calm){if(pos==0){INST.bass(r-12,t,sp*12,.8,out);INST.choir(r+12,t,sp*14,.55,out)}if(pos%4==0)INST[S.arp]([...cn,...cn.map(x=>x+12)][(pos/4+bar)%6]+12,t,sp*4,.35,out)}
  else{
   if(S.bassPat.includes(pos))INST.bass(r-12+(S.bassPat.length>4&&pos%8==6?12:0),t,sp*(S.bassPat.length>4?1.8:6),.9,out);
   if(pos%S.arpEvery==0){const k=(pos/S.arpEvery)%S.arpPat.length,i=S.arpPat[k],ext=[...cn,...cn.map(x=>x+12)];INST[S.arp](ext[i%ext.length]+12,t,sp*S.arpEvery,sec==1?.38:.5,out)}
   if(!songCalm&&!S.calm){
    if(sec==1){if(pos%2==0&&(bar*3+pos)%14!=12){const ext=[...cn,...cn.map(x=>x+12),cn[0]+24];INST[S.cm||(S.mel=='bell'?'soft':'bell')](ext[CMPAT[(pos/2)%8]]+12,t,sp*2,.55,out)}}
    else for(const [s0,m,l] of S.notes)if(s0==st){INST[S.mel](m,t,sp*l,.75,out);if(S.mel2)INST[S.mel2](m-12,t,sp*l,.5,out);if(sec==2)INST[S.mel](harmony(m,cn),t,sp*l,.42,out)}}
   const D=songHot&&S.cdrums?S.cdrums:S.drums;if(D&&!songCalm){for(const k in D)if(D[k][pos]=='x')drum(k,t,.8,out);if(lastBar&&pos>=12)drum('t',t,.55+(pos-12)*.12,out)}}
  if(st==0&&songStep>0&&!songCalm&&!S.calm)drum('a',t,.25,out);
  songStep++;songTime+=sp}}
// sound effects
function sweep(type,f0,f1,dur,vol,at=0,filt=0){const t=AC.currentTime+at,g=envG(t,.004,vol,dur*.5,dur*.6,sfxBus),o=osc(type,f0,t,t+dur+.3,filt?lp(filt,1,g):g);o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);return g}
function noise(dur,vol,type,f0,f1,at=0,q=1,rev=0){const t=AC.currentTime+at,g=envG(t,.003,vol,dur*.4,dur*.6,sfxBus);if(rev)send(g,rev);const n=AC.createBufferSource();n.buffer=NOISE;n.loop=true;const b=AC.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);n.connect(b);b.connect(g);n.start(t);n.stop(t+dur+.4)}
const VOICE={hero:[150,'sawtooth'],raven:[700,'square'],king:[120,'sawtooth'],warden:[200,'square'],guard:[240,'square']};
let lastSfx={};
function sfx(n){if(!AC||AC.state!='running')return;const now=AC.currentTime;if(lastSfx[n]&&now-lastSfx[n]<.035)return;lastSfx[n]=now;
 if(n.startsWith('voice:')){const [f,ty]=VOICE[n.slice(6)]||[200,'square'];sweep(ty,f*(1+Math.random()*.25),f*.9,.04,.05,0,1600);return}
 switch(n){
 case 'jump':sweep('square',180,420,.09,.13,0,2400);noise(.07,.09,'highpass',2500,6000);break;
 case 'djump':sweep('triangle',300,900,.14,.16);noise(.12,.06,'bandpass',2000,5000,0,2,.3);break;
 case 'walljump':noise(.07,.1,'bandpass',800,2400);sweep('square',220,500,.08,.06,0,2000);break;
 case 'land':noise(.1,.22,'lowpass',900,160);sweep('sine',120,50,.08,.12);break;
 case 'step':noise(.04,.075,'bandpass',500+Math.random()*350,260,0,2);sweep('sine',95+Math.random()*20,60,.03,.035);break;
 case 'dash':noise(.2,.16,'bandpass',600,3600,0,1.4,.2);sweep('sawtooth',90,40,.18,.05,0,800);break;
 case 'slash':noise(.12,.22,'bandpass',4200+Math.random()*900,1200,0,1.2,.15);sweep('sawtooth',480,170,.07,.035,0,2800);break;
 case 'slash3':noise(.18,.27,'bandpass',3600,800,0,1,.2);sweep('sawtooth',260,90,.15,.08,0,1800);break;
 case 'hit':noise(.08,.3,'lowpass',2600,300);sweep('square',160,60,.08,.16,0,900);break;
 case 'hitBoss':noise(.09,.24,'lowpass',2000,200);sweep('square',120,45,.1,.15,0,800);break;
 case 'kill':noise(.4,.16,'bandpass',1600,180,0,1,.4);sweep('triangle',400,60,.35,.12);break;
 case 'hurt':sweep('sawtooth',300,70,.25,.2,0,1600);noise(.18,.2,'lowpass',3000,200);break;
 case 'death':sweep('sawtooth',220,30,1.2,.2,0,1200);noise(1,.1,'lowpass',1200,80,0,1,.6);break;
 case 'bolt':sweep('sawtooth',900,200,.3,.12,0,4000);noise(.3,.12,'bandpass',4000,800,0,1.5,.4);break;
 case 'parry':sweep('triangle',1600,1200,.15,.15);sweep('sine',2400,2400,.3,.06,0);break;
 case 'clang':sweep('square',1800,1700,.12,.1,0,6000);sweep('square',2650,2600,.2,.06,0,6000);noise(.05,.1,'highpass',4000,6000);break;
 case 'heal':sweep('sine',523,1046,.5,.14);sweep('sine',659,1318,.5,.1,.08);break;
 case 'healTick':sweep('sine',880,990,.08,.04);break;
 case 'veil':sweep('sine',1200,300,.6,.14);noise(.6,.08,'bandpass',3000,400,0,3,.6);break;
 case 'unveil':sweep('sine',300,900,.3,.08);break;
 case 'possess':sweep('triangle',200,1200,.4,.14);sweep('sine',150,90,.5,.12);noise(.4,.08,'bandpass',600,3000,0,4,.5);break;
 case 'release':sweep('triangle',900,200,.3,.12);break;
 case 'deny':sweep('square',160,140,.1,.06,0,1200);break;
 case 'alert':sweep('square',900,1400,.07,.08,0,3000);break;
 case 'swing':noise(.12,.12,'bandpass',3000,900);break;
 case 'bash':noise(.12,.14,'lowpass',1400,200);break;
 case 'arrow':noise(.15,.1,'bandpass',2500,6000,0,4);break;
 case 'bark':sweep('sawtooth',320,180,.12,.12,0,1400);break;
 case 'flare':sweep('sine',600,1400,.2,.08);break;
 case 'swoop':noise(.4,.1,'bandpass',600,2400,0,3);break;
 case 'slam':sweep('sine',90,35,.35,.4);noise(.3,.2,'lowpass',800,100);break;
 case 'slamBig':sweep('sine',70,25,.6,.55);noise(.5,.28,'lowpass',700,60,0,1,.3);break;
 case 'bruteWind':sweep('sawtooth',80,120,.5,.1,0,600);break;
 case 'crumble':noise(.8,.3,'lowpass',1600,80,0,1,.3);break;
 case 'lantern':sweep('sine',1318,1760,.25,.1);sweep('triangle',659,880,.25,.08);break;
 case 'shard':[0,4,7,12,16].forEach((x,i)=>sweep('sine',mtof(72+x),mtof(72+x),.6,.1,i*.07));noise(.8,.05,'highpass',5000,9000,0,1,.6);break;
 case 'shrine':[0,7,12].forEach((x,i)=>sweep('sine',mtof(64+x),mtof(64+x),1,.09,i*.12));break;
 case 'read':sweep('sine',700,700,.3,.05);break;
 case 'gate':noise(.6,.22,'lowpass',500,80);sweep('square',70,50,.5,.12,0,500);break;
 case 'open':noise(.8,.15,'lowpass',400,2000);break;
 case 'summon':sweep('sine',200,800,.5,.1);noise(.5,.08,'bandpass',800,2000,0,3,.5);break;
 case 'roar':sweep('sawtooth',110,55,1.1,.25,0,900);noise(1,.18,'lowpass',900,120,0,1,.4);break;
 case 'bossDown':sweep('sawtooth',200,25,2,.25,0,1000);noise(2,.18,'lowpass',1200,60,0,1,.7);break;
 case 'chain':noise(.3,.15,'bandpass',3000,1200,0,2);break;
 case 'leap':noise(.25,.12,'lowpass',700,200);break;
 case 'throw':noise(.25,.12,'bandpass',900,2600);break;
 case 'pillar':noise(.6,.22,'lowpass',1600,300,0,1,.3);sweep('sawtooth',80,160,.5,.08,0,900);break;
 case 'fall':sweep('triangle',1400,600,.4,.05);break;
 case 'glob':sweep('sine',300,120,.2,.1);break;
 case 'charge':sweep('sawtooth',60,140,.7,.18,0,700);break;
 case 'orb':sweep('sine',500,900,.25,.1);break;
 case 'rain':sweep('triangle',1800,900,.5,.07);break;
 case 'tele':noise(.3,.12,'bandpass',3000,500,0,4,.6);break;
 case 'dashBoss':noise(.3,.2,'bandpass',500,3000,0,1,.3);break;
 case 'card':sweep('sine',110,110,2.2,.16);sweep('sine',165,165,2,.08,.1);break;
 case 'menu':sweep('triangle',660,700,.05,.05);break;
 case 'select':sweep('triangle',880,1320,.12,.08);break}}
