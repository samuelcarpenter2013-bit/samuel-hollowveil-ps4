// ===== chapters: maps, story, lore, arenas =====
// map legend: # stone, x cracked stone, = one-way beam, ^ spikes, ~ deadly liquid, * crown shard, > gate,
// S start, C candle shrine, r echo stone, t torch, | arena gate, a swordsman, b archer, e shieldbearer, c brute, d hound, w wisp
const THEMES={
 crypt:{stone:'#3b4166',top:'#8a93d0',moss:'#5d6aa8',sky:['#06070f','#141836','#2c3266'],far:'#1d2246',mid:'#121530',accent:'#9fb4ff',amb:.6,amc:'#04050c',weather:'dust',liquid:'water',dust:'#8890c0',moon:'#e6e9ff'},
 stair:{stone:'#4c3644',top:'#c08a8a',moss:'#7a5060',sky:['#0c060a','#2e1422','#7a3446'],far:'#2a1420',mid:'#1a0c14',accent:'#ffb0a0',amb:.44,amc:'#0a0306',weather:'feathers',liquid:'water',dust:'#b89098',moon:'#ffe0d0'},
 bell:{stone:'#2b4648',top:'#6fb4aa',moss:'#3f7a70',sky:['#030a0c','#0e2a2e','#2a5a5a'],far:'#103034',mid:'#0a1f22',accent:'#8ff8e8',amb:.55,amc:'#02070a',weather:'rain',liquid:'veil',dust:'#7aa8a0',moon:'#d8fff6'},
 foundry:{stone:'#3e3232',top:'#b07a50',moss:'#7a4a30',sky:['#070302','#260c06','#7a2a10'],far:'#2a0e08',mid:'#180806',accent:'#ffb070',amb:.5,amc:'#0c0302',weather:'embers',liquid:'lava',dust:'#a08070',moon:'#ffd0a0'},
 choir:{stone:'#4a4640',top:'#cdbd90',moss:'#8a7a58',sky:['#080706','#26221c','#6a5e48'],far:'#2a261e',mid:'#1a1712',accent:'#ffe8b0',amb:.46,amc:'#060504',weather:'ash',liquid:'water',dust:'#b0a488',moon:'#fff4d8'},
 spire:{stone:'#3c1e2e',top:'#c85470',moss:'#7a2a44',sky:['#060205','#300818','#9a1a32'],far:'#2a0614',mid:'#16030a',accent:'#ff7a90',amb:.52,amc:'#080104',weather:'redash',liquid:'veil',dust:'#b07080',moon:'#ffd8e0',storm:1}};
