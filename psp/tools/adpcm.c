/* IMA ADPCM encoder: raw s16 mono in -> 4-bit nibbles out (low nibble first). Stateless stream, initial predictor 0 / index 0. */
#include <stdio.h>
#include <stdlib.h>
static const int ST[89]={7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767};
static const int IT[16]={-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8};
int main(int c,char**v){FILE*f=fopen(v[1],"rb");fseek(f,0,2);long n=ftell(f)/2;fseek(f,0,0);short*s=malloc(n*2);fread(s,2,n,f);fclose(f);
 unsigned char*o=calloc((n+1)/2,1);int p=0,ix=0;
 for(long i=0;i<n;i++){int st=ST[ix],d=s[i]-p,code=0;if(d<0){code=8;d=-d;}int dq=st>>3;
  if(d>=st){code|=4;d-=st;dq+=st;}st>>=1;if(d>=st){code|=2;d-=st;dq+=st;}st>>=1;if(d>=st){code|=1;dq+=st;}
  p+=(code&8)?-dq:dq;if(p>32767)p=32767;if(p<-32768)p=-32768;ix+=IT[code];if(ix<0)ix=0;if(ix>88)ix=88;
  if(i&1)o[i>>1]|=code<<4;else o[i>>1]=code;}
 f=fopen(v[2],"wb");fwrite(o,1,(n+1)/2,f);fclose(f);printf("%ld\n",n);return 0;}
