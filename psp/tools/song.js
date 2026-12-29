let L=0,P0=null;
__testFrame=f=>{if(f==2){try{OPT.amb=0;OPT.sfx=0}catch(e){}}
 if(f==30){P0=playSong;songName='';P0(SONG_NAME);playSong=()=>{};const S=SONGS[SONG_NAME];L=S.len*4*(60/S.bpm/4);console.log('@@LOOP '+L.toFixed(4)+' START '+(AC.currentTime).toFixed(4)+' AC '+(AC&&AC.state));}
 if(L&&f>30+Math.ceil((2*L+2)*60))N.quit()};
