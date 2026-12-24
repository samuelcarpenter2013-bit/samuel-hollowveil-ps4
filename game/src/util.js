'use strict';
// ===== shared helpers =====
// UI is laid out on a 320x180 grid; the world is seen through a wider 480x270 window.
// VW/VH name whichever space is being drawn or simulated right now.
let VW=320,VH=180,WZ=1;const SC=6,T=16,UVW=320,UVH=180,WVW=480,WVH=270;
const CONSOLE=typeof navigator!='undefined'&&navigator.platform=='PS4';
function worldMode(){VW=WVW;VH=WVH}function uiMode(){VW=UVW;VH=UVH}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,sgn=v=>v>0?1:v<0?-1:0;
function rnd(n){const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
const hex2=h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];
const rgb=(r,g,b)=>'#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const mix=(a,b,k)=>{const A=hex2(a),B=hex2(b);return rgb(A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k)};
const dirv=a=>[Math.sin(a),-Math.cos(a)];
