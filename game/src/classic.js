// ===== HollowVeil Classic: the original game, before the remaster, playable from the main menu =====
// The original's whole script is wrapped by build.py into CLASSIC_BOOT(document, requestAnimationFrame, AudioContext, CLS):
// it draws into its own small canvas, runs its own loop (stepped from ours), keeps its own save ('hollowveil2'),
// shares our sound, and reads the controller and keys exactly as it always did. Hold OPTIONS (or Esc) to come back.
const CLS=CONSOLE?2:4;// the original drew at 4x its 320x192 world; the console uses 2x
let CL=null,CLraf=null,CLhold=0,CLin=0,CLclock=0;
function classicStart(){
 if(!CL){const cvs=document.createElement('canvas');cvs.width=320*CLS;cvs.height=192*CLS;
  const doc={getElementById:()=>cvs,createElement:t=>document.createElement(t)};
  const FakeAC=()=>AC||undefined;// the original shares our sound, once it exists
  try{CL=CLASSIC_BOOT(doc,cb=>{CLraf=cb},FakeAC,CLS);CL.cvs=cvs}catch(e){console.error(e);say('THE OLD TALE WOULD NOT WAKE',120);return}}
 if(AC&&songGain)songGain.gain.setTargetAtTime(0,AC.currentTime,.3);songName='';
 state='classic';CLhold=0;CLin=0;fadeA=1;fadeTo=0}
function classicExit(){state='title';sub='main';menuSel=0;fadeA=1;fadeTo=0;songName='';playSong('title')}
{const _st=step;step=function(k){if(state!='classic'){_st(k);return}CLin++;CLclock+=1000/60;if(fadeA>0)fadeA=Math.max(0,fadeA-.04);
 const p=[...(navigator.getGamepads?.()||[])].filter(x=>x),opt=p.some(q=>q.buttons[9]?.pressed)||keys.Escape;
 CLhold=opt?CLhold+1:0;if(CLhold>=90)classicExit()}}
{const _rn=render;render=function(){if(state!='classic'){_rn();return}
 const cb=CLraf;CLraf=null;if(cb){try{cb(CLclock)}catch(e){console.error(e,e.stack);if(!CLraf)CLraf=cb}}
 g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;R(0,0,VW,VH,'#000');
 // 5:3 picture centred in our 16:9 screen
 const h=VH,w=h*320/192;g.drawImage(CL.cvs,(VW-w)/2,0,w,h);
 const hint=CLhold>0?'KEEP HOLDING TO CHANGE VERSION':CLin<360?(padOn?'HOLD OPTIONS TO CHANGE VERSION':'HOLD ESC TO CHANGE VERSION'):'';
 if(hint){g.globalAlpha=CLhold>0?1:Math.min(1,(360-CLin)/60);R(VW-138,VH-11,136,9,'rgba(0,0,0,.6)');txt(hint,VW-70,VH-4.5,'#d8c8c0','center',3.4);
  if(CLhold>0)R(VW-138,VH-2.5,136*CLhold/90,1,'#ffd27a');g.globalAlpha=1}
 if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`)}}
addEventListener('keydown',e=>{if(state=='classic'&&CL)CL.kd(e)});addEventListener('keyup',e=>{if(state=='classic'&&CL)CL.ku(e)});
// on the main menu, right under PLAY
MENUDESC.classic='The original HollowVeil, just as it was before the remaster.';
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title'){const i=r.findIndex(q=>q[1]=='extras');r.splice(i>=0?i:1,0,['HOLLOWVEIL CLASSIC','classic'])}return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='classic'){sfx('select');fade(()=>{classicStart();fadeIn()});return}}_mn(k)}}
// the original's logo art (its old app icon), shown on a card while CLASSIC is highlighted
let CLlogo=null;
function classicLogo(){if(CLlogo)return CLlogo;const n=144,B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',L=new Uint8Array(256);for(let i=0;i<64;i++)L[B.charCodeAt(i)]=i;
 const s=CLASSIC_LOGO,px=new Uint8ClampedArray(n*n*4);let o=0;for(let i=0;i+3<s.length&&o<px.length;i+=4){const v=L[s.charCodeAt(i)]<<18|L[s.charCodeAt(i+1)]<<12|L[s.charCodeAt(i+2)]<<6|L[s.charCodeAt(i+3)];px[o++]=v>>16&255;if(o<px.length)px[o++]=v>>8&255;if(o<px.length)px[o++]=v&255}
 const [c,x]=cv(n,n);x.putImageData(new ImageData(px,n,n),0,0);return CLlogo=c}
{const _dh=drawTitleScreen;drawTitleScreen=function(){_dh();if(state!='title'||sub!='main')return;const it=menuItems()[menuSel];if(!it||it[1]!='classic')return;
 const X=226,Y=26,S=78;R(X-3,Y-3,S+6,S+18,'rgba(6,3,10,.82)');R(X-3,Y-3,S+6,.6,'rgba(201,164,106,.7)');g.imageSmoothingEnabled=true;g.drawImage(classicLogo(),X,Y,S,S);
 g.strokeStyle='rgba(232,220,196,.5)';g.lineWidth=.4;g.strokeRect(X,Y,S,S);serif('THE ORIGINAL',X+S/2,Y+S+10,6.5,'#e8dcc4','center',true)}}
