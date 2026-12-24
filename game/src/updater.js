// ===== the updater: on the version selector, check GitHub for a newer HollowVeil Collection and install it =====
// It reads the newest RELEASE of samuelcarpenter2013-bit/samuel-hollowveil-ps4 (a release appears when the
// "Build PS4 package" workflow is run with a tag such as v2.12). On PS4 it downloads the package to /data/pkg and
// hands it to the system installer, which installs it in the background (watch the notifications, then reopen the
// game). If the system will not take it, the package stays in /data/pkg for GoldHEN's Package Installer.
// On a Mac it opens the release page instead. It never checks by itself: △ on the selector opens the UPDATES panel on
// the right, and it only goes to GitHub when you choose CHECK FOR UPDATES there.
const UPD_REPO='samuelcarpenter2013-bit/samuel-hollowveil-ps4',UPD_API='https://api.github.com/repos/'+UPD_REPO+'/releases/latest',UPD_PAGE='https://github.com/'+UPD_REPO+'/releases/latest';
const UPD_CID='IV0000-HLWV00006_00-HOLLOWVEILCOLL00',UPD_PATH='/data/pkg/HollowVeil-Collection-update.pkg';
const UPD={st:'idle',msg:'',ver:null,url:null,size:0,page:null,t:0,open:false,quiet:true,got:0,total:0};
const verNum=v=>{const m=String(v||'').replace(/^v/i,'').split('.');return [parseInt(m[0])||0,parseInt(m[1])||0]};
const newer=(a,b)=>{const x=verNum(a),y=verNum(b);return x[0]!=y[0]?x[0]>y[0]:x[1]>y[1]};
const hasNative=()=>typeof N!='undefined'&&N&&typeof N.netStart=='function';
function updRead(js){let j;try{j=JSON.parse(js)}catch(e){UPD.st='error';UPD.msg='GITHUB SENT SOMETHING ODD BACK';return}
 const tag=j.tag_name||'';UPD.page=j.html_url||UPD_PAGE;const a=(j.assets||[]).find(x=>/PS4\.pkg$/i.test(x.name||''));
 if(!tag){UPD.st='error';UPD.msg='NO RELEASES ON GITHUB YET';return}
 const fileVer=a&&(String(a.name).match(/v?(\d+\.\d+)/)||[])[1];
 if(!newer(tag,COLLECTION_BUILD)||(fileVer&&!newer(fileVer,COLLECTION_BUILD))){UPD.st='latest';UPD.msg=verNum(tag)+''==verNum(COLLECTION_BUILD)+''?'YOU ALREADY HAVE '+COLLECTION_BUILD+', THE NEWEST VERSION':'YOU HAVE '+COLLECTION_BUILD+'  ·  NOTHING NEWER ON GITHUB';return}
 UPD.ver=tag.replace(/^v/i,'');UPD.url=a?a.browser_download_url:null;UPD.size=a?a.size:0;UPD.st='found';UPD.open=true;sfx('fanfare');
 UPD.msg='VERSION '+UPD.ver+' IS OUT'+(a?'  ·  '+(a.size/1048576).toFixed(1)+' MB':'')}
function updCheck(quiet){UPD.quiet=quiet;UPD.st='checking';UPD.msg='CHECKING GITHUB…';UPD.t=0;if(!quiet)UPD.open=true;
 if(hasNative()){const r=N.netStart(UPD_API,'');if(r<0){UPD.st='error';UPD.msg=r==-100?'THE UPDATER WORKS ON THE PS4 AND MAC':'COULD NOT START THE CHECK ('+r+')'}return}
 try{fetch(UPD_API,{headers:{Accept:'application/vnd.github+json'}}).then(r=>r.ok?r.text():Promise.reject(r.status)).then(updRead).catch(e=>{UPD.st='error';UPD.msg='COULD NOT REACH GITHUB'+(typeof e=='number'?' ('+e+')':'')})}catch(e){UPD.st='error';UPD.msg='COULD NOT REACH GITHUB'}}
function updDownload(){if(UPD.ver&&!newer(UPD.ver,COLLECTION_BUILD)){UPD.st='latest';UPD.msg='YOU ALREADY HAVE '+COLLECTION_BUILD;return}if(!UPD.url){UPD.st='error';UPD.msg='THAT RELEASE HAS NO PS4 PACKAGE';return}
 if(!hasNative()){try{window.open(UPD.page||UPD_PAGE,'_blank')}catch(e){}UPD.st='done';UPD.msg='THE DOWNLOAD PAGE IS OPEN IN YOUR BROWSER';return}
 const r=N.netStart(UPD.url,UPD_PATH);if(r<0){UPD.st='error';UPD.msg='COULD NOT START THE DOWNLOAD ('+r+')';return}UPD.st='downloading';UPD.msg='DOWNLOADING VERSION '+UPD.ver+'…'}
