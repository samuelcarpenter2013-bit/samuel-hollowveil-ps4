// ===== UPDATES and LEVELS: a panel on the version selector (△ opens it, L1/R1 switches tabs) =====
// UPDATES: checks GitHub for a newer HollowVeil Collection only when you ask. It tries three routes in turn
// (the GitHub API, the raw file release/latest.json in the repository, and the jsDelivr mirror of that file),
// so one blocked server is not the end of it. On PS4 the newest package is downloaded to /data/pkg and handed to
// the system installer; on a Mac the release page opens. Every attempt is written to /data/hollowveil-updater.log.
// LEVELS: downloads levels from the repository's levels/ folder (levels/index.json lists them) into one of the
// level builder's three save slots. Then open the LEVEL EDITOR, load that slot, and play.
const UPD_OWNER='samuelcarpenter2013-bit',UPD_REPO_N='samuel-hollowveil-ps4',UPD_REPO=UPD_OWNER+'/'+UPD_REPO_N;
const UPD_API='https://api.github.com/repos/'+UPD_REPO+'/releases/latest',UPD_PAGE='https://github.com/'+UPD_REPO+'/releases/latest';
const RAW=p=>['https://raw.githubusercontent.com/'+UPD_REPO+'/main/'+p,'https://cdn.jsdelivr.net/gh/'+UPD_REPO+'@main/'+p];
const UPD_CID='IV0000-HLWV00006_00-HOLLOWVEILCOLL00',UPD_PATH='/data/pkg/HollowVeil-Collection-update.pkg';
const UPD={st:'idle',msg:'',ver:null,url:null,size:0,page:null,t:0,open:false,got:0,total:0,tab:0,log:[]};
const LVL={st:'idle',msg:'',list:[],sel:0,slot:0,scroll:0};
const verNum=v=>{const m=String(v||'').replace(/^v/i,'').split('.');return [parseInt(m[0])||0,parseInt(m[1])||0]};
const newer=(a,b)=>{const x=verNum(a),y=verNum(b);return x[0]!=y[0]?x[0]>y[0]:x[1]>y[1]};
const hasNative=()=>typeof N!='undefined'&&N&&typeof N.netStart=='function';
const STAGE=['STARTING','STARTING THE NETWORK','PREPARING','CONNECTING','MAKING THE REQUEST','SENDING (SECURE CONNECTION)','WAITING FOR AN ANSWER','DOWNLOADING','SAVING'];
const hex=e=>(e>>>0).toString(16).toUpperCase();
function errText(p){const e=p.err;if(e==-404)return 'NOT FOUND (404)';if(e==-403)return 'GITHUB SAID NO (403)';if(e==-5)return 'THE FILE CAME IN INCOMPLETE';if(e==-1||e==-2)return 'COULD NOT WRITE TO THE DRIVE';if(e==-310)return 'TOO MANY REDIRECTS';if(e==-100)return 'ONLY WORKS ON PS4 AND MAC';
 return 'FAILED WHILE '+(STAGE[p.stage]||'WORKING')+'  ·  CODE '+(e<0&&e>-1000?(-e):hex(e))}
// one network job at a time: a list of addresses tried in turn, to memory (text) or to a file
let NETJ=null;
function netGet(urls,path,ok,fail,label){NETJ={urls:urls.slice(),path:path||'',ok,fail,label,errs:[]};netNext()}
function netNext(){const J=NETJ;if(!J)return;const u=J.urls.shift();if(!u){NETJ=null;J.fail(J.errs);return}J.cur=u;
 if(hasNative()){const r=N.netStart(u,J.path);if(r<0){J.errs.push({u,err:r,stage:0});netNext()}return}
 J.web=1;try{fetch(u,{headers:/api\.github/.test(u)?{Accept:'application/vnd.github+json'}:{}}).then(r=>r.ok?r.text():Promise.reject(-r.status)).then(t=>{if(NETJ!==J)return;NETJ=null;J.ok(t,{})}).catch(e=>{if(NETJ!==J)return;J.errs.push({u,err:typeof e=='number'?e:-1,stage:6});netNext()})}catch(e){J.errs.push({u,err:-1,stage:0});netNext()}}
function netTick(){const J=NETJ;if(!J||J.web||!hasNative())return;const p=N.netPoll();J.p=p;
 if(p.state==3){J.errs.push({u:J.cur,err:p.err,stage:p.stage});netNext()}else if(p.state==2){NETJ=null;J.ok(p.text,p)}}
