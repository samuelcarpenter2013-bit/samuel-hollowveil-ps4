import subprocess,re,wave,numpy as np,os,sys
os.chdir('/home/claude/ps4/hvr-ps4')
songs=sys.argv[1:]
for s in songs:
    js=open('/tmp/px/song.js').read().replace('SONG_NAME',repr(s))
    open('/tmp/px/s_%s.js'%s,'w').write(js)
    if os.path.exists('hvr-save.json'): os.remove('hvr-save.json')
    out=subprocess.run(['./hvr-linux','--test','/tmp/px/s_%s.js'%s,'--save','/tmp/px/sv.json','--wav','/tmp/px/aud/raw_%s.wav'%s],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=900).stdout
    m=re.search(r'@@LOOP ([\d.]+) START ([\d.]+)',out)
    if not m: print('FAIL',s,out[-500:]);continue
    L,st=float(m.group(1)),float(m.group(2))
    w=wave.open('/tmp/px/aud/raw_%s.wav'%s);r=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).reshape(-1,2).astype(np.float32)
    seg=a[int((st+L)*r):int((st+2*L)*r)].mean(axis=1)
    n=int(len(seg)*22050/r);x=np.interp(np.linspace(0,len(seg)-1,n),np.arange(len(seg)),seg)
    np.clip(x,-32768,32767).astype('<i2').tofile('/tmp/px/aud/song_%s.raw'%s)
    os.remove('/tmp/px/aud/raw_%s.wav'%s)
    print(s,'loop %.1fs'%L,'rate',r,'peak',int(np.abs(x).max()))
