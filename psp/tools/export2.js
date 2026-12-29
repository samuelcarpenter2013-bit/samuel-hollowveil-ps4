const OUT='/tmp/px/out2/';const M={fonts:{},themes:[]};
__testFrame=f=>{if(f!=3)return;try{
 const SAVE_CD=CD,SAVE_TH=TH;
 for(const th in THEMES){CD={theme:th};TH=THEMES[th];M.themes.push(th);for(let v=0;v<9;v++)N.shotCtx(stoneTex(v).getContext('2d'),OUT+'stone_'+th+'_'+v+'.png')}
 CD=SAVE_CD;TH=SAVE_TH;
 // fonts: printable ASCII plus a few symbols, white glyphs on a grid
 const chars='◀▶▲▼ !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~·—✦◈◇←→↑↓○✕□△';
 const fonts=[['pix9',"9px 'Silkscreen'",9],['pix13',"13px 'Silkscreen'",13],['ser14',"600 14px 'Cormorant Garamond'",14],['ser22',"600 22px 'Cormorant Garamond'",22],['seri14',"italic 600 14px 'Cormorant Garamond'",14]];
 for(const [id,font,sz] of fonts){const cell=Math.ceil(sz*1.7),cols=Math.floor(512/cell),rows=Math.ceil([...chars].length/cols);const [c,x]=cv(cols*cell,rows*cell);x.font=font;x.textAlign='left';x.textBaseline='alphabetic';x.fillStyle='#ffffff';
  const adv=[];[...chars].forEach((ch,i)=>{const cx=(i%cols)*cell,cy=Math.floor(i/cols)*cell;x.fillText(ch,cx+2,cy+Math.round(sz*1.15));adv.push(x.measureText(ch).width)});
  N.shotCtx(x,OUT+'font_'+id+'.png');M.fonts[id]={cell,cols,base:Math.round(sz*1.15),size:sz,chars,adv}}
 // form sigils
 for(const id of ALLFORMS){const [c,x]=cv(48,48);const G0=g;g=x;g.save();g.translate(24,24);g.scale(2.6,2.6);sigil(id,0,0);g.restore();g=G0;N.shotCtx(x,OUT+'sigil_'+id+'.png')}
 M.forms={};for(const id of ALLFORMS)M.forms[id]=FORMS[id];
 console.log('@@JSON@@'+JSON.stringify(M));
}catch(e){console.log('EXPORT2 FAIL',e,e.stack)}N.quit()};
