// ---------------- button mapping ----------------
const BKEY='hollowveil-keys';
const BIND_DEF={l:[['ArrowLeft','KeyA'],14],r:[['ArrowRight','KeyD'],15],u:[['ArrowUp','KeyW'],12],d:[['ArrowDown','KeyS'],13],
 jump:[['Space','KeyZ'],0],atk:[['KeyX','KeyJ'],2],dash:[['ShiftLeft','KeyC'],7],bolt:[['KeyF','KeyV'],5],heal:[['KeyR','KeyH'],4],veil:[['KeyE','KeyO'],3],poss:[['KeyQ','KeyP'],1],
 wheel:[['Tab',''],6],map:[['KeyM',''],8],pause:[['Escape',''],9],mod:[['Backquote',''],17]};
const BIND_NAMES={l:'MOVE LEFT',r:'MOVE RIGHT',u:'UP  ·  READ',d:'DOWN  ·  DROP',jump:'JUMP  ·  GLIDE',atk:'STRIKE',dash:'DASH',bolt:'ARCANE BOLT',heal:'MEND A WOUND',veil:'WEAR THE VEIL',poss:'POSSESS  ·  LEAVE',wheel:'FORM WHEEL',map:'MAP',pause:'PAUSE',mod:'MOD MENU'};
const BIND_ORDER=Object.keys(BIND_DEF);
let BIND={};
function resetBinds(){BIND={};for(const a of BIND_ORDER)BIND[a]={k:[...BIND_DEF[a][0]],p:BIND_DEF[a][1]}}
function saveBinds(){try{localStorage.setItem(BKEY,JSON.stringify(BIND))}catch(e){}}
resetBinds();try{const s=JSON.parse(localStorage.getItem(BKEY)||'null');if(s)for(const a of BIND_ORDER)if(s[a])BIND[a]={k:[s[a].k[0]||'',s[a].k[1]||''],p:s[a].p??-1}}catch(e){}
const PADNAMES=['✕ / A','○ / B','□ / X','△ / Y','L1','R1','L2','R2','SHARE','OPTIONS','L3','R3','D-UP','D-DOWN','D-LEFT','D-RIGHT','PS','TOUCHPAD'];
function keyName(c){if(!c)return '—';const M={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'SPACE',ShiftLeft:'L-SHIFT',ShiftRight:'R-SHIFT',ControlLeft:'L-CTRL',ControlRight:'R-CTRL',AltLeft:'L-ALT',AltRight:'R-ALT',
 Backquote:'`',Escape:'ESC',Enter:'ENTER',Tab:'TAB',Backspace:'BKSP',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',CapsLock:'CAPS'};
 return M[c]||c.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'NUM ').toUpperCase()}
const padName=i=>i<0?'—':PADNAMES[i]||'BUTTON '+i;
const kbOf=a=>BIND[a].k.filter(Boolean).map(keyName).join(' / ')||'—';

// raw gamepad state, for capturing a new button
let PADRAW=[],PADPREV=[];
function readPad(){const pads=navigator.getGamepads?navigator.getGamepads():[];let p=null;for(const q of pads)if(q){p=q;break}PADPREV=PADRAW;PADRAW=p?p.buttons.map(b=>b.pressed):[];return p}
readInput=function(){const p=readPad();padOn=!!p||CONSOLE;const b=i=>i>=0&&!!PADRAW[i],ax=i=>p&&p.axes[i]||0,K=c=>!!keys[c],A=a=>BIND[a].k.some(c=>c&&keys[c])||b(BIND[a].p);
 const n={l:A('l')||ax(0)<-.4,r:A('r')||ax(0)>.4,u:A('u')||ax(1)<-.5,d:A('d')||ax(1)>.5,jump:A('jump'),atk:A('atk'),dash:A('dash'),bolt:A('bolt'),heal:A('heal'),veil:A('veil'),poss:A('poss'),
  pause:A('pause'),map:A('map'),wheel:A('wheel'),mod:A('mod'),tabL:K('KeyQ')||b(4),tabR:K('KeyE')||b(5),f1:K('Digit1'),f2:K('Digit2'),f3:K('Digit3'),f4:K('Digit4'),
  ok:K('Enter')||K('Space')||K('KeyZ')||K('KeyX')||b(0),back:K('Escape')||K('Backspace')||b(1)};
 if(capT>0){capT--;for(const k in n)n[k]=false}
 for(const k in n)n[k+'P']=n[k]&&!prev[k];prev=n;return n};

