// Headless smoke test: boots to the title, starts a game with the controller, plays a little.
const B={X:0,SQ:2,OPT:9,RIGHT:15};let hold={};const press=(b,n=4)=>hold[b]=n;
const plan={60:()=>press(B.X),110:()=>press(B.X),160:()=>press(B.X),230:()=>press(B.X),260:()=>press(B.OPT),300:()=>press(B.X)};
for(let k=0;k<40;k++)plan[360+k*15]=()=>press(B.X);
plan[1000]=()=>{hold[B.RIGHT]=200};for(let k=0;k<6;k++)plan[1010+k*30]=()=>press(B.SQ);
plan[1250]=()=>{N.shot('smoke.png');
  const ok=['play','story','cut'].includes(state)&&typeof me=='object'&&me.hp>0;
  console.log('SMOKE '+(ok?'PASS':'FAIL')+' state='+state+' chapter='+(CD&&CD.title)+' nodes='+N.stats().audioNodes);N.quit()};
__testFrame=f=>{if(plan[f])plan[f]();const p=N.pads;for(let i=0;i<18;i++)p[1+i]=0;for(const k in hold)if(hold[k]>0){p[1+ +k]=1;hold[k]--}};
