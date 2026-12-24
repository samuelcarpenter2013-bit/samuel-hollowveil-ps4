// ===== the mod menu, brought up to date with everything new =====
Object.assign(MOD,{items:0,charges:0,crit:0,blind:0,glim:0});
MODITEMS.splice(MODITEMS.findIndex(m=>m[0]=='act:heal'),0,
 ['items','INFINITE ITEMS','Your bag holds one of every item, and none ever run out.'],
 ['charges','INFINITE SPECIALS','The three ○ charges never run out.'],
 ['crit','ALWAYS CRIT','Every hit lands as a critical hit.'],
 ['blind','BLIND VEIL SEERS','Veil Seers can never see through your veil.'],
 ['glim','ENDLESS GLIMMER','Glimmer never runs low: buy whatever you like.']);
MODITEMS.splice(MODITEMS.findIndex(m=>m[0]=='act:reset'),0,
 ['act:unlockall','UNLOCK EVERYTHING','Every chapter, trial, side area, form and Beyond the Door.'],
 ['act:maxout','MAX OUT THE GAME','Everything unlocked, every upgrade and heart, a full bag, and all the glimmer.'],
 ['act:glimmer','+1000 GLIMMER','A heavy purse, from nowhere.'],
 ['act:fillbag','FILL THE BAG','Every slot full: five of each item.'],
 ['act:restock','RESTOCK THE SPECIALS','Every shop\'s SPECIALS tab can be bought from again now.'],
 ['act:home','GO TO THE HOME ISLAND','Straight home, from anywhere.']);
function unlockAll(){CX.powers=[...ALLFORMS];CX.ended=true;CX.beyond=true;const s=loadSave()||{ch:curMain(),shrine:-1,lit:[],cleared:[],shard:false};s.top=MAINN-1;try{localStorage.setItem('hollowveil-r',JSON.stringify(s))}catch(e){}saveX()}
{const _ma=modAct;modAct=function(id){const a=id.slice(4);cxHome();
 if(a=='unlockall'){unlockAll();modMsg='EVERYTHING IS OPEN'}
 else if(a=='maxout'){unlockAll();CX.masks=10;CX.up.mask=5;CX.up.edge=2;CX.up.soles=2;CX.glim=Math.max(CX.glim,99999);
  for(let b=BONUS0;b<CHAPTERS.length;b++){const c=CHAPTERS[b];if((c.bonus||c.side)&&!CX.bonus.includes(b))CX.bonus.push(b)}
  CX.bag=ITEM_IDS.slice(0,CX.bagN).map(id=>({id,n:STACK}));while(CX.bag.length<CX.bagN)CX.bag.push({id:ITEM_IDS[CX.bag.length%ITEM_IDS.length],n:STACK});
  if(me){me.maxHp=5+CX.masks;me.hp=me.maxHp;me.mana=99;me.spc=3}CX.rangeBest=Math.max(CX.rangeBest||0,99);saveX();modMsg='THE GAME IS MAXED OUT'}
 else if(a=='glimmer'){glimAdd(1000);saveX();modMsg='+1000 GLIMMER'}
 else if(a=='fillbag'){CX.bag=CX.bag.map((q,i)=>({id:ITEM_IDS[i%ITEM_IDS.length],n:STACK}));saveX();modMsg='THE BAG IS FULL'}
 else if(a=='restock'){CX.rot={};saveX();modMsg='THE SPECIALS ARE BACK'}
 else if(a=='home'){state='play';homeStart();modMsg='GOING HOME'}
 else return _ma(id);modMsgT=90}}
// what the new toggles do
{const _pu=playerUpdate;playerUpdate=function(k){_pu(k);if(!me)return;if(MOD.charges){me.spc=3;me.spt=0}if(MOD.glim&&CX&&CX.glim<9999)CX.glim=9999}}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(MOD.crit&&f&&f!==host&&!(f.spawnT>0)&&!src.critDone){CRITS.push({x:f.x,y:f.y-(f.hh||10)-6,t:40});n*=2;src=Object.assign({},src,{critDone:1})}return _hf(f,n,fromX,src)}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src={}){if(MOD.crit&&boss&&!boss.dead&&!boss.intro){CRITS.push({x:boss.x,y:boss.y-boss.hh-6,t:40});n*=2}return _hb(n,fromX,src)}}
{const _up=update;update=function(k){if(MOD.blind)for(const f of foes)if(f.var=='v')f.see=0;_up(k);if(MOD.blind)for(const f of foes)if(f.var=='v')f.see=0}}
