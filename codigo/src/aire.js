// Color del cielo y del aire: una sola fuente para cielo, niebla y reflejos
import * as THREE from 'three';
const V = (...a) => ({ value: new THREE.Vector3(...a) });
export const AIRE = { uAF: V(.35, .366, .468), uAC: V(.7, .59, .552), uBF: V(.56, .568, .63), uBC: V(.77, .69, .655), uBn: V(-35, -47.5, .92) };
export const ESCP = 5; // cuantas veces mas grande y mas abajo esta el paisaje
export const FE = .5, BAJO = 36; // tamano de los rasgos del paisaje (mas chico = todo se ve mas pequeno) y profundidad del valle
const CTE = `#define ESCP ${ESCP}.\n#define OJO vec3(0.,1.5,5.1)\n#define RASGO(q) vec3((q).x/${FE},((q).y+${BAJO}.)/${FE}-30.,(q).z/${FE})`;
export const GLSL_AIRE = /* glsl */`
uniform vec3 uAF,uAC,uBF,uBC,uBn;
float hz21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hz21(i),hz21(i+vec2(1,0)),f.x),mix(hz21(i+vec2(0,1)),hz21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s/.9375;}
float calido(vec3 d){float a=atan(d.x,-d.z);float k=(a-.75)/.74;return exp(-k*k);}
vec3 colorAire(vec3 d){float w=calido(d);return mix(uAF,uAC,w);}
vec3 colorBruma(vec3 d){float w=calido(d);return mix(uBF,uBC,w);}
`;
THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
${CTE}
varying vec3 vAire;
#endif`;
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
vec4 aw=vec4(transformed,1.);
#ifdef USE_INSTANCING
aw=instanceMatrix*aw;
#endif
vAire=(modelMatrix*aw).xyz;
#ifdef LEJANO
vAire=RASGO((vAire-OJO)/ESCP+OJO);
#endif
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
${CTE}
varying vec3 vAire;
uniform vec3 fogColor;uniform float fogDensity;
${GLSL_AIRE}
#endif`;
// fogDensity transporta el tiempo para mover la bruma
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
{
#ifdef LEJANO
  vec3 camA=RASGO((cameraPosition-OJO)/ESCP+OJO);
#else
  vec3 camA=cameraPosition;
#endif
  vec3 av=vAire-camA;float ad=length(av);
#ifdef LEJANO
  ad*=.50;
#endif
 vec3 dir=av/ad;
  float f=1.-exp(-pow(ad/1180.,1.05));
  f=max(f,.13*smoothstep(40.,170.,ad));
#ifdef LEJANO
  f=max(f,.07);
#endif
 f*=1.-.52*smoothstep(8.,130.,vAire.y)*smoothstep(900.,1500.,ad);
  { vec3 g=clamp(gl_FragColor.rgb,0.,1.);g=mix(g,g*g*(3.-2.*g),.34);float lg=dot(g,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(lg),g,1.10); } // contraste y color
  gl_FragColor.rgb=mix(gl_FragColor.rgb,colorAire(dir),f);
  float rr=length(vAire.xz);
  float n=fbm2(vAire.xz*.013+vec2(fogDensity*.012,fogDensity*.005));
  float m=smoothstep(uBn.x,uBn.y,vAire.y+(n-.5)*19.)*smoothstep(185.,285.,rr);
  m*=uBn.z*(.45+.75*smoothstep(.28,.66,n))*(1.-smoothstep(900.,2000.,rr)*.35);
  #ifndef LEJANO
  m=0.;
#endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,colorBruma(dir),clamp(m,0.,.95));
}
#endif`;
// rampa del cielo: 8 colores del horizonte al cenit, del lado frio y del calido
const EL = [0, 1.2, 4, 9.4, 14.6, 20, 35, 90];
export function rampaCielo(frio, calido) {
  const W = 256, H = 256, d = new Uint8Array(W * H * 4), R = [frio, calido].map(r => r.map((c, i) => [EL[i], ...[1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16))]));
  const at = (r, e) => { let i = 1; while (i < r.length - 1 && r[i][0] < e) i++; const a = r[i - 1], b = r[i]; let t = Math.min(1, Math.max(0, (e - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
  for (let y = 0; y < H; y++) { // eje y: elevacion con mas resolucion cerca del horizonte
    const v = (y + .5) / H; const e = v * v * 90;
    // suavizado para que no se note cada tramo
    let A = [0, 0, 0], B = [0, 0, 0], n = 0; const s = .4 + e * .22;
    for (let k = -4; k <= 4; k++) { const ee = Math.max(-1, e + k * s * .5), w = Math.exp(-k * k / 8); const a = at(R[0], ee), b = at(R[1], ee); for (let c = 0; c < 3; c++) { A[c] += a[c] * w; B[c] += b[c] * w; } n += w; }
    for (let x = 0; x < W; x++) { const t = x / (W - 1), o = (y * W + x) * 4; for (let c = 0; c < 3; c++) d[o + c] = Math.round((A[c] + (B[c] - A[c]) * t) / n); d[o + 3] = 255; }
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
