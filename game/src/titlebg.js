// ===== the title screen: a slow pan across the far horizons of every land =====
// Each region's own sky and distant layers are cut into a slice, and the slices are blended edge to edge
// into one long panorama that drifts past behind the menu, with a near ridge, drifting mist, embers,
// birds and the odd flicker of lightning on top. The lands beyond the door join once they are open.
const PANO_LANDS=[['crypt','THE SEALED CRYPT'],['stair','THE RAVEN STAIR'],['bell','THE DROWNED BELLWORKS'],['mines','THE HOLLOW MINES'],
 ['foundry','THE IRON FOUNDRY'],['marsh','THE WEEPING MARSH'],['choir','THE HOLLOW CHOIR'],['frost','THE FROSTFALL PEAKS'],['library','THE SUNKEN LIBRARY'],['spire','THE SPIRE']];
const PANO_BEYOND=[['shore','THE PALE SHORE'],['names','THE ORCHARD OF NAMES'],['lastdoor','THE LAST DOOR']];
const PSL=150,POV=60,PPX=Math.min(SC,3);// slice step, blend overlap (in screen units), pixels per unit
let PANO=null;
function panoLands(){return typeof beyondOpen=='function'&&beyondOpen()?PANO_LANDS.concat(PANO_BEYOND):PANO_LANDS}
// built one land per frame so the menu never stalls; the panorama only appears once it is whole
function panoBuild(){const lands=panoLands();
 if(!PANO||PANO.n!=lands.length){const W=(lands.length*PSL+POV)*PPX,H=180*PPX,[b,bx]=cv(W,H),[f,fx]=cv(W,H);PANO={n:lands.length,lands,i:0,back:b,bx,front:f,fx,ready:false,len:lands.length*PSL}}
 const P=PANO;if(P.ready)return P;
 const i=P.i,name=lands[i%lands.length][0],L=bgLayers(name),sw=PSL+POV,[tb,tbx]=cv(sw*PPX,180*PPX),[tf,tfx]=cv(sw*PPX,180*PPX),src=L[0].width/320;
 // the slice: 60..270 of the land's own loop (its moon and landmarks sit there)
 const cut=(dst,layer)=>dst.drawImage(layer,60*src,0,sw*src,180*src,0,0,sw*PPX,180*PPX);
 cut(tbx,L[0]);cut(tbx,L[1]);cut(tfx,L[2]);
 for(const x of [tbx,tfx]){x.globalCompositeOperation='destination-in';const gr=x.createLinearGradient(0,0,sw*PPX,0);
  gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(POV/sw,'rgba(0,0,0,1)');gr.addColorStop(1-POV/sw*.02,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,1)');
  x.fillStyle=gr;x.fillRect(0,0,sw*PPX,180*PPX)}
 P.bx.drawImage(tb,i*PSL*PPX,0);P.fx.drawImage(tf,i*PSL*PPX,0);
 P.i++;if(P.i>lands.length){P.ready=true;for(const q in ART)if(/^(bg|shaft|mist)/.test(q))delete ART[q]}
 return P}
// the near ridge: our own dark silhouette, tiling every 320 units
function panoRidge(){if(ART.panoRidge)return ART.panoRidge;const [c,x]=cv(320*PPX,60*PPX);x.scale(PPX,PPX);x.fillStyle='#050208';x.beginPath();x.moveTo(0,60);
 for(let X=0;X<=320;X+=4){const y=26+Math.sin(X/31)*7+Math.sin(X/11+1)*3+Math.sin(X/53*Math.PI*2/6.04)*5;x.lineTo(X,y)}x.lineTo(320,60);x.fill();
 for(let k=0;k<14;k++){const X=rnd(k*3.3)*320,h=8+rnd(k*5.1)*14;x.fillRect(X,22-h+12,1.2,h+10);x.beginPath();x.moveTo(X-5,24-h+12);x.lineTo(X+.6,14-h+12);x.lineTo(X+6,24-h+12);x.fill()}
 for(let k=0;k<60;k++){const X=rnd(k*7.7)*320;x.fillRect(X,28+Math.sin(X/31)*7+Math.sin(X/11+1)*3-2-rnd(k)*3,.5,4)}
 return ART.panoRidge=c}