const urlHost=u=>(u.match(/\/\/([^/]+)/)||[])[1]||u;
function errSummary(errs){return errs.map(e=>urlHost(e.u).replace(/^(api|raw|cdn)\./,'$1 ').toUpperCase()+': '+errText(e)).join('  /  ')}
// ---- UPDATES ----
function updFound(tag,url,size,page){UPD.page=page||UPD_PAGE;const fileVer=url&&(String(url).match(/v(\d+\.\d+)-PS4/)||[])[1];
 if(!newer(tag,COLLECTION_BUILD)||(fileVer&&!newer(fileVer,COLLECTION_BUILD))){UPD.st='latest';UPD.msg=verNum(tag)+''==verNum(COLLECTION_BUILD)+''?'YOU ALREADY HAVE '+COLLECTION_BUILD+', THE NEWEST VERSION':'YOU HAVE '+COLLECTION_BUILD+'  ·  NOTHING NEWER ON GITHUB';return}
 UPD.ver=String(tag).replace(/^v/i,'');UPD.url=url;UPD.size=size||0;UPD.st='found';sfx('fanfare');UPD.msg='VERSION '+UPD.ver+' IS OUT'+(size?'  ·  '+(size/1048576).toFixed(1)+' MB':'')}
function updCheck(){UPD.st='checking';UPD.msg='CHECKING GITHUB…';UPD.t=0;
 // route 1: the GitHub API
 netGet([UPD_API],'',t=>{let j;try{j=JSON.parse(t)}catch(e){}const a=j&&(j.assets||[]).find(x=>/PS4\.pkg$/i.test(x.name||''));
   if(j&&j.tag_name)updFound(j.tag_name,a&&a.browser_download_url,a&&a.size,j.html_url);else{UPD.st='error';UPD.msg='NO RELEASES ON GITHUB YET  ·  RUN THE RELEASE WORKFLOW'}},
  errs1=>{// routes 2 and 3: release/latest.json in the repository, straight and through the mirror
   UPD.msg='THE GITHUB API DID NOT ANSWER  ·  TRYING ANOTHER WAY…';
   netGet(RAW('release/latest.json'),'',t=>{let j;try{j=JSON.parse(t)}catch(e){}if(j&&j.version)updFound(j.version,j.pkg,j.size,j.page);else{UPD.st='error';UPD.msg='GITHUB SENT SOMETHING ODD BACK'}},
    errs2=>{UPD.st='error';UPD.msg='COULD NOT REACH GITHUB  ·  '+errSummary(errs1.concat(errs2))})})}
function updDownload(){if(UPD.ver&&!newer(UPD.ver,COLLECTION_BUILD)){UPD.st='latest';UPD.msg='YOU ALREADY HAVE '+COLLECTION_BUILD;return}
 if(!UPD.url){UPD.st='error';UPD.msg='THAT RELEASE HAS NO PS4 PACKAGE';return}
 if(!hasNative()){try{window.open(UPD.page||UPD_PAGE,'_blank')}catch(e){}UPD.st='done';UPD.msg='THE DOWNLOAD PAGE IS OPEN IN YOUR BROWSER';return}
 UPD.st='downloading';UPD.msg='DOWNLOADING VERSION '+UPD.ver+'…';
 netGet([UPD.url],UPD_PATH,(t,p)=>{const r=N.pkgInstall(UPD_PATH,UPD_CID,'HollowVeil Collection '+UPD.ver,p.got||UPD.size);
   if(r==0){UPD.st='done';UPD.msg='INSTALLING '+UPD.ver+' IN THE BACKGROUND  ·  WATCH YOUR NOTIFICATIONS, THEN REOPEN THE GAME';sfx('fanfare')}
   else{UPD.st='manual';UPD.msg='DOWNLOADED, BUT THE PS4 WOULD NOT INSTALL IT (CODE '+hex(r)+')  ·  IT IS SAVED IN /data/pkg: INSTALL IT WITH GOLDHEN\'S PACKAGE INSTALLER'}},
  errs=>{UPD.st='error';UPD.msg='THE DOWNLOAD STOPPED  ·  '+errText(errs[errs.length-1])+(errs[errs.length-1].err==-404?'  ·  IS VERSION '+UPD.ver+' PUBLISHED AS A RELEASE?':'')})}
