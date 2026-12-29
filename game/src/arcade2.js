// ===== Infinite Arcade, the hard way =====
// You have SPARKS instead of hearts: you start a run with 3 and can heal up to 5 (one comes back each stretch,
// and mending or items work as usual). There are no second chances: if your sparks run out, or spikes, a pit or
// anything else takes you, the run is over. Each stretch brings more foes than before.
const ARC_SPARK_MAX=5,ARC_SPARK_START=3;
{const _as=arcStart;arcStart=function(){_as();if(ARCS){ARCS.lives=1;ARCS.fresh=1}}}
function arcSparks(){for(const P of (MP()?PL.filter(p=>p.ent):[CUR]))withP(P,()=>{if(!me)return;me.maxHp=ARC_SPARK_MAX;if(ARCS.fresh)me.hp=ARC_SPARK_START;me.hp=Math.min(me.hp,ARC_SPARK_MAX)});ARCS.fresh=0}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(!CD||CD.mode!='arcade'||!ARCS)return;arcSparks();
 // more foes: a few more on every stretch, tougher kinds as the run goes on
 const R=CD.route||[],n=Math.min(12,3+Math.floor(ARCS.seg*1.2)),kinds=['a','d','b','w',...(ARCS.seg>=2?['e','k','c']:[]),...(ARCS.seg>=4?['y','z','n']:[]),...(ARCS.seg>=6?['q']:[])];
 for(let j=0;j<n&&R.length>8;j++){const p=R[4+Math.floor((R.length-8)*(j+.5)/n)],kd=kinds[Math.floor(rnd(ARCS.seed+ARCS.seg*13+j*3.1)*kinds.length)];if(p)spawnFoe(kd,p[0]*T+8,(p[1]+(kd=='w'||kd=='y'?-3:0))*T+16)}}}
// spikes, pits and every other hazard end the run at once
{const _hz=hazardHit;hazardHit=function(e){if(CD&&CD.mode=='arcade'&&ARCS&&!ARCS.over&&e!==host&&!MOD.god){me.hp=0;burst(me.x,me.y,'#ff5a7a',26,2.4,34,0,true);sfx('hurt');arcEnd();return}_hz(e)}}
// and so does losing your last spark (no lives to fall back on)
{const _rs=respawnAtShrine;respawnAtShrine=function(){if(CD&&CD.mode=='arcade'&&ARCS){arcEnd();return}_rs()}}
// never more than five sparks
{const _pu=playerUpdate;playerUpdate=function(k){_pu(k);if(CD&&CD.mode=='arcade'&&me&&me.maxHp!=ARC_SPARK_MAX){me.maxHp=ARC_SPARK_MAX;me.hp=Math.min(me.hp,ARC_SPARK_MAX)}}}