const WHO={hero:['VAEL','#7ff6ff','hero','idle'],raven:['SABLE','#c0c0ff','raven','fly'],king:['CORVIN','#ff6a7a','corvin','idle'],warden:['MAREN','#ffd27a','warden','idle'],guard:['GUARD','#ff9aa8','sword','idle'],N:['','#a8a0c0'],echo:['ECHO STONE','#9fb4ff']};
const CHAPTERS=[
{num:'I',title:'THE SEALED CRYPT',sub:'Where the Archmage was buried alive',theme:'crypt',music:'crypt',w:132,h:24,
 build(m){m.fill(0,20,132,4,'#');m.fill(0,0,82,10,'#');m.fill(0,0,2,24,'#');m.fill(80,10,2,6,'#');m.fill(131,0,1,24,'#');
  m.set(5,19,'S');m.fill(14,18,4,2,'#');m.fill(20,14,8,6,'#');
  m.fill(34,20,6,1,'.');m.fill(34,21,6,1,'^');m.fill(46,20,11,1,'.');m.fill(46,21,11,1,'^');
  m.set(60,19,'r');m.set(72,19,'a');m.set(77,19,'C');
  m.fill(86,8,45,12,'#');m.fill(80,0,52,1,'#');
  m.fill(92,8,13,2,'.');m.fill(92,10,13,1,'^');m.fill(94,6,3,1,'F');m.set(24,13,'H');m.fill(99,5,2,1,'F');m.fill(103,6,2,1,'F');
  m.set(112,7,'b');m.set(118,7,'a');m.set(107,7,'r');m.set(125,7,'*');m.set(129,7,'>');
  for(const x of [10,26,42,64,75])m.set(x,16,'t');for(const x of [89,107,121])m.set(x,4,'t')},
 hints:[[5,15,'←  →   OR   A  D        MOVE'],[14,14,'SPACE        JUMP'],[19.5,10.6,'PRESS JUMP AGAIN IN THE AIR'],[33,16,'HOLD JUMP TO LEAP HIGHER'],[45,16,'SHIFT        DASH  —  EVEN IN THE AIR'],
  [66,15,'X   STRIKE   ·   PRESS THREE TIMES FOR A COMBO'],[77,15.2,'CANDLE SHRINES REMEMBER YOU AND MEND YOUR WOUNDS'],[83.5,16.2,'JUMP AT A WALL TO KICK OFF IT'],[90.5,2.4,'PRESS JUMP AGAIN IN MID-AIR TO LEAP HIGHER'],
  [113,4,'STRIKING FOES FILLS YOUR MANA'],[122,2.4,'F   ARCANE BOLT     ·     HOLD R   MEND A WOUND'],[107,5.3,'↑  ON AN ECHO STONE TO READ IT'],[128,5.4,'BRING THE SHARD TO THE GATE']],
 lore:['HERE SLEEPS VAEL MORROW, ARCHMAGE OF THE VEIL. BY ORDER OF THE REGENT, LET NO ONE WAKE HIM. LET NO ONE MOURN HIM.',
  'THE GUARDS ARE TOLD THE ARCHMAGE IS A MONSTER. THE GUARDS ARE NOT TOLD THAT THE REGENT VISITS HIS CELL EVERY WINTER, AND STANDS THERE, AND SAYS NOTHING.'],
 intro:[['N','Three hundred years ago, a fever took a little girl named Wren.'],['N','Her brother begged the Archmage to bring her back from beyond the Veil. The Archmage said no.'],
  ['N','The brother never forgave him. He stole the Archmage\'s crown of seven shards, chained him beneath his own tower, and named himself Regent.'],['N','Tonight, the last chain rusts through.'],
  ['raven','Wake, Vael. WAKE. The sky has burned red for nine nights.'],['hero','...Who calls me out of the dark?'],['raven','A friend with feathers. Corvin is feeding whole cities to the Veil. He means to tear open death\'s door.'],
  ['hero','Corvin. My apprentice. My... son, once.'],['raven','Then go and stop your son. Your legs still remember how to leap. So do your enemies.']],
 after:[['hero','A shard of my crown. It\'s warm... and it remembers.'],['hero','Snow. A boy on his knees at my door. "Please, Father. She\'s so small."'],['raven','And what did you tell him?'],['hero','That the dead must stay dead. Then I shut the door.']]},

{num:'II',title:'THE RAVEN STAIR',sub:'A tower that climbs into a burning sky',theme:'stair',music:'stair',w:60,h:60,
 build(m){m.fill(0,0,4,60,'#');m.fill(56,0,4,60,'#');m.fill(4,56,52,4,'#');m.set(7,55,'S');m.set(11,55,'C');m.set(34,55,'a');m.set(24,55,'r');
  m.fill(18,52,7,1,'=');m.fill(28,48,7,2,'#');m.fill(38,44,7,1,'=');m.fill(46,40,10,2,'#');m.set(47,39,'b');
  m.fill(47,28,2,10,'#');m.fill(53,14,3,26,'#');m.fill(49,14,4,12,'#');m.fill(30,28,19,2,'#');m.set(40,27,'a');m.set(36,23,'w');m.set(33,27,'r');
  m.fill(25,25,3,1,'F');m.fill(20,22,3,1,'F');m.fill(14,19,3,1,'F');m.fill(4,15,7,2,'#');m.set(6,14,'C');
  m.fill(18,12,38,2,'#');m.fill(4,0,52,2,'#');for(let y=8;y<12;y++)m.set(19,y,'|');m.set(53,11,'>');
  for(const [x,y] of [[14,52],[30,52],[44,52],[22,44],[40,36],[51,33],[44,24],[24,26],[8,11],[30,8],[46,8]])m.set(x,y,'t')},
 hints:[[50,35,'CLING TO THE WALLS AND LEAP BETWEEN THEM'],[13,52,'↓ + JUMP DROPS THROUGH A BEAM']],
 lore:['THE RAVENS OF THIS STAIR NEVER LEAVE IT. THE KEEPERS SAY ONE OF THEM ARRIVED THE WINTER THE REGENT\'S SISTER DIED, AND HAS BEEN WAITING EVER SINCE.',
  'MAREN THE WARDEN, FIRST STUDENT OF THE ARCHMAGE. BOUND TO THIS STAIR BY THE SEVENTH SHARD. SHE DOES NOT SLEEP. SHE DOES NOT REMEMBER WHY.'],
 intro:[['guard','The bells rang on their own last night.'],['guard','That\'s the Old One waking. The Regent\'s own master.'],['guard','Then the Warden will stop him. She always does.'],
  ['raven','The Warden. Corvin bound her to this stair with your own crown, Vael. She will not know you.'],['hero','Maren. My first student. She used to fall asleep in the library with ink on her nose.'],['raven','She doesn\'t sleep anymore.']],
 arenas:[{x0:19,x1:55,top:2,bot:12,gates:[[19,8,4]],boss:'warden',bossAt:[37,11],shard:[44,11],card:['THE WARDEN','Maren, Keeper of the Sealed Stair'],
  intro:[['warden','Prisoner. Return to your cell.'],['hero','Maren. It\'s me. Look at me.'],['warden','The Regent\'s law is my eyes. I see no master. I see an escaped man.']],
  outro:[['warden','...Master? Your beard is longer. Gods, how long did he make me stand here?'],['hero','Too long. Rest now, Maren.'],['warden','Listen. Corvin isn\'t cruel. He\'s grieving. He hasn\'t stopped grieving in three hundred years. That\'s worse.'],
   ['warden','Take the shard. And Master... when you find him, don\'t lecture him. Just once, don\'t.']]}],
 after:[['hero','Wren. Nine winters old. She mended my cloak without being asked.'],['raven','...You remember her?'],['hero','I remember I didn\'t stay to say goodbye.']]},

{num:'III',title:'THE DROWNED BELLWORKS',sub:'Where the Veil came in like a tide',theme:'bell',music:'bell',w:150,h:26,respawn:'w',
 build(m){m.fill(0,20,150,6,'#');m.fill(0,0,150,3,'#');m.fill(0,0,2,26,'#');m.fill(149,0,1,26,'#');m.set(4,19,'S');m.set(8,19,'C');
  m.fill(14,20,5,1,'.');m.fill(14,21,5,1,'~');m.fill(26,20,6,1,'.');m.fill(26,21,6,1,'~');m.fill(35,16,6,1,'=');m.set(40,19,'r');m.set(44,19,'d');
  m.fill(52,20,45,1,'.');m.fill(52,21,45,1,'~');m.set(49,17,'w');m.set(56,12,'w');
  m.fill(97,18,52,8,'#');m.set(100,17,'C');m.set(104,17,'r');m.fill(109,13,7,1,'=');m.set(115,12,'H');m.fill(2,15,4,1,'=');m.fill(6,15,7,1,'#');m.fill(6,10,7,1,'#');m.fill(12,11,1,4,'#');m.fill(6,11,1,4,'v');m.set(9,14,'H');;m.set(112,12,'b');m.set(118,17,'d');m.fill(121,14,6,1,'=');m.set(128,17,'a');
  m.fill(132,18,6,1,'.');m.fill(132,19,6,1,'~');m.set(142,17,'*');m.set(146,17,'>');
  for(const x of [6,22,33,47,99,107,124,139])m.set(x,x>96?14:16,'t')},
 hints:[[46,13.6,'E   WEAR THE VEIL  —  NO ONE CAN SEE YOU'],[52,8.6,'WHILE VEILED,  Q  BESIDE A WISP TO POSSESS IT'],[57,7.2,'WISPS CAN FLY.   Q AGAIN TO LEAVE THE BODY'],[92,8,'THE BLACK WATER IS THE VEIL ITSELF']],
 lore:['THE BELLS OF THIS WORKS RANG FOR EVERY BIRTH AND EVERY DEATH IN THE CITY. THE NIGHT THE REGENT OPENED THE VEIL, THEY RANG UNTIL THEIR TONGUES CRACKED.',
  'WHAT THE VEIL TAKES, IT KEEPS. WHAT IT KEEPS, IT SINGS TO. WHAT IT SINGS TO, FORGETS IT WAS EVER ANYTHING ELSE.'],
 intro:[['raven','The bellworks. When the Veil opened here, the river came in and never left.'],['hero','Black water. It\'s the Veil itself. Touch it and it takes you.'],
  ['raven','Then don\'t touch it. You have another trick, old man. Stop being seen.'],['raven','Wear the Veil. While no one can see you, you can slip into one of those lantern wisps... and borrow it. They fly.'],
  ['hero','Taking a body that isn\'t mine. I burned students for that.'],['raven','I know. I watched.']],
 after:[['hero','Corvin didn\'t take my crown for power. Each shard opens death\'s door a little wider.'],['raven','And he feeds it souls to hold it open. A city a night, now.'],['hero','He\'s trying to call her back.'],['raven','...Yes.']]},

{num:'IV',title:'THE IRON FOUNDRY',sub:'Where the crowns of kings are melted down',theme:'foundry',music:'foundry',w:150,h:26,respawn:'c',
 build(m){m.fill(2,15,4,1,'=');m.fill(6,15,7,1,'#');m.fill(6,10,7,1,'#');m.fill(12,11,1,4,'#');m.fill(6,11,1,4,'D');m.set(9,14,'H');m.set(20,19,'Z');m.fill(0,20,150,6,'#');m.fill(0,0,150,3,'#');m.fill(0,0,2,26,'#');m.fill(149,0,1,26,'#');m.set(4,19,'S');m.set(8,19,'C');m.set(13,19,'r');
  m.set(22,19,'e');m.fill(28,20,6,1,'.');m.fill(28,21,6,1,'~');m.set(40,19,'c');m.fill(46,3,11,14,'#');m.fill(50,17,2,3,'x');m.set(62,19,'a');
  m.fill(68,20,29,1,'.');m.fill(68,21,29,1,'~');m.fill(71,17,4,1,'=');m.fill(80,15,4,1,'=');m.fill(76,14,3,1,'F');m.fill(85,12,3,1,'F');m.fill(89,17,4,1,'=');
  m.set(98,19,'d');m.set(102,19,'r');m.set(104,19,'b');m.set(108,19,'C');
  for(let y=16;y<20;y++)m.set(113,y,'|');m.set(146,19,'>');
  for(const x of [6,18,36,60,66,100,111,120,140])m.set(x,15,'t')},
 hints:[[16,14.6,'SHIELDBEARERS BLOCK FROM THE FRONT  —  STRIKE FROM ABOVE OR BEHIND'],[39,12.6,'A CRACKED WALL.  BORROW A BRUTE\'S STRENGTH:  E, THEN Q'],[44,15,'AS THE BRUTE, X SLAMS']],
 lore:['EVERY KING WHO REFUSED THE REGENT LOST HIS CROWN HERE, AND THEN HIS NAME. THE IRON REMEMBERS NEITHER. THE IRON ONLY OBEYS.',
  'THE FOUNDRY MASTERS SAY THE GREAT THING IN THE SLAG WEEPS AT NIGHT. THEY SAY IT IN WHISPERS, BECAUSE THEY ARE AFRAID IT WILL HEAR THEM AND STOP.'],
 intro:[['raven','This is where he melts down the crowns of every king who refused him.'],['hero','Something is moving in the slag.'],['raven','Something made from a hundred crowns. It never had a name. It only has orders.']],
 arenas:[{x0:113,x1:148,top:3,bot:20,gates:[[113,16,4]],boss:'colossus',bossAt:[134,19],shard:[130,19],card:['THE CROWNFORGED','A Hundred Kings, Melted Into One'],
  intro:[['N','The slag heaves. A hundred melted crowns rise and lock together into a single, burning shape.'],['raven','Vael, it\'s still hot inside! Don\'t let it pin you to a wall!']],
  outro:[['N','The Crownforged collapses into cooling iron. In the slag, one crown still glows.'],['hero','Rest, all of you. You were kings once.']]}],
 after:[['hero','Sable. You flew ahead of me in the foundry. Straight through the fire. You didn\'t burn.'],['raven','Lucky feathers.'],['hero','Ravens aren\'t that lucky.']]},

{num:'V',title:'THE HOLLOW CHOIR',sub:'Where the taken wait in rows, and sing',theme:'choir',music:'choir',w:140,h:30,
 build(m){m.fill(2,19,4,1,'=');m.fill(6,19,7,1,'#');m.fill(6,14,7,1,'#');m.fill(12,15,1,4,'#');m.fill(6,15,1,4,'G');m.set(9,18,'H');m.fill(0,0,2,30,'#');m.fill(138,0,2,30,'#');m.fill(2,24,136,6,'#');m.fill(2,0,136,2,'#');m.set(4,23,'S');m.set(7,23,'C');m.set(16,23,'a');m.set(22,23,'e');m.set(12,23,'r');
  m.fill(28,2,29,12,'#');for(let y=20;y<24;y++){m.set(28,y,'|');m.set(56,y,'|')}m.fill(33,20,5,1,'=');m.fill(47,20,5,1,'=');m.fill(40,17,5,1,'=');
  m.set(58,23,'r');m.fill(61,20,6,1,'=');m.fill(70,16,6,2,'#');m.set(72,15,'b');m.fill(63,12,6,1,'=');m.set(66,8,'w');m.fill(76,10,8,1,'=');
  m.fill(84,10,54,14,'#');m.set(88,9,'C');for(let y=6;y<10;y++){m.set(92,y,'|');m.set(126,y,'|')}m.fill(100,6,5,1,'=');m.fill(114,6,5,1,'=');
  m.set(129,9,'r');m.set(131,9,'*');m.set(135,9,'>');
  for(const [x,y] of [[10,20],[24,20],[60,20],[78,6],[86,6],[130,6]])m.set(x,y,'t')},
 hints:[[34,15.2,'WHEN THE DOORS SEAL, SURVIVE EVERY WAVE']],
 lore:['WE WERE A CITY OF NINE THOUSAND. NOW WE ARE ONE VOICE. IT IS NOT AS LONELY AS YOU WOULD THINK. IT IS LONELIER.',
  'THE REGENT CAME HERE ONCE AND LISTENED FOR HOURS. HE WAS LISTENING FOR ONE VOICE. IT WAS NOT HERE. IT HAS NEVER BEEN HERE.'],
 intro:[['N','In the Hollow Choir, the souls fed to the Veil wait in rows, singing a song with no words.'],['guard','Don\'t look at them. If they see you looking, they remember they were people.'],
  ['hero','Every one of them is here because I said no to a child.'],['raven','No. Every one of them is here because a grown man said yes to his grief. Don\'t steal his sins, Vael. They\'re the only thing he has left.']],
 arenas:[{x0:28,x1:56,top:14,bot:24,gates:[[28,20,4],[56,20,4]],label:'THE CHOIR\'S GUARD SEALS THE DOORS',waves:[[['a',34,23],['a',50,23]],[['b',42,16],['e',46,23],['a',36,23]],[['d',32,23],['d',52,23],['w',42,15]]]},
  {x0:92,x1:126,top:2,bot:10,gates:[[92,6,4],[126,6,4]],label:'THE REGENT\'S CHOSEN BAR THE WAY',waves:[[['e',100,9],['a',118,9]],[['c',110,9],['b',102,5]],[['w',105,4],['w',115,4],['d',96,9],['a',122,9]]]}],
 after:[['hero','Six shards. Only the seventh remains. He wears it.'],['raven','Vael... if this goes badly, I need you to know something.'],['hero','Tell me after.'],['raven','...After, then.']]},

{num:'VI',title:'THE REGENT\'S SPIRE',sub:'Where death\'s door hangs open in the sky',theme:'spire',music:'spire',w:72,h:44,
 build(m){m.fill(0,0,3,44,'#');m.fill(69,0,3,44,'#');m.fill(3,40,66,4,'#');m.fill(3,0,66,2,'#');m.set(6,39,'S');m.set(10,39,'C');m.set(13,39,'r');
  m.fill(16,36,6,1,'=');m.fill(25,32,6,2,'#');m.set(27,31,'a');m.fill(32,39,20,1,'^');m.fill(35,28,6,1,'=');m.fill(43,26,3,1,'F');m.fill(49,24,6,2,'#');m.set(51,23,'e');
  m.fill(58,20,7,1,'=');m.set(62,19,'r');m.fill(3,16,54,2,'#');m.fill(58,16,9,1,'=');m.set(63,15,'C');for(let y=12;y<16;y++)m.set(56,y,'|');
  for(const [x,y] of [[8,36],[20,30],[33,24],[48,20],[60,12],[40,10],[24,10],[10,10]])m.set(x,y,'t')},
 hints:[],
 lore:['A CHILD\'S HANDWRITING, SCRATCHED INTO THE STONE: "CORVIN SAYS IF I GET BETTER WE CAN GO SEE THE SEA. I THINK HE IS MORE SCARED THAN ME."',
  'THE DOOR CANNOT BE CLOSED FROM THIS SIDE. SOMEONE MUST WALK THROUGH IT AND HOLD IT SHUT. NO ONE WHO HAS GONE THROUGH HAS EVER COME BACK.'],
 intro:[['N','At the top of the spire, death\'s door hangs open like a wound in the sky.'],['raven','He\'s up there, Vael. Whatever happens... I\'m glad you woke up.']],
 arenas:[{x0:3,x1:56,top:2,bot:16,gates:[[56,12,4]],boss:'corvin',bossAt:[16,15],final:1,card:['REGENT CORVIN','The Boy Who Was Told No'],
  intro:[['king','Father. Three hundred years too late, but you came.'],['hero','Close the door, Corvin. The dead are clawing through.'],['king','LET them! Let every mother hold her child again. Let my sister have her morning!'],
   ['king','I have her voice in a jar. It says my name. All night long, it says my name.'],['hero','That is an echo wearing her voice.'],['king','Then you\'ll die calling her a liar.']],
  p2talk:[['king','You will not take her from me TWICE!'],['raven','He\'s torn the door wider! Vael, his shadow is too strong to wear. Break him... but please. Don\'t kill my brother.'],['hero','...Your brother?']],
  p2card:['CORVIN, THE HOLLOW CROWN','All Seven Shards, and Nothing Left'],
  outro:[['N','The Regent falls. Behind the throne, death\'s door yawns wide... and it is hungry.'],['king','The jar... it\'s empty. It was always empty.'],['raven','Because I was never in it, Corvin.'],['king','...Wren?'],
   ['raven','I flew back to you the night I died. You were too busy screaming at the sky to hear a bird.'],['king','Three hundred years. All those people. Gods, what have I done?'],
   ['hero','What I taught you to do. You chose a rule over a living heart. So did I.'],['N','The door groans. It will not close unless a soul of great power holds it from the other side.'],
   ['king','Then let it be me.'],['hero','No. A father should have gone first. I\'m three hundred years late already.'],['raven','Vael... you could stay. You only just woke up.'],
   ['hero','I slept for three hundred years. Tonight, at last, I was awake. Look after him, Wren.'],['N','The Archmage walked into the dark with his staff held high, and the door shut behind him.'],
   ['N','At dawn, a man and a raven lit a single candle at the foot of the tower. It has never gone out.']]}],
 after:[]}];
