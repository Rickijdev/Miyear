// Erosion de la montana: el agua corre cuesta abajo, se junta y talla canaletas hacia adentro. gcc -O3 -march=native -shared -fPIC
#include <stdlib.h>
#include <math.h>
#include <string.h>
static const int DX[8]={1,1,0,-1,-1,-1,0,1},DY[8]={0,1,1,1,0,-1,-1,-1}; static const float DL[8]={1,1.41421356f,1,1.41421356f,1,1.41421356f,1,1.41421356f};
static unsigned long long sr=88172645463325252ull; static inline float az(void){sr^=sr<<13;sr^=sr>>7;sr^=sr<<17;return (sr>>40)/16777216.f;}
// orden por altura (cubetas)
static void orden(const float*h,int N,int*o){int B=1<<16;int*c=calloc(B+1,4);float a=1e9,b=-1e9;for(int i=0;i<N;i++){if(h[i]<a)a=h[i];if(h[i]>b)b=h[i];}float k=(B-1)/(b-a+1e-6f);
  for(int i=0;i<N;i++)c[(int)((h[i]-a)*k)+1]++;for(int i=0;i<B;i++)c[i+1]+=c[i];for(int i=0;i<N;i++)o[c[(int)((h[i]-a)*k)]++]=i;free(c);}
// rios: area drenada repartida entre vecinos mas bajos + corte proporcional a area^m * pendiente; u devuelve la masa original
void rios(float*h,const float*h0,const float*dureza,int n,float dx,int pasos,float K,float m,float u,float crit){
  int N=n*n;float*A=malloc(N*4);int*o=malloc(N*4);
  for(int p=0;p<pasos;p++){orden(h,N,o);for(int i=0;i<N;i++)A[i]=dx*dx;
    for(int q=N-1;q>=0;q--){int i=o[q],x=i%n,y=i/n;if(!x||!y||x==n-1||y==n-1)continue;float w[8],s=0;for(int d=0;d<8;d++){float g=(h[i]-h[i+DX[d]+n*DY[d]])/DL[d];g=g>0?g*sqrtf(g)*(.6f+.8f*az()):0;w[d]=g;s+=g;}if(s>0)for(int d=0;d<8;d++)A[i+DX[d]+n*DY[d]]+=A[i]*w[d]/s;}
    for(int q=0;q<N;q++){int i=o[q],x=i%n,y=i/n;if(!x||!y||x==n-1||y==n-1)continue;float mg=0;int r=-1;float dl=1;for(int d=0;d<8;d++){int j=i+DX[d]+n*DY[d];float g=(h[i]-h[j])/DL[d]*(.85f+.3f*az());if(g>mg){mg=g;r=j;dl=DL[d];}}if(r<0)continue;
      float f=K*dureza[i]*powf(A[i],m)/(dl*dx);h[i]=(h[i]+f*h[r])/(1+f);float t=h[r]+crit*dl*dx;if(h[i]>t)h[i]+=(t-h[i])*.5f;}
    for(int i=0;i<N;i++)h[i]+=u*(h0[i]-h[i]);}
  free(A);free(o);}
// gotas: surcos finos y sedimento que rellena el fondo de las canaletas
void gotas(float*h,const float*dureza,int n,float dx,int G,int R,float eros,float depo,int vida){
  int L=2*R+1;float*w=malloc(L*L*4),s=0;for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){float v=fmaxf(0,R+.5f-sqrtf(x*x+y*y));w[(y+R)*L+x+R]=v;s+=v;}for(int i=0;i<L*L;i++)w[i]/=s;
  for(int g=0;g<G;g++){float x=R+2+az()*(n-2*R-5),y=R+2+az()*(n-2*R-5),dxx=0,dyy=0,v=1,ag=1,se=0;
    for(int t=0;t<vida;t++){int ix=x,iy=y;float fx=x-ix,fy=y-iy;int i=iy*n+ix;float a=h[i],b=h[i+1],c=h[i+n],d=h[i+n+1];float gx=((b-a)*(1-fy)+(d-c)*fy)/dx,gy=((c-a)*(1-fx)+(d-b)*fx)/dx,H=(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
      dxx=dxx*.12f-gx*.88f;dyy=dyy*.12f-gy*.88f;float l=sqrtf(dxx*dxx+dyy*dyy);if(l<1e-4f)break;dxx/=l;dyy/=l;x+=dxx;y+=dyy;if(x<R+1||y<R+1||x>n-R-3||y>n-R-3)break;
      int jx=x,jy=y;fx=x-jx;fy=y-jy;int j=jy*n+jx;float H2=(h[j]*(1-fx)+h[j+1]*fx)*(1-fy)+(h[j+n]*(1-fx)+h[j+n+1]*fx)*fy,dh=H2-H;float cap=fmaxf(-dh/dx,.02f)*v*ag*.9f*dx;
      if(dh>0||se>cap){float q=dh>0?fminf(dh,se):(se-cap)*depo;se-=q;for(int b2=-R;b2<=R;b2++)for(int a2=-R;a2<=R;a2++)h[(iy+b2)*n+ix+a2]+=q*w[(b2+R)*L+a2+R];}
      else{float q=fminf((cap-se)*eros*dureza[i],-dh*.6f);se+=q;for(int b2=-R;b2<=R;b2++)for(int a2=-R;a2<=R;a2++)h[(iy+b2)*n+ix+a2]-=q*w[(b2+R)*L+a2+R];}
      v=sqrtf(fmaxf(0,fminf(v*v-dh/dx*.5f,6)));ag*=.985f;}}
  free(w);}
// derrumbe: nada mas empinado que crit; lo suelto se acomoda
void talud(float*h,int n,float dx,int pasos,float crit,float k){int N=n*n;float*d=malloc(N*4);for(int p=0;p<pasos;p++){memset(d,0,N*4);for(int y=1;y<n-1;y++)for(int x=1;x<n-1;x++){int i=y*n+x;for(int e=0;e<4;e++){int j=i+DX[e]+n*DY[e];float g=h[i]-h[j],c=crit*dx*DL[e];float q=g>c?(g-c)*k:g<-c?(g+c)*k:0;d[i]-=q;d[j]+=q;}}for(int i=0;i<N;i++)h[i]+=d[i];}free(d);}
