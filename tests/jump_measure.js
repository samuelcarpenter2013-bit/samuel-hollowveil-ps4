const out=[];let ph=0,y0=0,x0=0,minY=1e9,maxX=0,f0=0;
__testFrame=f=>{const p=N.pads;for(let i=0;i<18;i++)p[1+i]=0;p[0]=1;
 if(f==5){loadChapter(0);state='play';me.x=6*16;me.y=19*16+6.5}
 if(f<40)return;
 // test 1: single jump held, f 40..100
 if(f==40){y0=me.y;minY=1e9}
 if(f>=40&&f<100){p[1]=1;minY=Math.min(minY,me.y)}
 if(f==100){out.push('single held rise px='+(y0-minY).toFixed(1)+' tiles='+((y0-minY)/16).toFixed(2))}
 if(f==130){y0=me.y;minY=1e9}
 if(f>=130&&f<200){p[1]=(f<150||(f>=152&&f<175))?1:0;minY=Math.min(minY,me.y)}
 if(f==200){out.push('double rise tiles='+((y0-minY)/16).toFixed(2))}
 // horizontal: run+jump from ground, measure distance until landing back at same height
 if(f==230){me.x=3*16;y0=me.y;x0=me.x}
 if(f>=230&&f<330){p[16]=1;if(f>=250&&f<270)p[1]=1; if(f>=250&&f<330&&me.on&&f>262&&!maxX){maxX=me.x-x0}}
 if(f==330){out.push('run-jump landing dx tiles~'+(maxX/16).toFixed(2)+' speed vx='+me.vx.toFixed(2));console.log(out.join('\n'));N.quit()}
};
