#include <stdio.h>
#include <math.h>
#include <stdlib.h>
#define W 8192
#define H 2048
typedef struct{float x,y,z;}V;
static V nrm(V a){float l=sqrtf(a.x*a.x+a.y*a.y+a.z*a.z);return (V){a.x/l,a.y/l,a.z/l};}
static V crs(V a,V b){return (V){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;n=(n^(n>>13))*1274126177u;n^=n>>16;return (n&0xffffff)/16777215.f;}
static float vn(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);c=c*c*c*(c*(c*6-15)+10);
#define L(p,q,t) ((p)+((q)-(p))*(t))
return L(L(L(h3(i,j,k),h3(i+1,j,k),a),L(h3(i,j+1,k),h3(i+1,j+1,k),a),b),L(L(h3(i,j,k+1),h3(i+1,j,k+1),a),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),a),b),c);}
static float fbm(V p,int o){float s=0,a=.5,n=0;for(int i=0;i<o;i++){s+=a*vn(p.x,p.y,p.z);n+=a;a*=.54;float x=p.x*.8*2.03+p.y*.6*2.03+3.1f,y=(-p.x*.6+p.y*.8)*2.03+1.7f;p.x=x;p.z=p.z*2.03+5.3f;p.y=y*.9+p.z*.1;}return s/n;}
static float ss(float a,float b,float x){float t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
static float g(float x,float c,float w){x=(x-c)/w;return expf(-x*x);}
static V ray(float sx,float sy){float f=1042.96f,p=-3.292f*M_PI/180;float x=(sx-768)/f,y=-(sy-432)/f,z=-1;return nrm((V){x,y*cosf(p)-z*sinf(p),y*sinf(p)+z*cosf(p)});}
int main(){
 V A=ray(900,318),B=ray(400,0);V n=nrm(crs(A,B));V v=crs(n,A);
 fprintf(stderr,"A %f %f %f N %f %f %f V %f %f %f\n",A.x,A.y,A.z,n.x,n.y,n.z,v.x,v.y,v.z);
 unsigned char*o=malloc(W*H*3),*d=malloc(W*H);
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float l=(-25+180.f*(i+.5f)/W),b=(22.5f-45.f*(j+.5f)/H);float lr=l*M_PI/180,br=b*M_PI/180;
  V q={ (A.x*cosf(lr)+v.x*sinf(lr))*cosf(br)+n.x*sinf(br),(A.y*cosf(lr)+v.y*sinf(lr))*cosf(br)+n.y*sinf(br),(A.z*cosf(lr)+v.z*sinf(lr))*cosf(br)+n.z*sinf(br)};
  V p={q.x*9+4,q.y*9+2,q.z*9+7};
  float w1=fbm((V){p.x+11,p.y,p.z},5),w2=fbm((V){p.x,p.y+17,p.z+3},5);
  V pw={p.x+(w1-.5f)*.55f,p.y+(w2-.5f)*.55f,p.z};
  float big=fbm((V){q.x*4+1,q.y*4+9,q.z*4},3);
  float bb=b+(big-.5f)*9+(w1-.5f)*5;                      // borde irregular
  float wid=5.0f+1.6f*ss(20,60,l)-0.8*g(l,14,10);
  float env=expf(-powf(fabsf(bb)/wid,2.0f));
  float along=ss(-7,5,l)*(1-ss(110,150,l));
  float bright=(.40f+.62f*g(l,6,8)+.36f*g(l,15,7)+.02f*g(l,30,8)+.35f*g(l,70,20));
  float f1=fbm((V){pw.x*1.7f,pw.y*1.7f,pw.z*1.7f+3},8);
  float f2=fbm((V){pw.x*3.1f+5,pw.y*3.1f,pw.z*3.1f+8},7);
  float f3=fbm((V){pw.x*1.5f+21,pw.y*1.5f+4,pw.z*1.5f},7);
  float cl=(.16f+ss(.34f,.66f,f1))*(.42f+.8f*ss(.34f,.66f,f2));
  // vetas oscuras: carriles de polvo
  float rd=1-fabsf(f3-.5f)*9.0f;rd=rd<0?0:rd;float du=ss(.25f,.95f,rd)*.42f+ss(.52f,.66f,f2*.45f+f3*.55f)*.75f;
  du+=.55f*g(bb,2.4f,1.8f)*ss(.40f,.62f,fbm((V){p.x*2+9,p.y*2,p.z*2},5))+.75f*g(l,31,9)*g(bb,.6f,3.6f)*ss(.36f,.58f,f1+.05f);
  if(du>1)du=1; float dust=du*expf(-powf(fabsf(bb)/(wid*1.05f),2.f))*along;
  float I=env*along*bright; float core=I*cl*(1-du*.86f);
  float halo=expf(-powf(fabsf(bb)/(wid*1.75f),2.f))*along*(.55f+.45f*bright);
  float cv=fbm((V){p.x*.55f+31,p.y*.55f,p.z*.55f},4);
  float pe=ss(.16f,.80f,core); // durazno claro en el nucleo
  float R=halo*.105f+core*(.60f+.40f*pe),G=halo*.058f+core*(.310f+.36f*pe),Bc=halo*.060f+core*(.165f+.20f*pe);
  float pu=ss(.50f,.68f,cv)*I*(1-du*.7f)*ss(.35f,.6f,f2); R+=pu*.05f;G+=pu*.05f;Bc+=pu*.13f;
  float wm=dust*(.30f+.3f*g(l,28,16)); R+=wm*.17f;G+=wm*.075f;Bc+=wm*.055f;
  float ex=1.02f; R=1-expf(-R*ex*1.35f);G=1-expf(-G*ex*1.35f);Bc=1-expf(-Bc*ex*1.35f);
  float edge=ss(0,80,j)*ss(0,80,H-1-j);
  float di=(h3(i,j,77)-.5f);
  float c3[3]={R*edge,G*edge,Bc*edge};for(int k=0;k<3;k++){float x=c3[k]*255+di;o[(j*W+i)*3+k]=x<0?0:x>255?255:x+.5f;}
  float x=dust*.72f*255*edge+di;d[j*W+i]=x<0?0:x>255?255:x+.5f;
 }
 FILE*f=fopen("via.ppm","wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(o,3,W*H,f);fclose(f);
 f=fopen("polvo.pgm","wb");fprintf(f,"P5\n%d %d\n255\n",W,H);fwrite(d,1,W*H,f);fclose(f);}
