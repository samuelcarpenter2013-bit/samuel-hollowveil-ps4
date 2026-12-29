// ===== MY LEVELS: a menu of its own for levels downloaded from GitHub =====
// Downloaded levels live in their own list (not in the level builder's slots) and are played from here, apart from
// the main game. Two tabs: DOWNLOADED (✕ play, □ delete) and GET MORE (the levels/ folder on GitHub; ✕ downloads).
const MYLV_KEY='hollowveil-mylevels',MYLV={open:false,tab:0,sel:0,t:0,msg:'',del:-1,remote:[],rst:'idle'};
function mylvList(){try{const s=JSON.parse(localStorage.getItem(MYLV_KEY));if(Array.isArray(s))return s}catch(e){}return []}
function mylvSave(L){try{localStorage.setItem(MYLV_KEY,JSON.stringify(L));return true}catch(e){return false}}
function mylvAdd(it,L0){const L=mylvList(),lv={file:it.file,name:it.name||L0.name||'A LEVEL',by:it.by||L0.by||'',about:it.about||L0.about||'',theme:L0.theme||it.theme||'crypt',w:L0.w,h:L0.h,rows:L0.rows,best:0};
 const i=L.findIndex(q=>q.file==lv.file);if(i>=0){lv.best=L[i].best||0;L[i]=lv}else L.push(lv);return mylvSave(L)}
// the downloaded level, as a playable chapter
let DLCUR=null,DLT0=0;
CHAPTERS.push({num:'★',title:'MY LEVEL',sub:'Downloaded from GitHub',theme:'crypt',music:'crypt',w:80,h:24,mode:'dl',hints:[],lore:[],intro:[],after:[],arenas:[],
 build(m){const L=DLCUR||edNew();for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const c=L.rows[y][x];if(c!='.')m.set(x,y,c)}}});
const DL_CH=CHAPTERS.length-1;
function mylvPlay(i){const L=mylvList()[i];if(!L||!edValid(L))return;if(!L.rows.some(r=>r.includes('S'))){MYLV.msg='THAT LEVEL HAS NO START';sfx('deny');return}
 DLCUR=L;MYLV.cur=i;const c=CHAPTERS[DL_CH];c.w=L.w;c.h=L.h;c.theme=THEMES[L.theme]?L.theme:'crypt';c.music=SONGS[c.theme]?c.theme:'crypt';c.title=L.name;
 MYLV.open=false;fade(()=>{CS=newProgress();CS.shard=true;loadChapter(DL_CH);CS.shard=true;state='play';fadeIn();playSong(c.music);DLT0=tick;banner=[L.name,'MY LEVELS'+(L.by?'  ·  BY '+L.by:''),padOn?'Options, then Quit, to leave':'Esc, then Quit, to leave'];bannerT=170})}
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.mode=='dl'){if(state!='play')return;const secs=Math.round((tick-DLT0)/60),L=mylvList(),it=L[MYLV.cur];
  if(it&&(!it.best||secs<it.best)){it.best=secs;mylvSave(L)}sfx('fanfare');state='trans';
  fade(()=>{state='title';sub='main';MYLV.open=true;MYLV.tab=0;MYLV.msg='CLEARED IN '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+(it&&it.best==secs?'  ·  NEW BEST':'');fadeIn();playSong('title')});return}_nc()}}
// the menu item
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title'&&!r.some(q=>q[1]=='mylv')){const i=r.findIndex(q=>q[1]=='home');r.splice(i>=0?i+1:1,0,['MY LEVELS','mylv'])}return r}}
MENUDESC.mylv='Levels you downloaded from GitHub, kept apart from the main game.';
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='mylv'){sfx('select');MYLV.open=true;MYLV.t=0;MYLV.tab=0;MYLV.sel=0;MYLV.msg='';return}}_mn(k)}}
function mylvRemote(){MYLV.rst='loading';MYLV.msg='LOOKING FOR LEVELS ON GITHUB…';
 netGet(RAW('levels/index.json'),'',t=>{let j;try{j=JSON.parse(t)}catch(e){}const L=j&&(j.levels||j);if(!Array.isArray(L)||!L.length){MYLV.rst='error';MYLV.msg='NO LEVELS ON GITHUB YET';return}MYLV.remote=L;MYLV.rst='list';MYLV.msg=L.length+' LEVELS ON GITHUB'},
  errs=>{MYLV.rst='error';MYLV.msg='COULD NOT REACH GITHUB  ·  '+errSummary(errs)})}
