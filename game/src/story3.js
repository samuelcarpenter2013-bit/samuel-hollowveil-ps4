// ===== more of the main story: four new chapters, built around the moving platforms =====
// I·B follows Chapter I; II·C follows II·B; IV·C follows IV·B; V·C follows V·B. Each is laid by the generator
// from a fixed seed (so it is always the same), must hold at least two moving or turning platforms, and ends in
// a guarded arena before the gate. Like the other story parts they are appended to CHAPTERS, so saves keep working.
const STORY3=[
 {num:'I·B',title:'THE LANTERN WARD',sub:'Where the crypt keepers lit the way for the dead',theme:'crypt',music:'crypt',parent:0,seed:7101,seg:1,
  intro:[['N','Below the sealed crypt, a ward of hanging lanterns. Their platforms still drift on the old chains.'],['hero','The keepers rode these down to tend the graves. Nobody has tended them since.'],['raven','Then the dead have been waiting a long time. Mind your step.']],
  lore:['A KEEPER\'S LOGBOOK: "THE LAMPS MUST NEVER ALL GO OUT. IF THEY DO, SOMETHING NOTICES."','THE CHAINS ARE STILL OILED. SOMEONE HAS BEEN COMING DOWN HERE.'],
  label:'THE KEEPERS STIR',after:[['hero','The lanterns are burning brighter. Something down here wanted them lit.'],['raven','Or wanted you to light them. Come on. The stair is waiting.']]},
 {num:'II·C',title:'THE CHAIN BRIDGES',sub:'Where the stair breaks, the wheels still turn',theme:'stair',music:'stair',parent:1,seed:7203,seg:3,
  intro:[['N','Past the rookery the stair simply stops. Great wheels turn in the gap, their platforms sweeping round.'],['raven','Corvin had them built so no army could climb. Time the wheels, or fall.'],['hero','He always did love a puzzle with no good answer.']],
  lore:['A MASON\'S MARK ON A SPOKE: SEVEN TURNS TO THE TOP. NO ONE COUNTED THE ONES THAT FELL.','THE WHEELS NEVER STOP. THE CHAINS ARE WARM TO THE TOUCH.'],
  label:'THE BRIDGE GUARD WAKES',after:[['raven','The library is on the far side. Or what the water left of it.'],['hero','Then let us see what Corvin wanted drowned.']]},
 {num:'IV·C',title:'THE BELLOWS',sub:'The foundry breathes, and its lifts ride the breath',theme:'foundry',music:'foundry',parent:3,seed:7409,seg:5,
  intro:[['N','The foundry\'s great bellows heave in the dark. Lifts ride up and down the shafts on their breath.'],['hero','Every lift here was built to carry iron, not people.'],['raven','Then be iron. Hold on, and don\'t look at the fire.']],
  lore:['A FOREMAN\'S CHALK TALLY: TWELVE SHIFTS, TWELVE LIFTS, ELEVEN MEN.','THE BELLOWS BREATHE IN TIME WITH SOMETHING FAR BELOW.'],
  label:'THE FURNACE GUARD HOLDS',after:[['hero','Something below was keeping time for the whole foundry.'],['raven','Then it knows we are coming. Good. Let it worry.']]},
 {num:'V·C',title:'THE HANGING CHOIR',sub:'Singers once rode these platforms up to the spire',theme:'spire',music:'spire',parent:4,seed:7517,seg:7,
  intro:[['N','The choir sang on platforms that rose and turned around the spire, so the song filled every height.'],['raven','No one has sung here since the Regent fell silent.'],['hero','Then we will be the only sound. Up, Sable. All the way up.']],
  lore:['A HYMN SHEET, THE LAST VERSE CROSSED OUT AND REWRITTEN IN A CHILD\'S HAND.','THE PLATFORMS STILL MOVE IN TIME WITH A SONG NO ONE IS SINGING.'],
  label:'THE CHOIR\'S LAST GUARD',after:[['raven','The Regent\'s hall is above us. This is the last of the climb.'],['hero','Then let us finish it.']]}];
