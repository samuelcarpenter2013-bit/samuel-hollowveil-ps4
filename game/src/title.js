// ---------------- title screen ----------------
const MENUDESC={cont:'',new:'Begin the tale again. Your old save will be replaced.',chap:'Replay any chapter you have reached.',bonus:'Play the side areas and trials you have opened on the road.',ctrl:'See every button and key.',opt:'Music, sound and screen shake.',set:'Music, sound, screen shake, and remap every button.',files:'Choose a save file. Friends can join on the next screen.',mpfiles:'Up to four players on one screen. Choose a save file to share.',back:'Return to the main menu.'};
const SUBHEAD={chap:'CHAPTERS',bonus:'SIDE AREAS',opt:'OPTIONS'};
function drawTitleScreen(){drawTitleBG();const t=tick;
 if((t%520)<5||((t+170)%730)<3)R(0,0,VW,VH,'rgba(255,220,230,.13)');
 for(let i=0;i<7;i++){const x=((i*90+t*(.12+i*.03))%(VW+160))-80,y=126+i*8;g.globalAlpha=.09;g.fillStyle='#e8b0c0';g.beginPath();g.ellipse(x,y,70,7,0,0,7);g.fill()}g.globalAlpha=1;
 const sh=g.createLinearGradient(0,0,210,0);sh.addColorStop(0,'rgba(4,2,8,.88)');sh.addColorStop(.7,'rgba(4,2,8,.4)');sh.addColorStop(1,'rgba(4,2,8,0)');g.fillStyle=sh;g.fillRect(0,0,210,VH);
 const vg=g.createRadialGradient(VW/2,VH/2,80,VW/2,VH/2,220);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=vg;g.fillRect(0,0,VW,VH);
 drawLogo(40);
 if(sub=='press'){g.globalAlpha=.55+.45*Math.sin(t/14);serif(padOn?'PRESS ANY BUTTON':'PRESS ANY KEY',104,120,8,'#fff7ea');g.globalAlpha=1;
  serif('A tale of a buried archmage and the son he turned away',104,134,5.6,'#c9b9b0','center',true)}
 else if(sub=='ctrl'){drawControls();return}
 else if(sub=='files'){drawFiles();return}
 else if(sub=='set'){R(0,0,VW,VH,'rgba(4,2,8,.6)');serif('SETTINGS',VW/2,18,10,'#fff7ea');drawSettings(30);return}
 else{const items=menuItems(),y0=SUBHEAD[sub]?86:80;if(SUBHEAD[sub])txt(SUBHEAD[sub],34,76,'#e8c87a','left',4.2);
  // long lists scroll: a window of rows that follows the highlight, with arrows when there is more
  const NV=Math.min(items.length,SUBHEAD[sub]?6:7),off=clamp(menuSel-Math.floor(NV/2),0,items.length-NV);
  if(off>0){g.fillStyle='#ffd27a';const b=Math.sin(t/10)*.8;g.beginPath();g.moveTo(110,y0-13-b);g.lineTo(114,y0-9-b);g.lineTo(106,y0-9-b);g.fill()}
  if(off+NV<items.length){g.fillStyle='#ffd27a';const b=Math.sin(t/10)*.8,yb=y0+NV*12.5-6;g.beginPath();g.moveTo(110,yb+4+b);g.lineTo(114,yb+b);g.lineTo(106,yb+b);g.fill()}
  if(items.length>NV)txt((menuSel+1)+' / '+items.length,196,y0-11,'#8a7a90','right',3.4);
  items.forEach(([l,id],i)=>{if(i<off||i>=off+NV)return;const y=y0+(i-off)*12.5,on=i==menuSel;
   if(on){const sg=g.createLinearGradient(26,0,196,0);sg.addColorStop(0,'rgba(192,40,74,.8)');sg.addColorStop(1,'rgba(122,26,160,0)');g.fillStyle=sg;g.fillRect(26,y-8.5,170,12);R(26,y-8.5,1.5,12,'#ffd27a');
    g.fillStyle='#ffd27a';g.beginPath();const b=Math.sin(t/8)*.8;g.moveTo(34+b,y-5.5);g.lineTo(37+b,y-2.5);g.lineTo(34+b,y+.5);g.lineTo(31+b,y-2.5);g.fill()}
   serif(l,42,y,on?8.5:7.2,on?'#ffffff':'#b8a8b0','left')});
  const it=items[menuSel],s=loadSave();let d=MENUDESC[it&&it[1]]||'';
  if(it&&it[1]=='cont'&&s)d='Chapter '+CHAPTERS[s.ch].num+'  ·  '+CHAPTERS[s.ch].title.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  if(it&&/^ch\d/.test(it[1]))d=CHAPTERS[+it[1].slice(2)].sub;if(it&&/^b\d/.test(it[1])){const c=CHAPTERS[+it[1].slice(1)];d=c.sub+(CX.bonus.includes(+it[1].slice(1))?'  ·  cleared':'')}
  serif(d,34,y0+NV*12.5+4+(off+NV<items.length?3:0),5.8,'#c9b9b0','left',true);
  if(sub=='main'&&s){s.ch=s.ch||0;const X=200,Y=136,W=112,Hh=30;R(X,Y,W,Hh,'rgba(6,3,10,.78)');R(X,Y,W,.6,'rgba(201,164,106,.6)');
   txt('FILE '+(SLOT+1)+'  ·  LAST PLAYED',X+5,Y+7,'#e8c87a','left',3.6);drawBadges(CX.tags,X+W-7,Y+6,.9);serif(CHAPTERS[s.ch].title,X+5,Y+16,6,'#fff7ea','left');
   wheelIds().forEach((id,i)=>{const has=CX.powers.includes(id),x=X+9+i*12,y=Y+24;g.globalAlpha=has?1:.25;sigil(id,x,y,.55,has?null:'#8a8098');g.globalAlpha=1});
   txt('◆ '+(5+CX.masks),X+60,Y+26,'#d8d4ee','left',3.6);txt(fmtTime(CX.stats.time),X+W-5,Y+26,'#a89cb8','right',3.4)}}
 const bg=g.createLinearGradient(0,VH-12,0,VH);bg.addColorStop(0,'rgba(4,2,8,0)');bg.addColorStop(.5,'rgba(4,2,8,.85)');g.fillStyle=bg;g.fillRect(0,VH-12,VW,12);
 txt(sub=='press'?'':padOn?'↑↓ SELECT   ✕ CONFIRM   ○ BACK':'↑↓ SELECT   ENTER CONFIRM   ESC BACK',8,VH-3,'#9a90a8','left',3.6);txt(typeof VER_LABEL=='string'?VER_LABEL:'v2.3',VW-8,VH-3,'#6a6078','right',3.4)}