// ---- LEVELS ----
function lvlList(){LVL.st='loading';LVL.msg='LOOKING FOR LEVELS ON GITHUB…';
 netGet(RAW('levels/index.json'),'',t=>{let j;try{j=JSON.parse(t)}catch(e){}const L=j&&(j.levels||j);if(!Array.isArray(L)||!L.length){LVL.st='error';LVL.msg='NO LEVELS ON GITHUB YET';return}
   LVL.list=L;LVL.sel=0;LVL.st='list';LVL.msg=L.length+' LEVEL'+(L.length>1?'S':'')+' ON GITHUB';const s=edSlots(),e=s.findIndex(q=>!q);LVL.slot=e<0?0:e},
  errs=>{LVL.st='error';LVL.msg='COULD NOT REACH GITHUB  ·  '+errSummary(errs)})}
function lvlDownload(){const it=LVL.list[LVL.sel];if(!it)return;LVL.st='getting';LVL.msg='DOWNLOADING '+it.name+'…';
 netGet(RAW('levels/'+it.file),'',t=>{let L;try{L=JSON.parse(t)}catch(e){}
   if(!edValid(L)){LVL.st='list';LVL.msg='THAT LEVEL FILE IS BROKEN';sfx('deny');return}
   const s=edSlots(),lv={w:L.w,h:L.h,theme:L.theme||'crypt',rows:L.rows,name:it.name};s[LVL.slot]=lv;
   try{localStorage.setItem(ED_SLOTS,JSON.stringify(s));LVL.st='list';LVL.msg=it.name+' IS IN SLOT '+(LVL.slot+1)+'  ·  OPEN THE LEVEL EDITOR AND LOAD SLOT '+(LVL.slot+1);sfx('fanfare')}
   catch(e){LVL.st='list';LVL.msg='COULD NOT SAVE THE LEVEL';sfx('deny')}},
  errs=>{LVL.st='list';LVL.msg='DOWNLOAD FAILED  ·  '+errSummary(errs);sfx('deny')})}
