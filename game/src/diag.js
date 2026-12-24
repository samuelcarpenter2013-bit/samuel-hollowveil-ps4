// ===== freeze diagnostics (console) =====
// Tells the engine what the game is doing, so the console's freeze report can show it. Costs almost nothing.
if(typeof N!='undefined'&&N.mark){const M=N.mark;
 const wrap=(name,label)=>{const f=globalThis[name];if(typeof f!='function')return;globalThis[name]=function(...a){M(label(a));const r=f.apply(this,a);return r}};
 {const _s=step;step=function(k){M('STEP '+state+' '+sub);_s(k);M('AFTER STEP '+state+' '+sub)}}
 {const _r=render;render=function(){M('DRAW '+state+' '+sub);_r();M('AFTER DRAW '+state+' '+sub)}}
 wrap('loadChapter',a=>'LOAD CHAPTER '+a[0]);wrap('bgLayers',a=>'BUILD BACKGROUND '+a[0]);wrap('playSong',a=>'MUSIC '+a[0]);
 wrap('buildStatic',a=>'BUILD LEVEL ART');wrap('panoBuild',a=>'BUILD MENU PANORAMA '+(PANO?PANO.i:0));wrap('save',a=>'SAVING');wrap('saveX',a=>'SAVING EXTRAS');
 wrap('audioInit',a=>'STARTING AUDIO');wrap('startChapter',a=>'START CHAPTER '+a[0]);wrap('csOpen',a=>'CHARACTER SELECT')}