// ---- the settings screen (pause tab and title menu share it) ----
// rows: audio settings, then every action; columns on action rows: key 1, key 2, controller
let sRow=0,sCol=0,sTop=0,CAP=null,capT=0;
const SROWS=()=>[{t:'mus'},{t:'sfx'},{t:'amb'},{t:'shk'},{t:'rum'},{t:'fps'},{t:'gfx'},{t:'split'},...BIND_ORDER.map(a=>({t:'bind',a})),{t:'reset'}];
addEventListener('keydown',e=>{if(!CAP||CAP.col==2)return;e.preventDefault();
 if(e.code=='Escape'){CAP=null;capT=12;return}
 if(e.code=='Backspace'||e.code=='Delete'){BIND[CAP.a].k[CAP.col]='';CAP=null;capT=12;saveBinds();return}
 for(const a of BIND_ORDER)for(let i=0;i<2;i++)if(BIND[a].k[i]==e.code)BIND[a].k[i]='';
 BIND[CAP.a].k[CAP.col]=e.code;saveBinds();sfx('select');CAP=null;capT=12},true);
function settingsInput(k){const rows=SROWS();if(CONSOLE)sCol=2;
 if(CAP){CAP.t++;if(CAP.col==2){for(let i=0;i<PADRAW.length;i++)if(PADRAW[i]&&!PADPREV[i]&&CAP.t>6){for(const a of BIND_ORDER)if(BIND[a].p==i)BIND[a].p=-1;BIND[CAP.a].p=i;saveBinds();sfx('select');CAP=null;capT=12;return}}
  if(CAP&&CAP.t>360){CAP=null;capT=6}return true}
 if(k.uP){sRow=(sRow+rows.length-1)%rows.length;sfx('menu')}if(k.dP){sRow=(sRow+1)%rows.length;sfx('menu')}
 const R=rows[sRow];
 if(R.t=='bind'){if(!CONSOLE&&k.lP){sCol=(sCol+2)%3;sfx('menu')}if(!CONSOLE&&k.rP){sCol=(sCol+1)%3;sfx('menu')}
  if(k.okP){CAP={a:R.a,col:sCol,t:0};sfx('select')}
  if(k.atkP&&!k.okP){if(sCol<2)BIND[R.a].k[sCol]='';else BIND[R.a].p=-1;saveBinds();sfx('menu')}}
 else if(R.t=='reset'){if(k.okP){resetBinds();saveBinds();sfx('select')}}
 else if(k.lP||k.rP||k.okP){const d=k.lP?-1:1;if(R.t=='mus')OPT.music=clamp(OPT.music+d,0,10);if(R.t=='sfx')OPT.sfx=clamp(OPT.sfx+d,0,10);if(R.t=='shk')OPT.shake=OPT.shake?0:1;if(R.t=='rum'){OPT.rumble=OPT.rumble===0?1:0;if(OPT.rumble)rumble(-1,.5,.7,180)}if(R.t=='amb')OPT.amb=clamp((OPT.amb??6)+d,0,10);if(R.t=='fps')OPT.fps=OPT.fps?0:1;if(R.t=='gfx')OPT.gfx=OPT.gfx?0:1;if(R.t=='split')OPT.split=OPT.split?0:1;saveOpt();sfx('menu')}
 return false}
