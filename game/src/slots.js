'use strict';
// ===== three save files: progress, extras and map memory are stored per slot =====
let SLOT=0;
const SLOTTED=['hollowveil-r','hollowveil-x','hollowveil-map'];
const rawGet=k=>{try{return Storage.prototype.__g.call(localStorage,k)}catch(e){return null}};
const rawSet=(k,v)=>{try{Storage.prototype.__s.call(localStorage,k,v)}catch(e){}};
const rawDel=k=>{try{Storage.prototype.__r.call(localStorage,k)}catch(e){}};
(function(){const S=Storage.prototype;if(S.__g)return;S.__g=S.getItem;S.__s=S.setItem;S.__r=S.removeItem;
 const map=k=>SLOTTED.includes(k)?k+'@'+SLOT:k;
 S.getItem=function(k){return S.__g.call(this,map(k))};S.setItem=function(k,v){return S.__s.call(this,map(k),v)};S.removeItem=function(k){return S.__r.call(this,map(k))};
 // a save from before slots existed becomes File 1
 try{if(S.__g.call(localStorage,'hollowveil-r')&&!S.__g.call(localStorage,'hollowveil-r@0'))for(const k of SLOTTED){const v=S.__g.call(localStorage,k);if(v!=null){S.__s.call(localStorage,k+'@0',v);S.__r.call(localStorage,k)}}}catch(e){}
 SLOT=clampSlot(+(rawGet('hollowveil-slot')||0))})();
function clampSlot(n){return n>=0&&n<3?n:0}
function slotInfo(n){let r=null,x=null;try{r=JSON.parse(rawGet('hollowveil-r@'+n))}catch(e){}try{x=JSON.parse(rawGet('hollowveil-x@'+n))}catch(e){}return r?{r,x:x||{}}:null}
function eraseSlot(n){for(const k of SLOTTED)rawDel(k+'@'+n)}
