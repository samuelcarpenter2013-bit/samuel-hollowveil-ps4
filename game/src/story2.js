// ===== story parts: four new levels woven between the main chapters =====
// Each part is played straight after its chapter ("II·B" follows II) and leads on to the next chapter.
// They are appended to CHAPTERS so every existing index (bonus areas, chests, saves) stays the same.
const ACT_BASE=(w,m)=>{m.fill(0,0,w,3,'#');m.fill(0,0,2,26,'#');m.fill(w-2,0,2,26,'#');m.fill(0,22,w,4,'#')};
// the closing arena every part shares: 102..128, gates on both sides
const ACT_ARENA=(m)=>{for(let y=18;y<22;y++){m.set(102,y,'|');m.set(128,y,'|')}m.fill(107,18,4,1,'=');m.fill(119,18,4,1,'=');m.fill(113,15,4,1,'=');m.set(132,21,'>')};
const ARENA_AT={x0:102,x1:128,top:3,bot:22,gates:[[102,18,4],[128,18,4]]};
const ACTS=[
{num:'II·B',title:'THE ROOKERY',sub:'Where the ravens of the stair keep their nests',theme:'stair',music:'stair',w:136,h:26,act:1,parent:1,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(9,21,'C');m.set(14,21,'r');
  m.fill(20,22,9,1,'^');m.fill(22,19,3,1,'=');m.set(33,21,'d');
  m.fill(36,20,2,2,'#');m.fill(38,18,6,4,'#');m.set(41,17,'b');
  m.fill(46,22,16,1,'^');m.fill(48,19,2,1,'F');m.fill(53,18,2,1,'F');m.fill(58,19,2,1,'F');
  m.set(66,21,'a');m.set(70,21,'r');m.set(72,21,'H');
  m.fill(74,19,4,3,'#');m.fill(79,16,4,6,'#');m.fill(84,13,16,9,'#');m.set(87,12,'C');m.set(95,12,'a');
  ACT_ARENA(m);for(const [x,y] of [[7,17],[30,15],[44,14],[68,17],[90,9],[115,11],[131,17]])m.set(x,y,'t')},
 hints:[],
 lore:['THE RAVENS OF THE STAIR WERE FED BY A GIRL WHO LIVED IN THE TOWER. THEY STILL BRING SHINY THINGS TO HER WINDOW.',
  'CARVED INTO A BEAM: "SABLE." UNDER IT, IN THE SAME SMALL HAND: "THAT\'S WHAT I\'LL CALL MY BIRD."'],
 arenas:[{...ARENA_AT,label:'THE FLOCK DOES NOT WANT YOU HERE',waves:[[['d',110,21],['d',122,21]],[['b',108,17],['b',121,17],['a',115,21]],[['w',111,16],['w',120,16],['e',116,21]]]}],
 intro:[['raven','The rookery. The ravens of the stair nest up here. They were here before the tower was.'],['hero','They\'re watching you, Sable. Not me.'],['raven','They know me. That\'s all.']],
 after:[['hero','Every raven on that roof bowed its head when you passed.'],['raven','Manners. Rare these days.'],['hero','...Who are you, Sable?'],['raven','Later, Vael. Listen. The bells are ringing.']]},

{num:'III·B',title:'THE SUNKEN ARCHIVE',sub:'Your library, where the black water got in',theme:'library',music:'library',w:136,h:26,act:1,parent:2,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(12,21,'r');
  m.fill(18,22,5,1,'~');m.set(28,21,'e');
  m.fill(32,19,3,3,'#');m.fill(36,16,3,6,'#');m.set(37,15,'a');m.fill(40,14,6,1,'=');m.set(43,11,'w');
  m.fill(47,22,14,1,'~');m.fill(49,19,3,1,'=');m.fill(55,19,3,1,'=');
  m.set(64,21,'b');m.set(66,21,'r');m.set(69,21,'H');
  m.fill(72,3,20,9,'#');m.set(78,21,'d');m.set(86,21,'d');m.set(92,21,'C');m.fill(96,22,4,1,'~');
  ACT_ARENA(m);for(const [x,y] of [[6,17],[26,16],[44,10],[62,16],[80,15],[94,16],[115,11]])m.set(x,y,'t')},
 hints:[],
 lore:['THE ARCHMAGE\'S LEDGER, LAST ENTRY: "THE BOY CAME AGAIN. I DID NOT OPEN THE DOOR. THE GIRL DIED AT DAWN." NOTHING IS WRITTEN AFTER IT.',
  'A BOOK OF CHILDREN\'S RHYMES, SWOLLEN WITH WATER. IN THE MARGIN, IN A SMALL HAND: "W. AND C. READ THIS ONE TWICE."'],
 arenas:[{...ARENA_AT,label:'THE DROWNED READERS RISE',waves:[[['w',110,16],['a',115,21]],[['e',108,21],['b',122,21],['d',116,21]],[['w',112,15],['w',120,15],['a',110,21],['a',124,21]]]}],
 intro:[['hero','My library. The water got in.'],['raven','Corvin flooded it himself. He said the books had lied to him.'],['hero','They only told him the truth.'],['raven','That\'s usually what people mean by lying.']],
 after:[['hero','I wrote that last entry with a steady hand. I was proud of how steady it was.'],['raven','You can be sorry now, you know. It still counts.']]},