let UPK=0;
{const _st=step;step=function(k){netTick();
 if(state=='versions'&&!fadeCb&&!(typeof PN!='undefined'&&PN.open)){UPD.t++;
  if(UPD.open){const busy=!!NETJ;
   if(k.backP||k.veilP){UPD.open=false;sfx('menu');return}
   if((k.tabLP||k.tabRP)&&!busy){UPD.tab=UPD.tab?0:1;sfx('card');if(UPD.tab==1&&LVL.st=='idle')lvlList();return}
   if(UPD.tab==0){if((k.okP||k.jumpP)&&!busy){if(UPD.st=='found'){updDownload();sfx('select')}else{updCheck();sfx('menu')}}}
   else{const n=LVL.list.length;
    if(k.uP&&n){LVL.sel=(LVL.sel+n-1)%n;sfx('menu')}if(k.dP&&n){LVL.sel=(LVL.sel+1)%n;sfx('menu')}
    if(k.lP){LVL.slot=(LVL.slot+2)%3;sfx('menu')}if(k.rP){LVL.slot=(LVL.slot+1)%3;sfx('menu')}
    if((k.okP||k.jumpP)&&!busy){if(LVL.st=='list'&&n)lvlDownload();else if(LVL.st=='error'||LVL.st=='idle')lvlList()}}
   VS.t++;return}
  if(k.veilP){UPD.open=true;sfx('card');return}}
 _st(k)}}
{const _rn=render;render=function(){_rn();if(state!='versions')return;g.setTransform(SC,0,0,SC,0,0);
 UPK=lerp(UPK,UPD.open?1:0,.2);const found=UPD.st=='found'||UPD.st=='downloading';
 if(UPK<.98){g.globalAlpha=1-UPK;txt((padOn?'△':'E')+'  UPDATES & LEVELS',VW/2,VH-10,found?'#ffd27a':'#7a6a88','center',3.4);g.globalAlpha=1}
 if(UPK<.02)return;const W=150,X=VW-W*ease(UPK),Y=26,H=VH-40;
 g.globalAlpha=UPK*.5;R(0,0,VW,VH,'#04020a');g.globalAlpha=1;R(X,Y,W,H,'rgba(14,9,20,.96)');R(X,Y,1,H,'#ffd27a');
 // the two tabs
 ['UPDATES','LEVELS'].forEach((t,i)=>{const on=UPD.tab==i,tx=X+6+i*(W/2-4);R(tx,Y+4,W/2-8,11,on?'#3a2a48':'#1c1422');if(on)R(tx,Y+14,W/2-8,1,'#ffd27a');txt(t,tx+(W/2-8)/2,Y+11.5,on?'#fff7ea':'#8a7a98','center',3.8)});
 txt(padOn?'L1 R1  TABS   ·   △ / ○  CLOSE':'Q E  TABS   ·   ESC  CLOSE',X+W/2,Y+21,'#6a5a78','center',2.8);
 const wrapAt=36,lines=(s,y,col)=>{wrapLine(s,wrapAt).slice(0,7).forEach((l,i)=>txt(l,X+W/2,y+i*5.6,col,'center',3.2))};
 if(UPD.tab==0){txt('INSTALLED  ·  '+COLLECTION_BUILD,X+W/2,Y+30,'#8a7a98','center',3.2);
  const busy=UPD.st=='checking'||UPD.st=='downloading',btn=UPD.st=='found'?(hasNative()?'DOWNLOAD AND INSTALL':'OPEN DOWNLOAD PAGE'):UPD.st=='checking'?'CHECKING…':UPD.st=='downloading'?'DOWNLOADING…':'CHECK FOR UPDATES';
  R(X+8,Y+35,W-16,13,busy?'#2a1e30':UPD.st=='found'?'#5a4420':'#2e2240');R(X+8,Y+35,W-16,1,busy?'#5a4a68':'#ffd27a');txt((busy?'':padOn?'✕  ':'ENTER  ')+btn,X+W/2,Y+43.5,busy?'#a898b8':'#fff7ea','center',3.6);
  const col=UPD.st=='error'?'#ff9aa8':UPD.st=='found'||UPD.st=='done'?'#ffd27a':'#e8dcc4';
  if(UPD.st=='idle')lines('Checks the HollowVeil releases on GitHub. Nothing is downloaded until you say so.',Y+58,'#8a7a98');else lines(UPD.msg,Y+58,col);
  if(UPD.st=='downloading'&&NETJ&&NETJ.p){const p=NETJ.p,k=p.total?p.got/p.total:0;R(X+10,Y+H-30,W-20,3,'#2a1e30');R(X+10,Y+H-30,(W-20)*k,3,'#ffd27a');txt((p.got/1048576).toFixed(1)+' / '+((p.total||UPD.size)/1048576).toFixed(1)+' MB',X+W/2,Y+H-22,'#c8bcd8','center',3.2)}}
 else{const busy=LVL.st=='loading'||LVL.st=='getting';
  if(LVL.st=='list'||LVL.st=='getting'){const rows=6;const first=Math.max(0,Math.min(LVL.sel-2,LVL.list.length-rows));
   for(let r=0;r<Math.min(rows,LVL.list.length);r++){const i=first+r,it=LVL.list[i],on=i==LVL.sel,y=Y+28+r*9;if(on){R(X+4,y-5.5,W-8,8.5,'rgba(255,210,122,.14)');R(X+4,y-5.5,1,8.5,'#ffd27a')}
    txt(it.name,X+8,y,on?'#fff7ea':'#c8bcd8','left',3.4);txt((it.theme||'').toUpperCase(),X+W-6,y,'#6a5a78','right',2.6)}
   const it=LVL.list[LVL.sel];if(it){R(X+6,Y+84,W-12,.5,'rgba(232,220,196,.2)');txt('BY '+(it.by||'?'),X+W/2,Y+90,'#8a7a98','center',3);wrapLine(it.about||'',36).slice(0,2).forEach((l,i)=>txt(l,X+W/2,Y+96+i*5.4,'#d8ccbc','center',3))}
   const s=edSlots(),sl=s[LVL.slot];txt('◀  SAVE INTO SLOT '+(LVL.slot+1)+'  ▶',X+W/2,Y+111,'#ffd27a','center',3.4);txt(sl?'(REPLACES '+(sl.name||'YOUR LEVEL')+')':'(EMPTY)',X+W/2,Y+116.5,sl?'#c06060':'#6a5a78','center',2.8);
   R(X+8,Y+120,W-16,12,busy?'#2a1e30':'#2e2240');R(X+8,Y+120,W-16,1,busy?'#5a4a68':'#ffd27a');txt(busy?'DOWNLOADING…':(padOn?'✕  ':'ENTER  ')+'DOWNLOAD THIS LEVEL',X+W/2,Y+128,'#fff7ea','center',3.4)}
  if(LVL.msg)lines(LVL.msg,LVL.st=='list'||LVL.st=='getting'?Y+138:Y+40,LVL.st=='error'?'#ff9aa8':'#e8dcc4');
  if(LVL.st=='error')txt((padOn?'✕':'ENTER')+'  TRY AGAIN',X+W/2,Y+80,'#fff7ea','center',3.4)}
 }}
