// ===== THE WILDS: six more levels =====
// Side areas, open from the start (SIDE AREAS on the chapter screen). Each one is laid by the Infinite
// Arcade generator from a fixed seed, so it is the same every time, then closed by a guarded arena and a gate.
const WILDS_DEF=[
 ['THE ASHEN FIELDS','Where the foundry\'s smoke settles','foundry','foundry',1101,1,
  [['N','Ash falls here like snow that never melts.'],['hero','The foundry burned for a hundred years. This is what it breathed out.']],
  ['A FURNACE-HAND\'S BOOT, HALF MELTED INTO THE STONE.','THE ASH IS WARM. SOMETHING UNDER IT STILL BURNS.'],'THE EMBERS RISE'],
 ['THE GLASS MARSH','The water is still enough to see yourself drown','marsh','marsh',2203,2,
  [['N','The marsh is so still it mirrors the sky.'],['hero','Every step sends a ripple. Every ripple is heard.']],
  ['A LANTERN SUNK IN THE REEDS, STILL LIT.','THE REFLECTIONS DO NOT ALWAYS MOVE WHEN YOU DO.'],'THE MARSH WAKES'],
 ['THE BELL GARDENS','Flowers grown in old bronze','bell','bell',3307,3,
  [['N','Bells too cracked to ring were planted here, and things grew in them.'],['hero','Quiet. Too quiet for a place made of bells.']],
  ['A BELL FULL OF EARTH. SOMEONE TENDS THE FLOWERS IN IT.','THE GARDENER LEFT A NOTE: DO NOT RING THEM.'],'SOMEONE RANG THEM'],
 ['THE BONE STEPS','A stair cut from what the crypt could not hold','crypt','crypt',4409,4,
  [['N','When the crypt was full, they built a stair out of the rest.'],['hero','I know some of these names. I wish I did not.']],
  ['A STEP WORN SMOOTH BY PILGRIMS WHO NEVER CAME BACK DOWN.','EVERY TENTH STEP HAS A CANDLE. NONE ARE LIT.'],'THE STEPS REMEMBER'],
 ['THE WHITE DESCENT','A frozen road down the far side of the peaks','frost','frost',5511,6,
  [['N','The wind here takes your breath and does not give it back.'],['hero','Down, then. Everything worth finding is always further down.']],
  ['A TRAVELLER\'S PACK, FROZEN SHUT. THE CLASP IS SHAPED LIKE A CROWN.','THE ICE HOLDS A HAND, REACHING UP.'],'THE COLD CLOSES IN'],
 ['THE STARLESS STACKS','The library\'s deepest shelves','library','library',6613,8,
  [['N','Below the sunken library, the shelves go on without light.'],['hero','Books no one has opened in three hundred years. Something has been reading them.']],
  ['A BOOK WITH EVERY PAGE TORN OUT BUT ONE. IT READS: "STILL HERE."','THE SHELVES ARE NUMBERED. THE NUMBERS COUNT DOWN.'],'THE READER COMES']];
const WILDS0=CHAPTERS.length;
WILDS_DEF.forEach(([title,sub,theme,music,seed,seg,intro,lore,label])=>{
 const ch={num:'◇',title,sub,theme,music,w:ARC_W+40,h:ARC_H,bonus:1,req:0,hints:[],lore,intro,after:[],arenas:[],
  build(m){const self=this;self.arenas=[];
   self.route=arcLay(m,seed,seg,self.w,{len:64,lay(m,x,gy,route,ground){
    // a breather, the arena, then the gate
    ground(x,self.w,gy);m.set(x+2,gy-1,'r');const a0=x+6,a1=x+36;
    for(let y=gy-4;y<gy;y++){m.set(a0,y,'|');m.set(a1,y,'|')}m.fill(a0+6,gy-3,4,1,'=');m.fill(a1-10,gy-3,4,1,'=');m.fill(a0+13,gy-6,4,1,'=');
    m.set(a0-2,gy-5,'t');m.set(a1+2,gy-5,'t');m.set(a1+4,gy-1,'H');m.set(a1+8,gy-1,'>');m.fill(a1+11,0,self.w-a1-11,ARC_H,'#');
    const P=['a','d','b','w',...(seg>=2?['e','k']:[]),...(seg>=4?['z','y','c']:[]),...(seg>=6?['n','q']:[])],R=arcRng(seed+99),pk=()=>P[Math.floor(R()*P.length)];
    const W=(n)=>Array.from({length:n},(_,i)=>{const k=pk(),fx=a0+4+Math.floor((i+.5)*(a1-a0-8)/n);return [k,fx,k=='w'||k=='y'?gy-5:gy-1]});
    self.arenas=[{x0:a0,x1:a1,top:gy-14,bot:gy,gates:[[a0,gy-4,4],[a1,gy-4,4]],label,waves:[W(2+Math.floor(seg/3)),W(3+Math.floor(seg/3)),W(3+Math.floor(seg/2))]}];
    route.push([a0+15,gy-1],[a1+8.5,gy-1])}});}};
 CHAPTERS.push(ch)});
// the generator places 'r' stones only in the arena breather; add the first near the start
{const _b=buildMap;buildMap=function(cd){const g=_b(cd);if(cd.bonus&&cd.req===0&&cd.lore&&cd.lore.length>1){for(let y=1;y<cd.h-1;y++)if(g[y][13]=='.'&&g[y+1][13]=='#'){g[y][13]='r';break}}return g}}
TOTAL_CHESTS=0;for(const c of CHAPTERS){if(c.edit||c.mode)continue;const mm=buildMap(c);for(const r of mm)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