function updTick(){UPD.t++;if(!hasNative()||(UPD.st!='checking'&&UPD.st!='downloading'))return;const p=N.netPoll();UPD.got=p.got;UPD.total=p.total||UPD.size;
 if(p.state==3){const was=UPD.st,e=p.err;UPD.st='error';UPD.msg=(was=='checking'?'COULD NOT CHECK GITHUB':'THE DOWNLOAD STOPPED')+'  ·  '+(e==-404?'NOT FOUND (404)':e==-403?'GITHUB SAID NO (403), TRY AGAIN LATER':e==-5?'THE FILE CAME IN INCOMPLETE':e==-1||e==-2?'COULD NOT WRITE TO THE PS4\'S DRIVE':e==-310?'TOO MANY REDIRECTS':'CODE '+e);return}
 if(p.state!=2)return;
 if(UPD.st=='checking'){updRead(p.text);if(UPD.st!='found'&&UPD.quiet)UPD.open=false;return}
 // downloaded: hand it to the system installer
 const r=N.pkgInstall(UPD_PATH,UPD_CID,'HollowVeil Collection '+UPD.ver,p.got);
 if(r==0){UPD.st='done';UPD.msg='INSTALLING '+UPD.ver+' IN THE BACKGROUND  ·  WATCH YOUR NOTIFICATIONS, THEN REOPEN THE GAME';sfx('fanfare')}
 else{UPD.st='manual';UPD.msg='SAVED TO /data/pkg  ·  INSTALL IT WITH GOLDHEN\'S PACKAGE INSTALLER (CODE '+(r>>>0).toString(16).toUpperCase()+')'}}
let UPK=0;
{const _st=step;step=function(k){
 if(state=='versions'&&!fadeCb&&!(typeof PN!='undefined'&&PN.open)){updTick();
  if(UPD.open){
   if(k.backP||k.veilP){UPD.open=false;sfx('menu');return}
   if(k.okP||k.jumpP){if(UPD.st=='found'){updDownload();sfx('select')}else if(UPD.st!='checking'&&UPD.st!='downloading'){updCheck(false);sfx('menu')}return}
   VS.t++;return}
  if(k.veilP){UPD.open=true;sfx('card');return}}
 else if(UPD.st=='downloading')updTick();
 _st(k)}}
{const _rn=render;render=function(){_rn();if(state!='versions')return;g.setTransform(SC,0,0,SC,0,0);
 UPK=lerp(UPK,UPD.open?1:0,.2);const found=UPD.st=='found'||UPD.st=='downloading';
 if(UPK<.98){g.globalAlpha=1-UPK;txt((padOn?'△':'E')+'  UPDATES',VW/2,VH-10,found?'#ffd27a':'#7a6a88','center',3.4);g.globalAlpha=1}
 if(UPK<.02)return;const W=124,X=VW-W*ease(UPK),Y=34,H=VH-52;
 g.globalAlpha=UPK*.5;R(0,0,VW,VH,'#04020a');g.globalAlpha=1;R(X,Y,W,H,'rgba(14,9,20,.96)');R(X,Y,1,H,'#ffd27a');
 serif('UPDATES',X+W/2,Y+11,8,'#fff7ea');txt('INSTALLED  ·  '+COLLECTION_BUILD,X+W/2,Y+19,'#8a7a98','center',3.2);R(X+8,Y+23,W-16,.5,'rgba(232,220,196,.25)');
 const btn=UPD.st=='found'?(hasNative()?'DOWNLOAD AND INSTALL':'OPEN DOWNLOAD PAGE'):UPD.st=='checking'?'CHECKING…':UPD.st=='downloading'?'DOWNLOADING…':'CHECK FOR UPDATES',busy=UPD.st=='checking'||UPD.st=='downloading';
 R(X+8,Y+29,W-16,13,busy?'#2a1e30':UPD.st=='found'?'#5a4420':'#2e2240');R(X+8,Y+29,W-16,1,busy?'#5a4a68':'#ffd27a');txt((busy?'':padOn?'✕  ':'ENTER  ')+btn,X+W/2,Y+37.5,busy?'#a898b8':'#fff7ea','center',3.6);
 const col=UPD.st=='error'?'#ff9aa8':UPD.st=='found'||UPD.st=='done'?'#ffd27a':'#e8dcc4';
 if(UPD.msg)wrapLine(UPD.msg,30).forEach((l,i)=>txt(l,X+W/2,Y+52+i*6,col,'center',3.3));
 if(UPD.st=='downloading'){const k=UPD.total?UPD.got/UPD.total:0;R(X+10,Y+78,W-20,3,'#2a1e30');R(X+10,Y+78,(W-20)*k,3,'#ffd27a');txt((UPD.got/1048576).toFixed(1)+' / '+(UPD.total/1048576).toFixed(1)+' MB',X+W/2,Y+87,'#c8bcd8','center',3.2)}
 if(UPD.st=='checking')for(let i=0;i<3;i++){g.globalAlpha=.3+.7*((Math.floor(tick/10)+i)%3==0);R(X+W/2-6+i*5,Y+60,3,3,'#ffd27a');g.globalAlpha=1}
 if(UPD.st=='idle')wrapLine('Checks the HollowVeil releases on GitHub. Nothing is downloaded until you say so.',30).forEach((l,i)=>txt(l,X+W/2,Y+54+i*6,'#8a7a98','center',3.1));
 txt(padOn?'△ / ○  CLOSE':'E / ESC  CLOSE',X+W/2,Y+H-5,'#7a6a88','center',3.2)}}
