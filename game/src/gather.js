// ===== multiplayer: everyone is pulled into a fight when its doors seal =====
// When a boss fight (or a sealed wave arena) starts, every other player is drawn to whoever started it, in a
// little row beside them inside the arena, with a flash, on one screen or split. Players who were possessing a
// foe are pulled out of it first. A player who was down comes back with one mask so they can fight.
function gatherPlayers(a){if(!MP()||!a)return;const lead=bodyOf(CUR)||me;if(!lead)return;const [L,Rr]=arenaBounds(a),side=lead.x<(L+Rr)/2?1:-1;let k=0;
 for(const P of PL){if(P===CUR||!P.ent)continue;k++;
  withP(P,()=>{if(host){try{release()}catch(e){}}
   const x=clamp(lead.x+side*k*16,L+12,Rr-12),y=lead.y+lead.hh-me.hh;burst(me.x,me.y,'#c9a0ff',14,1.6,24,0,true);
   Object.assign(me,{x,y,vx:0,vy:0,inv:Math.max(me.inv||0,60)});me.safe={x,y};if(P.down){P.down=0;me.hp=Math.max(me.hp,1)}
   veil=0;burst(x,y,'#e0c8ff',18,1.8,28,0,true)});
  if(P.cam&&typeof camFor=='function')camFor(P,true)}
 if(k){sfx('tele');say(k==1?'YOUR FRIEND IS DRAWN IN':'YOUR FRIENDS ARE DRAWN IN',90)}}
{const _sa=startArena;startArena=function(a){_sa(a);try{gatherPlayers(a)}catch(e){console.error(e)}}}