function mylvGet(it){MYLV.rst='getting';MYLV.msg='DOWNLOADING '+it.name+'…';
 netGet(RAW('levels/'+it.file),'',t=>{let L;try{L=JSON.parse(t)}catch(e){}if(!edValid(L)){MYLV.rst='list';MYLV.msg='THAT LEVEL FILE IS BROKEN';sfx('deny');return}
   MYLV.rst='list';if(mylvAdd(it,L)){MYLV.msg=it.name+' IS IN YOUR LEVELS';sfx('fanfare')}else{MYLV.msg='COULD NOT SAVE IT';sfx('deny')}},
  errs=>{MYLV.rst='list';MYLV.msg='DOWNLOAD FAILED  ·  '+errSummary(errs);sfx('deny')})}
{const _st=step;step=function(k){if(state=='title'&&MYLV.open&&!fadeCb){if(typeof netTick=='function')netTick();MYLV.t++;const busy=!!NETJ;
  if(k.backP||k.pauseP){MYLV.open=false;sfx('menu');return}
  if((k.tabLP||k.tabRP)&&!busy){MYLV.tab=MYLV.tab?0:1;MYLV.sel=0;MYLV.del=-1;sfx('card');if(MYLV.tab==1&&MYLV.rst!='list')mylvRemote();return}
  const n=MYLV.tab==0?mylvList().length:MYLV.remote.length;
  if(k.uP&&n){MYLV.sel=(MYLV.sel+n-1)%n;MYLV.del=-1;sfx('menu')}if(k.dP&&n){MYLV.sel=(MYLV.sel+1)%n;MYLV.del=-1;sfx('menu')}
  if(MYLV.tab==0){if((k.okP||k.jumpP)&&n&&MYLV.t>6){sfx('select');const i=MYLV.sel;csOpen(true,()=>mylvPlay(i));return}
   if(k.atkP&&n){if(MYLV.del==MYLV.sel){const L=mylvList(),nm=L[MYLV.sel].name;L.splice(MYLV.sel,1);mylvSave(L);MYLV.sel=Math.max(0,MYLV.sel-1);MYLV.del=-1;MYLV.msg=nm+' DELETED';sfx('menu')}else{MYLV.del=MYLV.sel;MYLV.msg='PRESS □ AGAIN TO DELETE IT';sfx('deny')}}}
  else{if((k.okP||k.jumpP)&&!busy){if(MYLV.rst=='list'&&n)mylvGet(MYLV.remote[MYLV.sel]);else if(MYLV.rst!='loading')mylvRemote()}}
  return}
 _st(k)}}
{const _dt=drawTitleScreen;drawTitleScreen=function(){_dt();if(state!='title'||!MYLV.open)return;const a=ease(Math.min(1,MYLV.t/10)),W=280,H=150,X=VW/2-W/2,Y=VH/2-H/2+4;
 g.globalAlpha=a*.85;R(0,0,VW,VH,'#05030a');g.globalAlpha=a;R(X,Y,W,H,'#120c18');R(X,Y,W,1.2,'#ffd27a');R(X,Y+H-1,W,1,'#ffd27a');
 serif('MY LEVELS',VW/2,Y+12,9,'#fff7ea');
 ['DOWNLOADED','GET MORE FROM GITHUB'].forEach((t,i)=>{const on=MYLV.tab==i,tx=X+8+i*((W-16)/2);R(tx,Y+17,(W-16)/2-4,10,on?'#3a2a48':'#1c1422');if(on)R(tx,Y+26,(W-16)/2-4,1,'#ffd27a');txt(t,tx+((W-16)/2-4)/2,Y+24,on?'#fff7ea':'#8a7a98','center',3.6)});
 const mine=mylvList(),list=MYLV.tab==0?mine:MYLV.remote,rows=7,first=Math.max(0,Math.min(MYLV.sel-3,list.length-rows));
 if(!list.length){txt(MYLV.tab==0?'NO LEVELS YET  ·  GET SOME FROM THE GET MORE TAB':MYLV.rst=='loading'?'LOOKING ON GITHUB…':'NOTHING HERE YET',VW/2,Y+60,'#8a7a98','center',3.6)}
 for(let r=0;r<Math.min(rows,list.length);r++){const i=first+r,it=list[i],on=i==MYLV.sel,y=Y+38+r*10;if(on){R(X+6,y-6.5,W-12,9.5,MYLV.del==i?'rgba(255,90,110,.2)':'rgba(255,210,122,.13)');R(X+6,y-6.5,1,9.5,'#ffd27a')}
  txt(it.name,X+12,y,on?'#fff7ea':'#c8bcd8','left',3.8);txt((it.theme||'').toUpperCase(),X+W/2+30,y,'#6a5a78','left',2.8);
  if(MYLV.tab==0)txt(it.best?'BEST '+Math.floor(it.best/60)+':'+String(it.best%60).padStart(2,'0'):'NOT CLEARED',X+W-10,y,it.best?'#ffd27a':'#6a5a78','right',3);
  else txt(mine.some(q=>q.file==it.file)?'✓ DOWNLOADED':'',X+W-10,y,'#8ad8a0','right',3)}
 const it=list[MYLV.sel];if(it){R(X+8,Y+110,W-16,.5,'rgba(232,220,196,.2)');txt((it.by?'BY '+it.by+'   ·   ':'')+(it.about||''),VW/2,Y+117,'#d8ccbc','center',3.2)}
 if(MYLV.msg)txt(MYLV.msg,VW/2,Y+126,'#ffd27a','center',3.4);
 const hint=MYLV.tab==0?'✕ PLAY   □ DELETE   L1 R1 TABS   ○ BACK':'✕ DOWNLOAD   L1 R1 TABS   ○ BACK';
 txt(padOn?hint:hint.replace('✕','ENTER').replace('□','X').replace('L1 R1','Q E').replace('○','ESC'),VW/2,Y+H-6,'#9a90a8','center',3.4);g.globalAlpha=1}}
// downloads from the version selector's LEVELS tab go here too, not into the builder's slots
lvlDownload=function(){const it=LVL.list[LVL.sel];if(!it)return;LVL.st='getting';LVL.msg='DOWNLOADING '+it.name+'…';
 netGet(RAW('levels/'+it.file),'',t=>{let L;try{L=JSON.parse(t)}catch(e){}if(!edValid(L)){LVL.st='list';LVL.msg='THAT LEVEL FILE IS BROKEN';sfx('deny');return}
   LVL.st='list';if(mylvAdd(it,L)){LVL.msg=it.name+' DOWNLOADED  ·  PLAY IT FROM MY LEVELS ON THE MAIN MENU';sfx('fanfare')}else{LVL.msg='COULD NOT SAVE IT';sfx('deny')}},
  errs=>{LVL.st='list';LVL.msg='DOWNLOAD FAILED  ·  '+errSummary(errs);sfx('deny')})};