const _oldTitleBG=drawTitleBG;
drawTitleBG=function(){const P=panoBuild();if(!P.ready){R(0,0,VW,VH,'#040208');const k=P.i/(P.n+1);glow(VW/2,VH/2,120,'#3a1030',.6*k);return}
 const t=tick,L=P.len,off=(t*.12)%L,sway=Math.sin(t/300)*10;
 const strip=(img,o)=>{for(const base of [-o,-o+L]){if(base>VW||base+L+POV<0)continue;g.drawImage(img,Math.round(base*PPX)/PPX,0,L+POV,180)}};
 strip(P.back,off);
 // mist drifting across the lands
 g.save();g.globalCompositeOperation='lighter';for(let i=0;i<6;i++){const x=((i*90-t*.25*(1+i%3*.4))%(VW+160)+VW+160)%(VW+160)-80;glow(x,112+i%3*16,70,'#8a7aa8',.07)}g.restore();
 strip(P.front,(off+sway*.4+L)%L);
 // lightning, now and then, somewhere far off
 const lt=t%540;if(lt<14&&(Math.floor(t/540)%2==0)){const a=lt<3||(lt>6&&lt<9)?.25:.06;R(0,0,VW,VH,`rgba(220,210,255,${a})`)}
 // birds crossing high up
 for(let i=0;i<3;i++){const cyc=1400,p=((t+i*470)%cyc)/cyc,x=VW+20-p*(VW+60),y=34+i*9+Math.sin(p*20+i)*3,fl=Math.sin(t/6+i*2)>0?1.6:-.4;
  g.strokeStyle='rgba(10,5,15,.8)';g.lineWidth=.6;g.beginPath();g.moveTo(x-3,y-fl);g.lineTo(x,y);g.lineTo(x+3,y-fl);g.stroke()}
 // the near ridge, moving faster than the lands
 const rg=panoRidge(),ro=(t*.4)%320;for(const b of [-ro,-ro+320,-ro+640])g.drawImage(rg,b,VH-48,320,60);
 // embers on the wind
 for(let i=0;i<34;i++){const sp=.15+rnd(i*2.9)*.4,x=((rnd(i*8.3)*VW*1.4-t*sp*.6)%(VW+20)+VW+20)%(VW+20)-10,y=VH-((t*sp*.5+rnd(i)*200)%(VH+10)),a=.2+rnd(i*4.4)*.45;
  g.fillStyle=i%4?`rgba(255,170,130,${a})`:`rgba(190,160,255,${a})`;g.fillRect(x,y,.7,.7)}
 // darker on the left where the menu sits, and round the edges
 const gr=g.createLinearGradient(0,0,VW,0);gr.addColorStop(0,'rgba(3,1,6,.82)');gr.addColorStop(.42,'rgba(3,1,6,.5)');gr.addColorStop(.7,'rgba(3,1,6,0)');g.fillStyle=gr;g.fillRect(0,0,VW,VH);
 const gv=g.createLinearGradient(0,0,0,VH);gv.addColorStop(0,'rgba(0,0,0,.55)');gv.addColorStop(.25,'rgba(0,0,0,0)');gv.addColorStop(.8,'rgba(0,0,0,0)');gv.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=gv;g.fillRect(0,0,VW,VH);
 // the name of the land passing the middle, on the right
 const mid=(off+VW*.72)%L,li=Math.floor(mid/PSL)%P.n,lk=(mid%PSL)/PSL,la=Math.min(1,Math.min(lk,1-lk)*5)*.75;
 if(state=='title'){g.globalAlpha=la;serif(P.lands[li][1],VW-10,14,6.5,'#d8c8c0','right',true);g.globalAlpha=1}}
