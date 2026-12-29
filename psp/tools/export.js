// Dumps HollowVeil content for the native PSP build: sprites, level maps + static layers, backgrounds, enemy table.
const OUT='/tmp/px/out/';const J={sprites:{},chapters:[],order:[],ek:{},themes:THEMES,arcade:[]};
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v=='function'?undefined:(v instanceof Set?[...v]:v)));
let step0=0;
__testFrame=f=>{if(f!=3)return;try{
 // sprites
 for(const name in SPRITES){const [S]=SPRITES[name];const poses={};
  for(const pose in S){if(typeof S[pose]!='function')continue;const fr=[];
   for(let i=0;i<8;i++){let c;try{c=spr(name,pose,i)}catch(e){break}const x=c.getContext('2d'),d=x.getImageData(0,0,S.n,S.n).data;let sig=0,any=0;for(let q=3;q<d.length;q+=4)if(d[q]){any++;sig=(sig*31+d[q-3]*7+d[q-2]*3+d[q-1]+q)|0}
    if(!any)break;if(fr.length&&fr.some(s=>s==sig))break;fr.push(sig);N.shotCtx(x,OUT+'spr_'+name+'_'+pose+'_'+i+'.png')}
   poses[pose]=fr.length}
  J.sprites[name]={n:S.n,foot:S.foot,poses}}
 // enemy kinds
 for(const c in EK)J.ek[c]=strip(EK[c]);
 // story order
 let i=0,g=0;while(i!=null&&i<CHAPTERS.length&&g++<80){J.order.push(i);if(i==MAINN-1)break;i=nextOf(i)}
 // chapters: story + bonus that are plain levels
 const want=new Set(J.order);CHAPTERS.forEach((c,k)=>{if(c.bonus&&!c.mode)want.add(k)});
 for(const k of [...want].sort((a,b)=>a-b)){const c=CHAPTERS[k];CS=newProgress();loadChapter(k);
  const rows=buildMap(c).map(r=>r.join(''));
  J.chapters.push({idx:k,num:c.num,title:c.title,sub:c.sub,theme:c.theme,music:c.music,w:c.w,h:c.h,rows,mode:c.mode||'',bonus:!!c.bonus,act:!!c.act,
   arenas:strip(c.arenas||[]),hints:strip(c.hints||[]),lore:strip(c.lore||[]),intro:strip(c.intro||[]),after:strip(c.after||[]),boss:c.boss||'',respawn:c.respawn||''});
  N.shotCtx(STATIC.getContext('2d'),OUT+'static_'+k+'.png')}
 for(const th in THEMES){try{const L=bgLayers(th);L.forEach((cvx,j)=>N.shotCtx(cvx.getContext('2d'),OUT+'bg_'+th+'_'+j+'.png'))}catch(e){console.log('bg fail',th,e)}}
 // arcade stretches
 if(typeof arcPrepare=='function'){for(let s=0;s<24;s++){arcPrepare(s,1234+s*77);const c=ARC_CH!=null?CHAPTERS[ARC_CH]:ARC;J.arcade.push({seg:s,theme:c.theme,w:c.w,h:c.h,rows:buildMap(c).map(r=>r.join(''))})}}
 console.log('@@JSON@@'+JSON.stringify(J));
}catch(e){console.log('EXPORT FAIL',e,e.stack)}N.quit()};