const STORY3_0=CHAPTERS.length;
STORY3.forEach(d=>{const W=150;
 const ch={num:d.num,title:d.title,sub:d.sub,theme:d.theme,music:d.music,w:W,h:ARC_H,act:1,parent:d.parent,hints:[],lore:d.lore,intro:d.intro,after:d.after,arenas:[],seed:d.seed,
  build(m){const self=this;self.arenas=[];
   self.route=arcLay(m,self.seed,d.seg,W,{len:64,lay(m,x,gy,route,ground){
    ground(x,W,gy);m.set(x+2,gy-1,'r');const a0=x+6,a1=x+36;
    for(let y=gy-4;y<gy;y++){m.set(a0,y,'|');m.set(a1,y,'|')}m.fill(a0+6,gy-3,4,1,'=');m.fill(a1-10,gy-3,4,1,'=');m.set(a0+15,gy-6,'M');
    m.set(a0-2,gy-5,'t');m.set(a1+2,gy-5,'t');m.set(a1+4,gy-1,'H');m.set(a1+8,gy-1,'>');m.fill(a1+11,0,W-a1-11,ARC_H,'#');
    const P=['a','d','b','w',...(d.seg>=3?['e','k']:[]),...(d.seg>=5?['z','y','c']:[]),...(d.seg>=7?['n','q']:[])],R=arcRng(d.seed+7),pk=()=>P[Math.floor(R()*P.length)];
    const Wv=n=>Array.from({length:n},(_,i)=>{const k=pk(),fx=a0+4+Math.floor((i+.5)*(a1-a0-8)/n);return [k,fx,k=='w'||k=='y'?gy-5:gy-1]});
    self.arenas=[{x0:a0,x1:a1,top:gy-14,bot:gy,gates:[[a0,gy-4,4],[a1,gy-4,4]],label:d.label,waves:[Wv(2+Math.floor(d.seg/3)),Wv(3+Math.floor(d.seg/3)),[...Wv(2+Math.floor(d.seg/3)),[d.seg>=5?'q':'c',a0+15,gy-1]]]}];
    route.push([a0+15,gy-1],[a1+8.5,gy-1])}})}};
 // keep the fixed seed only if the land holds at least two moving or turning platforms and can be crossed
 for(let k=0;k<40;k++){const g=buildMap(ch);const n=g.flat().filter(c=>c=='M'||c=='V'||c=='O').length;if(n>=3&&arcSolvable(g.map(r=>r.map(c=>c=='|'?'.':c))))break;ch.seed+=101}
 CHAPTERS.push(ch)});
// the first lore stone near the start of each
{const _b=buildMap;buildMap=function(cd){const g=_b(cd);if(cd.act&&cd.seed&&STORY3.some(s=>s.num==cd.num)){for(let y=1;y<cd.h-1;y++)if(g[y][14]=='.'&&g[y+1][14]=='#'){g[y][14]='r';break}}return g}}
// the story's order: a chapter can now have several parts after it
const PARTS_AFTER={};
for(let p=0;p<MAINN;p++){const L=[];if(ACT_AFTER[p]!=null)L.push(ACT_AFTER[p]);STORY3.forEach((d,k)=>{if(d.parent==p)(d.parent==0?L.unshift(STORY3_0+k):L.push(STORY3_0+k))});if(L.length)PARTS_AFTER[p]=L}
{const _n=nextOf;nextOf=function(i){const c=CHAPTERS[i];
 if(c&&!c.act&&!c.post&&!c.mode&&!c.bonus&&PARTS_AFTER[i])return PARTS_AFTER[i][0];
 if(c&&c.act){const L=PARTS_AFTER[c.parent]||[],j=L.indexOf(i);if(j>=0)return j+1<L.length?L[j+1]:c.parent+1}
 return _n(i)}}
TOTAL_CHESTS=0;for(const c of CHAPTERS){if(c.edit||c.mode)continue;const mm=buildMap(c);for(const r of mm)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