{num:'IV·B',title:'THE SLAG ROAD',sub:'Where the taken are marched by night',theme:'foundry',music:'foundry',w:136,h:26,act:1,parent:3,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(12,21,'r');
  m.fill(17,22,6,1,'~');m.set(28,21,'c');
  m.fill(33,19,10,3,'#');m.set(40,18,'b');
  m.fill(44,22,18,1,'~');m.fill(47,19,2,1,'F');m.fill(52,18,2,1,'F');m.fill(57,19,2,1,'F');
  m.set(66,21,'e');m.set(69,21,'r');m.set(71,21,'H');
  m.fill(74,19,4,3,'#');m.fill(79,16,4,6,'#');m.fill(84,13,16,9,'#');m.set(87,12,'C');m.set(95,12,'b');
  ACT_ARENA(m);for(const [x,y] of [[6,17],[26,17],[38,15],[64,17],[90,9],[115,11],[131,17]])m.set(x,y,'t')},
 hints:[],
 lore:['THE CARTS RUN BOTH WAYS: SOULS TO THE CHOIR, SLAG BACK TO THE FOUNDRY. NOTHING ELSE EVER COMES BACK.',
  'A ROADSIDE SHRINE, FRESHLY SWEPT. SOMEONE STILL TENDS IT. THE CANDLE IS FOR A CHILD.'],
 arenas:[{...ARENA_AT,label:'THE ROAD\'S OVERSEERS BLOCK THE WAY',waves:[[['c',115,21]],[['e',108,21],['e',122,21],['b',121,17]],[['c',110,21],['d',120,21],['a',116,21]]]}],
 intro:[['raven','The road from the foundry to the choir. They march the taken along it at night.'],['hero','Then we walk it the other way.']],
 after:[['hero','Those carts were full of shoes, Sable. Small ones.'],['raven','I know. Keep walking. Please.']]},

{num:'V·B',title:'THE CANDLE BRIDGE',sub:'One candle for every soul the Regent took',theme:'spire',music:'spire',w:136,h:26,act:1,parent:4,
 build(m){ACT_BASE(136,m);m.set(4,21,'S');m.set(8,21,'C');m.set(13,21,'r');
  m.fill(18,22,5,1,'~');m.set(26,21,'a');m.fill(30,22,5,1,'~');m.set(34,16,'w');
  m.fill(40,19,4,1,'=');m.fill(46,16,4,1,'=');m.fill(52,13,4,1,'=');
  m.fill(56,13,10,9,'#');m.set(59,12,'C');m.set(62,12,'r');m.set(64,12,'b');
  m.fill(70,22,6,1,'~');m.set(80,21,'d');m.set(82,21,'H');m.fill(84,22,5,1,'~');m.set(92,21,'e');m.set(96,21,'a');
  ACT_ARENA(m);for(const [x,y] of [[6,17],[24,16],[38,16],[50,10],[60,9],[78,17],[94,17],[115,11]])m.set(x,y,'t')},
 hints:[],
 lore:['EVERY CANDLE BEARS A NAME. THE FIRST ONE, AT THE FOOT OF THE BRIDGE, SAYS ONLY "WREN."',
  'THE WAX HAS RUN FOR THREE HUNDRED YEARS AND NEVER PILED UP. SOMETHING ON THE OTHER SIDE IS DRINKING IT.'],
 arenas:[{...ARENA_AT,label:'THE REGENT\'S LAST GUARD',waves:[[['a',108,21],['a',122,21],['w',115,15]],[['c',115,21],['b',108,21],['b',122,21]],[['d',110,21],['d',120,21],['e',115,21],['w',112,15]]]}],
 intro:[['N','A bridge of a thousand candles, one for every soul the Regent took.'],['raven','He lit them himself. Every one. He thinks that makes it fair.'],['hero','It makes it worse.']],
 after:[['raven','Vael. On the other side of that door... whatever you see, it isn\'t her.'],['hero','How do you know?'],['raven','...After. I promised. After.']]}];
const ACT0=CHAPTERS.length;CHAPTERS.push(...ACTS);
const ACT_AFTER={};ACTS.forEach((a,k)=>ACT_AFTER[a.parent]=ACT0+k);
// which main chapter a level belongs to, and where the story goes after it
function mainOf(i){const c=CHAPTERS[i];return c&&c.act?c.parent:i}
function nextOf(i){const c=CHAPTERS[i];if(c&&c.act)return c.parent+1;return ACT_AFTER[i]!=null?ACT_AFTER[i]:i+1}
TOTAL_CHESTS=0;for(const c of CHAPTERS){if(c.edit)continue;const m=buildMap(c);for(const r of m)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
// a part has no crown shard, so its closing words play when its arena is won
{const _f=finishArena;finishArena=function(a){_f(a);if(CD&&CD.act&&CD.after&&CD.after.length&&!a.boss)talk(CD.after,()=>{state='play';say('THE WAY ON IS OPEN',120)})}}
