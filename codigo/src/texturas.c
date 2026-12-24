// Texturas repetibles en alta: roca tallada (normal + desgaste), copas de arboles y pasto
#include <stdio.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
static unsigned hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*1274126177u;n=(n^(n>>13))*1274126177u;n^=n>>16;n*=2246822519u;return n^(n>>13);}
static float r1(int x,int y,int s){return (hs(x,y,s)&0xffffff)/16777215.f;}
static int md(int a,int p){a%=p;return a<0?a+p:a;}
static float vn(float x,float y,int p,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);int i1=md(i+1,p),j1=md(j+1,p);i=md(i,p);j=md(j,p);float u=r1(i,j,s)+(r1(i1,j,s)-r1(i,j,s))*a,v=r1(i,j1,s)+(r1(i1,j1,s)-r1(i,j1,s))*a;return u+(v-u)*b;}
static float fb(float u,float v,int p,int o,int s){float t=0,a=.5,n=0;for(int i=0;i<o;i++){t+=a*vn(u*p,v*p,p,s+i);n+=a;a*=.5;p*=2;}return t/n;}
static float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
// planos tallados: el maximo de muchas caras inclinadas da aristas vivas y superficies planas
static float talla(float u,float v,int p,int s,float tilt,float curv,float*ed){float x=u*p,y=v*p;int i=floorf(x),j=floorf(y);float b1=-9,b2=-9;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){int m=md(i+a,p),n=md(j+b,p);float dx=x-(i+a+r1(m,n,s)),dy=y-(j+b+r1(m,n,s+1));float q=.35f*r1(m,n,s+2)+tilt*(dx*(r1(m,n,s+3)*2-1)+dy*(r1(m,n,s+4)*2-1))-curv*(dx*dx+dy*dy);if(q>b1){b2=b1;b1=q;}else if(q>b2)b2=q;}*ed=b1-b2;return b1;}
static unsigned char q8(float x){x=x*255+.5f;return x<0?0:x>255?255:x;}
static void blur(float*a,float*t,int N,int r){for(int k=0;k<2;k++){for(int j=0;j<N;j++){double s=0;for(int i=-r;i<=r;i++)s+=a[j*N+md(i,N)];for(int i=0;i<N;i++){t[j*N+i]=s/(2*r+1);s+=a[j*N+md(i+r+1,N)]-a[j*N+md(i-r,N)];}}for(int i=0;i<N;i++){double s=0;for(int j=-r;j<=r;j++)s+=t[md(j,N)*N+i];for(int j=0;j<N;j++){a[j*N+i]=s/(2*r+1);s+=t[md(j+r+1,N)*N+i]-t[md(j-r,N)*N+i];}}}}
static void sale(const char*f,unsigned char*o,int N){FILE*F=fopen(f,"wb");fprintf(F,"P6\n%d %d\n255\n",N,N);fwrite(o,3,N*N,F);fclose(F);}
int main(){
 {int N=2048;float*H=malloc(4*N*N),*A=malloc(4*N*N),*B=malloc(4*N*N),*T=malloc(4*N*N),*C=malloc(4*N*N);unsigned char*o=malloc(N*N*3);
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){float u=(i+.5f)/N,v=(j+.5f)/N;float w1=fb(u,v,5,5,11)-.5f,w2=fb(u,v,5,5,31)-.5f,wu=u+w1*.10f,wv=v+w2*.10f,e1,e2,e3,e4,e5;
  float a=talla(wu,wv*1.f,5,100,.95f,.55f,&e1),b=-talla(wu+a*.012f,wv,12,200,.9f,.6f,&e2),c=talla(wu,wv+b*.006f,27,300,.9f,.6f,&e3),d=-talla(u+w1*.02f,v+w2*.02f,64,400,.9f,.6f,&e4),e=talla(u,v,150,500,.8f,.6f,&e5);
  float gr=fb(u,v,170,4,70),m1=ss(.44f,.60f,fb(u,v,6,3,130)),m2=ss(.40f,.62f,fb(u,v,11,3,140));
  float g1=1-ss(0,.045f,e1),g2=1-ss(0,.05f,e2);float h=a*.92f+b*.40f*(.5f+.5f*m2)+c*.215f*(.35f+.65f*m2)+d*.085f*(.3f+.7f*m1)+e*.024f+(gr-.5f)*.034f-g1*.10f*m1-g2*.035f*m2;H[j*N+i]=h;C[j*N+i]=fb(u,v,7,6,50);}
 memcpy(A,H,4*N*N);blur(A,T,N,5);memcpy(B,H,4*N*N);blur(B,T,N,26);
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){float dx=H[j*N+md(i+1,N)]-H[j*N+md(i-1,N)],dy=H[md(j+1,N)*N+i]-H[md(j-1,N)*N+i],k=105;dx*=-k;dy*=-k;float l=sqrtf(1+dx*dx+dy*dy);int q=j*N+i;float cv=(H[q]-A[q])*15.f+(H[q]-B[q])*2.6f;if(cv<0)cv*=1.25f;o[q*3]=q8(.5f+.5f*dx/l);o[q*3+1]=q8(.5f+.5f*dy/l);o[q*3+2]=q8(.50f+cv+(C[q]-.5f)*.34f);}
 sale("roca.ppm",o,N);free(H);free(A);free(B);free(T);free(C);free(o);}
 {int N=2048,P=34;unsigned char*o=malloc(N*N*3);for(int j=0;j<N;j++)for(int i=0;i<N;i++){float u=(i+.5f)/N*P,v=(j+.5f)/N*P;int a0=floorf(u),b0=floorf(v);float best=-1,L=0,to=0;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){int m=md(a0+a,P),n=md(b0+b,P);float cx=a0+a+r1(m,n,1),cy=b0+b+r1(m,n,2),R=.55f+.36f*r1(m,n,3),dx=(u-cx)/R,dy=(v-cy)/R,an=atan2f(dy,dx);int pin=r1(m,n,5)<.34f;float rr=sqrtf(dx*dx+dy*dy)*(1+.08f*sinf(an*(pin?11:7)+m*3.f));if(rr<1){float z=pin?(1-rr)*1.3f:sqrtf(1-rr*rr),hh=R*z+.6f*r1(m,n,4);if(hh>best){best=hh;float nx=dx,ny=dy,nz=pin?.7f:sqrtf(1-rr*rr);
   // racimos de hojas: bolitas dentro de cada copa
   float q=0;if(!pin){float e;q=talla(u/P,v/P,P*5,900+m%7,.2f,1.6f,&e);nx+=.0f;}else q=.12f*sinf(rr*22.f);
   L=(.13f+.80f*fmaxf(0,.62f*nx-.42f*ny+.60f*nz))*(.30f+.70f*ss(.05f,1.05f,best))*(.80f+(pin?1.f:.95f)*q);to=pin?.08f+.2f*r1(m,n,6):.42f+.58f*r1(m,n,6);}}}
  if(best<0){L=.02f;to=.15f;}int q=(j*N+i)*3;o[q]=q8(L);o[q+1]=q8(to);o[q+2]=q8(best<0?0:.3f+.5f*best);}sale("copas.ppm",o,N);free(o);}
 {int N=1024;float*L=malloc(4*N*N),*Z=malloc(4*N*N),*To=malloc(4*N*N);for(int i=0;i<N*N;i++){Z[i]=0;L[i]=.16f;To[i]=.4f;}
  for(int k=0;k<52000;k++){float x=r1(k,1,1)*N,y=r1(k,2,1)*N,an=r1(k,3,1)*6.283f,ln=9+17*r1(k,4,1),wd=1.1f+1.5f*r1(k,5,1),z0=.15f+.85f*k/52000.f,tn=r1(k,6,1),bu=(r1(k,7,1)-.5f)*1.1f;for(int s=0;s<ln*2;s++){float t=s/(ln*2),a=an+bu*t,px=x+cosf(a)*ln*t,py=y+sinf(a)*ln*t,w=wd*(1-t*.85f);for(int q=-2;q<=2;q++){float d=q*.6f;if(fabsf(d)>w)continue;int X=md((int)(px-sinf(a)*d),N),Y=md((int)(py+cosf(a)*d),N);float z=z0*(.4f+.6f*t);if(z>=Z[Y*N+X]){Z[Y*N+X]=z;L[Y*N+X]=(.22f+.78f*t)*(.45f+.55f*z0)*(d>0?1:.80f);To[Y*N+X]=tn;}}}}
  unsigned char*o=malloc(N*N*3);for(int i=0;i<N*N;i++){o[i*3]=q8(L[i]);o[i*3+1]=q8(To[i]);o[i*3+2]=q8(Z[i]);}sale("pasto.ppm",o,N);}
}