function drawSettings(y0=30){const rows=SROWS(),vis=11,rh=11.2;sTop=clamp(sRow-5,0,rows.length-vis);
 const X=18,W=VW-36;R(X-6,y0-6,W+12,vis*rh+22,'rgba(6,3,10,.82)');R(X-6,y0-6,W+12,.6,'rgba(201,164,106,.55)');
 if(!CONSOLE){txt('KEY 1',196,y0+2,'#8a80a0','center',3.6);txt('KEY 2',236,y0+2,'#8a80a0','center',3.6)}txt('CONTROLLER',282,y0+2,'#8a80a0','center',3.6);
 for(let j=0;j<vis;j++){const i=sTop+j,Rw=rows[i];if(!Rw)break;const y=y0+12+j*rh,on=i==sRow;
  if(on){const sg=g.createLinearGradient(X,0,X+W,0);sg.addColorStop(0,'rgba(192,40,74,.55)');sg.addColorStop(1,'rgba(122,26,160,.08)');g.fillStyle=sg;g.fillRect(X-4,y-7.5,W+8,10.5);R(X-4,y-7.5,1.4,10.5,'#ffd27a')}
  const lab={mus:'MUSIC',sfx:'SOUND EFFECTS',amb:'AMBIENT SOUND',shk:'SCREEN SHAKE',rum:'CONTROLLER RUMBLE',fps:'FPS COUNTER',gfx:'GRAPHICS',split:'MULTIPLAYER SCREEN',reset:'RESET ALL BUTTONS TO DEFAULT'}[Rw.t]||BIND_NAMES[Rw.a];
  serif(lab,X+4,y,on?7.2:6.6,on?'#ffffff':'#c8bcc8','left');
  if(Rw.t=='mus'||Rw.t=='sfx'||Rw.t=='amb'){const v=Rw.t=='mus'?OPT.music:Rw.t=='amb'?(OPT.amb??6):OPT.sfx;for(let q=0;q<10;q++)R(180+q*11,y-5,9,4.5,q<v?(on?'#ffd27a':'#c9a046'):'rgba(255,255,255,.1)')}
  else if(Rw.t=='shk'||Rw.t=='fps'||Rw.t=='rum')txt((Rw.t=='shk'?OPT.shake:Rw.t=='rum'?OPT.rumble!==0:OPT.fps)?'ON':'OFF',290,y,on?'#ffd27a':'#c9a046','right',4.5);
  else if(Rw.t=='gfx')txt(OPT.gfx?'HIGH':'STANDARD',290,y,on?'#ffd27a':'#c9a046','right',4.5);
  else if(Rw.t=='split')txt(OPT.split?'SPLIT SCREEN':'ONE SHARED SCREEN',290,y,on?'#ffd27a':'#c9a046','right',4.2);
  else if(Rw.t=='bind'){const B=BIND[Rw.a];[[196,keyName(B.k[0]),0],[236,keyName(B.k[1]),1],[282,padName(B.p),2]].filter(q=>!CONSOLE||q[2]==2).forEach(([cx,s,c])=>{const sel=on&&c==sCol,cap=CAP&&CAP.a==Rw.a&&CAP.col==c;
    if(sel||cap){R(cx-19,y-6.5,38,8.5,cap?'rgba(255,210,122,.25)':'rgba(255,255,255,.1)');g.strokeStyle=cap?'#ffd27a':'#fff7ea';g.lineWidth=.5;g.strokeRect(cx-19,y-6.5,38,8.5)}
    txt(cap?(c==2?'PRESS…':'PRESS…'):s,cx,y,cap?'#ffd27a':sel?'#ffffff':'#b8acc8','center',3.8)})}}
 if(sTop>0)txt('▲',VW/2,y0+5,'#6a6078','center',3.5);if(sTop+vis<rows.length)txt('▼',VW/2,y0+12+vis*rh-2,'#6a6078','center',3.5);
 const R0=rows[sRow];let help;
 if(CAP)help=CAP.col==2?'PRESS ANY BUTTON ON YOUR CONTROLLER':'PRESS ANY KEY   ·   ESC CANCELS   ·   BACKSPACE CLEARS';
 else if(R0.t=='bind')help=padOn?'←→ COLUMN   ✕ REMAP   □ CLEAR':'←→ COLUMN   ENTER REMAP   X CLEAR';
 else if(R0.t=='reset')help=padOn?'✕ RESET':'ENTER RESET';else help='←→ ADJUST';
 txt(help,VW/2,y0+12+vis*rh+5,CAP?'#ffd27a':'#a89cb8','center',3.8)}

// the controls card now reads the live bindings
drawControls=function(){R(0,0,VW,VH,'rgba(4,2,8,.9)');serif('CONTROLS',VW/2,18,10,'#fff7ea');flourish(VW/2,23,60);
 txt('KEYBOARD',206,32,'#8a80a0','center',4);txt('CONTROLLER',280,32,'#8a80a0','center',4);
 const rows=[['MOVE',kbOf('l')+'  '+kbOf('r'),'L-STICK'],...['jump','atk','dash','bolt','heal','veil','poss','wheel','map','pause','mod'].map(a=>[BIND_NAMES[a],kbOf(a),padName(BIND[a].p)]),['CROUCH · CRAWL','HOLD '+kbOf('d'),'HOLD DOWN'],['QUICK FORMS','1 - 4','—']];
 rows.forEach(([a,b,c],i)=>{const y=38+i*9.6;serif(a,26,y,6.4,'#d8c8b8','left');txt(b,206,y,'#f4eeff','center',4);txt(c,280,y,'#b8a8d8','center',4)});
 serif('REMAP ANY BUTTON IN SETTINGS  ·  ESC / SPACE TO RETURN',VW/2,175,5.6,'#a9939a')};
