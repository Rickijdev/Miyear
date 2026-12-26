// Montana unica y colosal: radio alrededor de un eje vertical (generado con numpy), mas la saliente donde esta el personaje
import * as THREE from 'three'; import bin from '../build/ladera.bin'; import rocaURL from '../build/roca.jpg'; import { AIRE } from './aire.js'; import { TACTIL } from './equipo.js'; import { TERR } from './terreno.js';
const b = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), dv = new DataView(b), NH = dv.getUint32(0, true); export const EJE = dv.getFloat32(8, true); const LADO = dv.getFloat32(12, true), PH = 2 * LADO / (NH - 1);
const HQ = new Int16Array(b, 16, NH * NH);
// altura de la ladera en un punto, para choques
export function ladera(x, z) { const u = (x + LADO) / PH, v = (EJE - z + LADO) / PH; if (u < 0 || v < 0 || u >= NH - 1 || v >= NH - 1) return -999; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, c) => HQ[c * NH + a]; return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 32767 * 300; }
export function radio(y, th) { const s = Math.sin(th), c = Math.cos(th); for (let r = LADO / Math.max(Math.abs(s), Math.abs(c)) - 2; r > 0; r -= .8) if (ladera(s * r, EJE - c * r) >= y) return r; return 0; }
export const dentroMonte = (x, y, z, m = 0) => y < 114 && (ladera(x, z) > y - m || (m > 0 && ladera(x, z + m) > y));
// saliente: mismas curvas que montana.py
const LZ = [-1.75, -1, 0, 1, 2.4, 5, 9, 14, 20, 32], LT = [-.92, -.62, -.42, -.6, -.93, -1.15, -1.05, -.2, 1.6, 6], LW = [.3, 1.15, 1.62, 1.95, 2.45, 3.5, 5.1, 7.4, 10.5, 13], LK = [.6, 1.8, 2.9, 4, 5.6, 8.6, 13.5, 20, 29, 46];
const it = (Y, z) => { if (z <= LZ[0]) return Y[0]; for (let i = 1; i < 10; i++) if (z < LZ[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (z - LZ[i - 1]) / (LZ[i] - LZ[i - 1]); return Y[9]; };
export const saliente = (x, z) => z < -1.9 || Math.abs(x) > it(LW, z) * 1.02 ? -99 : it(LT, z);
export const dentroSaliente = (x, y, z, m = 0) => { if (z < -1.9 - m || z > 32) return false; const w = it(LW, z) + m, t = it(LT, z); if (Math.abs(x) > w || y > t + m) return false; return y > t - m - (it(LK, z) + m) * (1 - (Math.abs(x) / w) ** 2.4) ** .8; };
export const TROCA = { tRoca: { value: null } }; { const t = new THREE.TextureLoader().load(rocaURL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = TACTIL ? 8 : 16; TROCA.tRoca.value = t; }
// textura en tres planos: relieve fino y tono, nitida a cualquier distancia
export const GLSL_ROCA = `uniform sampler2D tRoca;
vec4 triRoca(vec3 p,vec3 b,vec3 s){vec3 x=texture2D(tRoca,p.zy).rgb,y=texture2D(tRoca,p.xz).rgb,z=texture2D(tRoca,p.xy).rgb;vec2 X=x.rg*2.-1.,Y=y.rg*2.-1.,Z=z.rg*2.-1.;
  return vec4(b.x*vec3(0.,X.y,X.x)+b.y*vec3(Y.x,0.,Y.y)+b.z*vec3(Z.x,Z.y,0.),b.x*x.b+b.y*y.b+b.z*z.b);}`;
export const NORMAL_ROCA = `#include <normal_fragment_maps>
  normal=normalize((viewMatrix*vec4(normalize(nMundo+nDet),0.)).xyz);`;
export async function crearMontana(UN, bin) { // por partes, para que la escena no se congele mientras se arma
  const b = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), dv = new DataView(b), NK = dv.getUint32(0, true); let hasta = performance.now() + 7; const respiro = () => performance.now() > hasta ? new Promise(f => setTimeout(() => { hasta = performance.now() + 7; f(); }, 8)) : null;
  const m = new THREE.MeshStandardMaterial({ roughness: .92 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, AIRE, UN, TROCA, TERR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float curva;attribute vec2 luz;varying vec2 vLu;varying float vCu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu=curva;vLu=luz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCu;varying vec2 vLu;const vec3 LRAS=vec3(.662,.225,-.715);uniform sampler2D tPasto;uniform float uSol;uniform float uNieve,uVerde;uniform vec3 uP1,uP2,uP3,uB1,uB2;' + GLSL_ROCA).replace('#include <color_fragment>', `
      vec3 w=vAire,nMundo=inverseTransformDirection(normalize(vNormal),viewMatrix);vec3 bn=pow(abs(nMundo),vec3(4.));bn/=bn.x+bn.y+bn.z;
      float cd=length(w-cameraPosition),fin=smoothstep(130.,30.,cd);vec4 t1=triRoca(w/31.,bn,nMundo),t2=triRoca(w/9.7+.37,bn,nMundo),t3=triRoca(w/2.9+.11,bn,nMundo);
      vec3 nDet=t1.xyz*.62+t2.xyz*.66+t3.xyz*.62*fin;float det=(.46+1.08*t1.w)*(.56+.88*t2.w)*mix(1.,.46+1.08*t3.w,fin);
      float gr=vn2(vec2(w.x*.02+w.z*.013,w.y*.035)),veta=smoothstep(.38,.62,vn2(vec2(w.y*.42+t1.w*2.2+w.x*.02,3.7)));
      vec3 roca=mix(vec3(.116,.112,.114),vec3(.186,.174,.166),gr);roca=mix(roca,roca*vec3(1.16,1.04,.92),veta*.6);
      roca*=1.-.40*smoothstep(.56,.80,vn2(vec2((w.x*bn.z+w.z*bn.x)*.55,w.y*.035)))*(1.-bn.y);roca*=det*vec3(.93,1.,1.05);
      float oc=(.16+1.02*pow(vLu.x,1.25))*clamp(1.+vCu*.55,.6,1.25);
      vec3 gt=texture2D(tPasto,w.xz/5.5).rgb,gu=texture2D(tPasto,w.zx/19.+.3).rgb;float baja=smoothstep(-35.,-165.,w.y),ny=nMundo.y+(t2.w-.5)*.30+(t1.w-.5)*.25;
      float pas=smoothstep(mix(.60,.16,baja),mix(.80,.40,baja),ny-vCu*.10);pas=smoothstep(.36,.60,pas+(mix(.4,gt.b,fin)-.45)*.55)*uVerde;
      vec3 verde=mix(uP1,uP2,smoothstep(.25,.75,t1.w*.6+gr*.5));verde=mix(verde,uP3,smoothstep(.55,.85,gr)*.35);verde=mix(verde,mix(uB2,uP2,.35+.4*t2.w),baja*.55);verde*=(.45+1.15*mix(.45,gt.r,fin))*(.70+.62*gu.r);
      float nv=uNieve*smoothstep(.36,.52,ny-vCu*.15+(t3.w-.5)*.2);
      vec3 col=mix(roca,verde,pas*(1.-uNieve));col=mix(col,vec3(.58,.65,.77)*(.78+.40*t2.w),nv);col*=oc;nDet*=1.-.65*max(pas,nv);
      { vec3 nl=normalize(nMundo+nDet);float bo=max(0.,dot(nl,LRAS))*vLu.y;col*=mix(1.,.62,uSol)+uSol*vec3(1.62,1.44,1.27)*bo; }
      diffuseColor.rgb=col;`).replace('#include <normal_fragment_maps>', NORMAL_ROCA)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
      { vec3 d3=normalize(vAire-cameraPosition);float h=smoothstep(20.,330.,cd)*.36+.11*(1.-exp(-max(cd-14.,0.)/34.));h=mix(h,.20,smoothstep(-70.,-170.,vAire.y));gl_FragColor.rgb=mix(gl_FragColor.rgb,colorAire(d3),h); }`); };
  // trozos ya separados, para no dibujar lo que no se ve
  const G = new THREE.Group(), R = []; let o = 8; const mult = n => Math.ceil(n / 4) * 4;
  for (let k = 0; k < NK; k++) { await respiro();
    const nv = dv.getUint32(o, true), ni = dv.getUint32(o + 4, true); o += 8; const Q = new Int16Array(b, o, nv * 3), A = new Uint8Array(b, o + nv * 6, nv * 3); o += mult(nv * 9); const I = new Uint16Array(b, o, ni); o += mult(ni * 2);
    const V = new Float32Array(nv * 3), C = new Float32Array(nv), LU = new Uint8Array(nv * 2); for (let i = 0; i < nv * 3; i++) V[i] = Q[i] / 32767 * 420; for (let i = 0; i < nv; i++) { C[i] = (A[i * 3] - 128) / 127; LU[i * 2] = A[i * 3 + 1]; LU[i * 2 + 1] = A[i * 3 + 2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setAttribute('curva', new THREE.BufferAttribute(C, 1)); g.setAttribute('luz', new THREE.BufferAttribute(LU, 2, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); G.add(new THREE.Mesh(g, m)); }
  // normales: los vertices repetidos en el borde de dos trozos suman sus caras, asi no se nota la union
  const suma = new Map(), ll = (V, i) => Math.round(V[i * 3] * 78) * 4294967 + Math.round(V[i * 3 + 1] * 78) * 131071 + Math.round(V[i * 3 + 2] * 78), a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (const { geometry: g } of G.children) { await respiro(); const V = g.attributes.position.array, I = g.index.array; for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [I[t], I[t + 1], I[t + 2]]; a.fromArray(V, i * 3); c.fromArray(V, j * 3).sub(a); d.fromArray(V, k * 3).sub(a); c.cross(d); for (const q of [i, j, k]) { const l = ll(V, q), s = suma.get(l); if (s) { s[0] += c.x; s[1] += c.y; s[2] += c.z; } else suma.set(l, [c.x, c.y, c.z]); } } }
  for (const { geometry: g } of G.children) { await respiro(); const V = g.attributes.position.array, n = V.length / 3, N = new Float32Array(n * 3), C = g.attributes.curva.array; for (let i = 0; i < n; i++) { a.fromArray(suma.get(ll(V, i))).normalize().toArray(N, i * 3); if (a.y > .50 && C[i] < .75 && V[i * 3 + 1] > -200) R.push([V[i * 3], V[i * 3 + 1], V[i * 3 + 2], a.y]); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere(); }
  G.userData.repisas = R; return G; // repisas donde puede crecer algo: [x, y, z, y de la normal]
}
