// ===== four more chapters, so the story runs from Chapter I to Chapter X =====
// They sit between the old ones as full chapters (each a long land with its own arena and two waves of guards),
// and every chapter's number is worked out from the story's order, so the last battle is now Chapter X.
//   II  THE WEEPING MARSH  (after the crypt)        IV  THE SILENT LIBRARY  (after the Raven Stair)
//   VI  THE DEEP MINES     (after the Bellworks)    VIII THE FROZEN PASS    (after the Foundry)
const STORY4=[
 {title:'THE WEEPING MARSH',sub:'Where the drowned march still walks',theme:'marsh',music:'marsh',parent:0,seed:8111,seg:2,
  intro:[['N','Past the crypt the ground gives way to marsh. Lanterns float on black water, and something sings under it.'],['raven','Ilse used to say the marsh remembers every drowned name.'],['hero','...You knew her?'],['raven','Keep walking, Vael.']],
  lore:['A FISHERMAN\'S CHARM, KNOTTED FROM RED THREAD. THE SAME RED AS A SHAWL.','THE REEDS BEND TOWARDS THE SPIRE, EVEN WHEN THERE IS NO WIND.'],
  label:'THE MARSH RISES',after:[['hero','The singing stopped when we crossed.'],['raven','It always stops for you. It never stopped for him.']]},
 {title:'THE SILENT LIBRARY',sub:'Every book the Regent burned, still burning',theme:'library',music:'library',parent:1,seed:8227,seg:4,
  intro:[['N','A library carved into the cliff. Its pages turn by themselves, and every one is scorched at the edges.'],['hero','My books. He kept them.'],['raven','He read every one of them. Looking for a word that would undo yours.']],
  lore:['A MARGIN NOTE IN A BOY\'S HAND: "THERE MUST BE A WAY. FATHER IS WRONG."','A CHAPTER ON THE VEIL, TORN OUT. ONLY THE TITLE REMAINS: ON KEEPING THE DEAD.'],
  label:'THE KEEPERS OF THE STACKS',after:[['hero','He underlined every page where I wrote the word no.'],['raven','He was eleven when he started. Did you know that?']]},
 {title:'THE DEEP MINES',sub:'Where the key was dug for',theme:'mines',music:'mines',parent:2,seed:8341,seg:6,
  intro:[['N','Under the drowned town, the old mines go down and down. Someone cut new tunnels here, long ago, alone.'],['raven','He dug for veilstone with his bare hands the winter Wren took ill.'],['hero','I thought he was sleeping in his room.']],
  lore:['A SMALL PICK, WORN DOWN TO THE HANDLE. A NAME SCRATCHED ON IT: C.','CHALK MARKS ON THE WALL COUNTING DAYS. THEY STOP AT ONE HUNDRED AND TWELVE.'],
  label:'THE MINE GUARD WAKES',after:[['hero','One hundred and twelve days.'],['raven','Then the fever won. And he stopped counting.']]},
 {title:'THE FROZEN PASS',sub:'The road to the spire, under three hundred winters',theme:'frost',music:'frost',parent:3,seed:8459,seg:8,
  intro:[['N','The last road to the spire climbs a pass frozen for three hundred years. Things are trapped in the ice, still moving.'],['hero','The soldiers I sent after him.'],['raven','You sent soldiers?'],['hero','When I still thought he could be stopped by force.']],
  lore:['A GUARDSMAN\'S HELMET IN THE ICE. ALDRIC\'S CREST ON IT, BUT NOT ALDRIC\'S.','THE WIND HERE SAYS ONE WORD, OVER AND OVER. IT SOUNDS LIKE PLEASE.'],
  label:'THE FROZEN WATCH',after:[['raven','The spire is above us now. This is the last of the road.'],['hero','Then let us end it. Together, this time.']]}];
const STORY4_0=CHAPTERS.length;
STORY4.forEach(d=>{const W=190;
 const ch={num:'',main4:1,title:d.title,sub:d.sub,theme:d.theme,music:d.music,w:W,h:ARC_H,act:1,parent:d.parent,hints:[],lore:d.lore,intro:d.intro,after:d.after,arenas:[],seed:d.seed,
  build(m){const self=this;self.arenas=[];
   self.route=arcLay(m,self.seed,d.seg,W,{len:64,lay(m,x,gy,route,ground){
    ground(x,W,gy);m.set(x+2,gy-1,'r');const a0=x+6,a1=x+38;
    for(let y=gy-4;y<gy;y++){m.set(a0,y,'|');m.set(a1,y,'|')}m.fill(a0+6,gy-3,4,1,'=');m.fill(a1-10,gy-3,4,1,'=');m.set(a0+16,gy-6,'M');
    m.set(a0-2,gy-5,'t');m.set(a1+2,gy-5,'t');m.set(a1+4,gy-1,'H');m.set(a1+8,gy-1,'>');m.fill(a1+11,0,W-a1-11,ARC_H,'#');
    const P=['a','d','b','w','e','k',...(d.seg>=4?['z','y','c']:[]),...(d.seg>=6?['n','q']:[])],R=arcRng(d.seed+9),pk=()=>P[Math.floor(R()*P.length)];
    const Wv=n=>Array.from({length:n},(_,i)=>{const k=pk(),fx=a0+4+Math.floor((i+.5)*(a1-a0-8)/n);return [k,fx,k=='w'||k=='y'?gy-5:gy-1]});
    self.arenas=[{x0:a0,x1:a1,top:gy-14,bot:gy,gates:[[a0,gy-4,4],[a1,gy-4,4]],label:d.label,waves:[Wv(3+Math.floor(d.seg/3)),Wv(4+Math.floor(d.seg/3)),[...Wv(3+Math.floor(d.seg/3)),['q',a0+16,gy-1],[d.seg>=6?'q':'c',a0+10,gy-1]]]}];
    route.push([a0+16,gy-1],[a1+8.5,gy-1])}})}};
 for(let k=0;k<60;k++){const g=buildMap(ch);if(arcSolvable(g.map(r=>r.map(c=>c=='|'?'.':c))))break;ch.seed+=101}
 CHAPTERS.push(ch);const i=CHAPTERS.length-1;(PARTS_AFTER[d.parent]=PARTS_AFTER[d.parent]||[]).push(i)});
TOTAL_CHESTS=0;for(const c of CHAPTERS){if(c.edit||c.mode)continue;const mm=buildMap(c);for(const r of mm)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
// number every chapter by the story's order: whole chapters I..X, their side parts as ·B, ·C
const ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function renumberStory(){let i=0,main=0,letter=0,guard=0;
 while(i!=null&&i<CHAPTERS.length&&guard++<60){const c=CHAPTERS[i];
  if(!c.act||c.main4){main++;letter=0;c.num=ROMAN[main]}else{letter++;c.num=ROMAN[main]+'·'+String.fromCharCode(65+letter)}
  if(i==MAINN-1)break;i=nextOf(i)}}
renumberStory();
// the memory of the Regent now plays just before the last chapter
if(typeof MEM_AFTER!='undefined'){for(const k in MEM_AFTER)if(MEM_AFTER[k]=='regent')delete MEM_AFTER[k];const L=PARTS_AFTER[4];MEM_AFTER[L[L.length-1]]='regent'}
