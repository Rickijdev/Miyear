import * as THREE from 'three';
import { rampaCielo, AIRE, ESCP, FE } from './aire.js';
import { crearMontana, saliente, dentroMonte, dentroSaliente, radio, EJE, GLSL_ROCA, NORMAL_ROCA, TROCA } from './montana.js';
import bSaliente from '../build/saliente.bin'; import MATAS from '../build/matas.json';
import { CIELOS, LUGARES, VALLES, COLORES } from './cielos.js';
import { textura as txForma, escribir } from './figuras.js';
import { PZ, faltan, traerPiezas, traerRiscos } from './paquetes.js'; import { TACTIL, CELULAR, recordado, recordar } from './equipo.js';
import GORRO from '../build/gorro.json';
import { POSES, TALLA, CABEZA, armar, doblarCuerpo, doblarBrazo, punta } from './poses.js';
import { altura, claro, valle, crearTerreno, TERR, fbm, S } from './terreno.js';
import viaURL from '../build/via.jpg'; import polvoURL from '../build/polvo.jpg';
import bRocas from '../build/rocas.bin'; 
import bTM from '../build/tm.bin'; import bPM from '../build/pm.bin'; import bTL from '../build/tl.bin'; import bPL from '../build/pl.bin';
const suelo = altura, ESC = 6.3;
import bZorro from '../build/zorro.bin'; import bConejo from '../build/conejo.bin'; import bVenado from '../build/venado.bin';

const $ = s => document.querySelector(s);
export const TEST = new URLSearchParams(location.search).has('test');
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
let semilla = 20261231; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * az();
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = t => t * t * (3 - 2 * t);

// ------------------------------------------------------------------ render
const lienzo = $('#escena');
let render;
try { render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); }
catch (e) { document.body.classList.add('sin3d'); throw e; }
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; render.shadowMap.autoUpdate = false; render.shadowMap.needsUpdate = true;
const escena = new THREE.Scene(); escena.fog = new THREE.FogExp2(0x777788, 0);
const FOV = 45, F = 432 / Math.tan(FOV / 2 * Math.PI / 180), PITCH0 = Math.atan(-60 / F), DIST0 = 5.1 / Math.cos(PITCH0);
const camara = new THREE.PerspectiveCamera(FOV, 1, .25, 26500);
const OBJ = new THREE.Vector3(0, 1.5 + 5.1 * Math.tan(PITCH0), 0);
// punto de la foto (1536x864) -> direccion en el mundo, con la camara inicial
const dirFoto = (x, y) => { const a = (x - 768) / F, b = -(y - 432) / F, c = Math.cos(PITCH0), s = Math.sin(PITCH0); return new THREE.Vector3(a, b * c + s, b * s - c).normalize(); };
const OJO0 = new THREE.Vector3(0, 1.5, 5.1);
// el paisaje vive en un grupo agrandado desde el ojo: se ve igual al frente, pero queda muchisimo mas abajo
const paisaje = new THREE.Group(); paisaje.scale.setScalar(ESCP); paisaje.position.copy(OJO0).multiplyScalar(1 - ESCP); escena.add(paisaje);
const alSuelo = (x, y) => { const d = dirFoto(x, y); let t = 20; for (let i = 0; i < 4000; i++) { const p = OJO0.clone().addScaledVector(d, t); if (p.y < suelo(p.x, p.z)) return { p, t }; t *= 1.0035; if (t > 3000) break; } return null; };

// ------------------------------------------------------------------ materiales
const UN = { uNieve: { value: 0 } };
const material = (o = {}, nieve = false) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, AIRE, UN);
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor=vec4(pow(color.rgb,vec3(2.2)),color.a);
      #ifdef USE_INSTANCING_COLOR
      vColor.rgb*=mix(instanceColor.rgb,vec3(1.),step(1.5,vColor.r/max(vColor.g,1e-4)));
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vColor.a;');
    if (nieve) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNieve;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float ny=inverseTransformDirection(normal,viewMatrix).y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.70,.83),uNieve*.93*smoothstep(${nieve.toFixed(2)},${(nieve + .38).toFixed(2)},ny+(fbm2(vAire.xz*2.3)-.5)*.35)); }`);
  };
  m.customProgramCacheKey = () => 'plastico' + nieve; return m;
};
const PLASTICO = material();
const ROCA = (() => { // pintura horneada en Blender + textura fina en tres planos + pasto o nieve segun el paisaje
  const m = material({}, 0), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, TERR, UN, TROCA); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNieve,uVerde,uSol;uniform sampler2D tPasto;const vec3 LRAS=vec3(.662,.225,-.715);uniform vec3 uP1,uP2,uP3;' + GLSL_ROCA).replace('diffuseColor.rgb*=vColor.rgb;', `
    vec3 pw=vAire,nMundo=inverseTransformDirection(normalize(vNormal),viewMatrix);vec3 bn=pow(abs(nMundo),vec3(4.));bn/=bn.x+bn.y+bn.z;float cd=length(pw-cameraPosition),fin=smoothstep(16.,4.,cd),atr=smoothstep(.9,2.6,length(pw.xz));
    vec4 t1=triRoca(pw/6.4+.2,bn,nMundo),t2=triRoca(pw/1.9+.6,bn,nMundo),t3=triRoca(pw/.62,bn,nMundo);vec3 nDet=t1.xyz*.62*mix(.5,1.,atr)+t2.xyz*.70+t3.xyz*.45*fin;float det=(.42+1.16*t1.w)*(.40+1.20*t2.w)*mix(1.,.50+1.0*t3.w,fin);
    vec3 rc=vColor.rgb;float lum=dot(rc,vec3(.3,.5,.2));rc=mix(rc,vec3(lum)*vec3(1.0,1.,.99),.74)*det*.98;
    float ny=nMundo.y+(t2.w-.5)*.34+(t1.w-.5)*.38;vec3 gt=texture2D(tPasto,pw.xz/1.55).rgb,gu=texture2D(tPasto,pw.zx/6.3+.4).rgb;
    float pas=smoothstep(.80,.96,ny)*atr*smoothstep(.36,.58,fbm2(pw.xz*.62+2.)+.12*atr);pas=smoothstep(.34,.58,pas+(gt.b-.45)*.7)*uVerde;
    vec3 verde=mix(uP1,uP2,.25+.75*gu.g);verde=mix(verde,uP3,.45*gt.g*gu.r);verde*=(.30+1.55*gt.r)*(.70+.62*gu.r);
    rc=mix(rc,verde*(.35+2.2*lum),pas*(1.-uNieve));float nv=uNieve*smoothstep(.62,.78,ny+(t3.w-.5)*.2)*smoothstep(.5,1.5,length(pw.xz));rc=mix(rc,vec3(.60,.67,.79)*(.80+.36*t2.w)*(.4+2.*lum),nv);nDet*=1.-.65*max(pas,nv);
    { float bo=max(0.,dot(normalize(nMundo+nDet),LRAS));rc*=mix(1.,.80,uSol)+uSol*vec3(.74,.66,.58)*bo; }
    rc*=mix(vec3(1.),vec3(.69,.70,.71),smoothstep(1.6,9.,length(pw))*(1.-pas)*(1.-nv));
    diffuseColor.rgb*=rc;`).replace('#include <normal_fragment_maps>', NORMAL_ROCA).replace('#include <fog_fragment>', `#include <fog_fragment>
    { vec3 d3=normalize(vAire-cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,colorAire(d3),max(smoothstep(20.,330.,cd)*.36+.11*(1.-exp(-max(cd-14.,0.)/34.)),smoothstep(-55.,-190.,vAire.y)*.30)); }`); }; m.customProgramCacheKey = () => 'roca'; return m; })();
function malla(u8) {
  const b = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength), dv = new DataView(b), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true), s = dv.getFloat32(8, true);
  let o = 16; const q = new Int16Array(b, o, nv * 3); o += nv * 6; o += (4 - o % 4) % 4; const n = new Int8Array(b, o, nv * 4); o += nv * 4; const c = new Uint8Array(b, o, nv * 4); o += nv * 4;
  const I = nv > 65535 ? new Uint32Array(b, o, ni) : new Uint16Array(b, o, ni); const p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++)p[i] = q[i] / 32767 * s;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const pieza = (bin, sombra = true) => { const m = new THREE.Mesh(malla(bin), PLASTICO); m.castShadow = m.receiveShadow = sombra; return m; };

// ------------------------------------------------------------------ cielo
const cielo = new THREE.Group(); cielo.scale.setScalar(ESC); escena.add(cielo);
const carga = new THREE.TextureLoader(), tex = (u, alLlegar) => { const t = carga.load(u, q => { const mx = Math.min(CELULAR ? 4096 : 8192, render.capabilities.maxTextureSize), im = q.image; if (im.width > mx) { const c = document.createElement('canvas'); c.width = mx; c.height = im.height * mx / im.width; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); q.image = c; q.needsUpdate = true; } pedir(); alLlegar?.(); }); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
const A = dirFoto(900, 318), B = dirFoto(400, 0), Nb = A.clone().cross(B).normalize(), Vb = Nb.clone().cross(A);
const RELOJ = { value: 0 };
const matCielo = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { rampa: { value: rampaCielo(CIELOS.crepusculo.frio, CIELOS.crepusculo.calido) }, uVia: { value: 1 }, uTinte: { value: new THREE.Vector3(1, 1, 1) }, uAur: { value: 0 }, tiempo: RELOJ, via: { value: null }, polvo: { value: null }, A: { value: A }, N: { value: Nb }, V: { value: Vb }, lineal: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform sampler2D rampa,via,polvo;uniform vec3 A,N,V,uTinte;uniform float lineal,uVia,uAur,tiempo;
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),b=fract(sin(dot(i+vec2(1,0),vec2(12.9898,78.233)))*43758.5453),c=fract(sin(dot(i+vec2(0,1),vec2(12.9898,78.233)))*43758.5453),d=fract(sin(dot(i+vec2(1,1),vec2(12.9898,78.233)))*43758.5453);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
  float cortina(float a,float e,float s,float base){float o=base+4.5*sin(a*1.7+s+tiempo*.05)+3.2*sin(a*4.1+s*2.-tiempo*.08)+2.*vn(vec2(a*6.+s,tiempo*.12));float x=e-o;float ray=.45+.55*vn(vec2(a*42.+s*9.+tiempo*.25,s))*(.6+.4*vn(vec2(a*110.+s,tiempo*.3)));return smoothstep(-.9,.8,x)*exp(-max(x,0.)/(7.+5.*vn(vec2(a*9.,s))))*ray*(.35+.65*vn(vec2(a*2.3+s*3.,tiempo*.05)));}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 q=normalize(d);float e=degrees(asin(clamp(q.y,-1.,1.)));float a=atan(q.x,-q.z);float k=(a-.75)/.74;float w=exp(-k*k);
   vec3 c=texture2D(rampa,vec2(w*.996+.002,sqrt(max(e,0.)/90.))).rgb;
   float l=degrees(atan(dot(q,V),dot(q,A))),b=degrees(asin(dot(q,N)));vec2 uv=vec2((l+25.)/180.,1.-(22.5-b)/45.);
   if(uVia>.001&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){float f=smoothstep(-.5,5.,e);c*=1.-texture2D(polvo,uv).r*f*min(uVia,1.15);vec3 v=texture2D(via,uv).rgb*uTinte*uVia;c=c+v*f*(1.-c*.55);}
   if(uAur>.01&&e>1.){float a2=abs(mod(a-1.9+3.14159265,6.2831853)-3.14159265)+.6;float k1=cortina(a2,e,0.,6.),k2=cortina(a2,e,2.7,13.);vec3 au=mix(vec3(.16,.95,.58),vec3(.52,.36,.95),smoothstep(12.,34.,e))*k1+mix(vec3(.12,.80,.66),vec3(.70,.34,.86),smoothstep(20.,42.,e))*k2*.75;c+=au*uAur*.95*smoothstep(1.,7.,e)*(1.-c*.5);}
   c+=(h(gl_FragCoord.xy)-.5)/170.;
   if(lineal>.5)c=pow(c,vec3(2.2));
   gl_FragColor=vec4(c,1.);}`
});
const domo = new THREE.Mesh(new THREE.SphereGeometry(3900, 48, 32), matCielo); domo.renderOrder = -10; domo.frustumCulled = false; cielo.add(domo);
let reflejo = null; const pmrem = new THREE.PMREMGenerator(render), escRef = new THREE.Scene(), matRef = matCielo.clone(); { matRef.uniforms.rampa = matCielo.uniforms.rampa; matRef.uniforms.lineal.value = 1; matRef.uniforms.uAur.value = 0; const n = new THREE.DataTexture(new Uint8Array(4), 1, 1); n.needsUpdate = true; matRef.uniforms.via.value = matRef.uniforms.polvo.value = n; escRef.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), matRef)); }
const reflejar = () => { const v = reflejo; reflejo = pmrem.fromScene(escRef, 0, .1, 100); escena.environment = reflejo.texture; escena.environmentIntensity = .85; v?.dispose(); };
let puntosCielo;
// estrellas de fondo
const tiempo = RELOJ, escalaPx = { value: 1 };
{
  const n = 5200, N = 10500, P = new Float32Array(N * 3), K = new Float32Array(N * 4), T = new Float32Array(N * 2);
  for (let i = 0; i < n; i++) {
    let d; if (i < 1500) { const l = (entre(-6, 140)) * Math.PI / 180, b = (az() + az() + az() - 1.5) * 13 * Math.PI / 180; d = A.clone().multiplyScalar(Math.cos(l)).addScaledVector(Vb, Math.sin(l)).multiplyScalar(Math.cos(b)).addScaledVector(Nb, Math.sin(b)); }
    else { const y = Math.pow(az(), 1.15), a = az() * Math.PI * 2, r = Math.sqrt(1 - y * y); d = new THREE.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r); }
    if (d.y < .012) { d.y = .02 + az() * .5; d.normalize(); }
    P.set([d.x * 3700, d.y * 3700, d.z * 3700], i * 3); const m = Math.pow(az(), 9), calor = az(); const c = calor < .22 ? [1, .86, .68] : calor < .6 ? [1, .97, .93] : [.80, .88, 1];
    K.set([...c, (.16 + .84 * m + .22 * az()) * S(0, .10, d.y) * 1.0], i * 4); T.set([1.15 + 2.9 * m + az() * .55, az() * 6.28], i * 2);
  }
  { let q = 77; const u = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = n; i < N; i++) { const y = .02 + .98 * Math.pow(u(), 1.2), a = u() * 6.2832, R = Math.sqrt(1 - y * y), m = Math.pow(u(), 6); P.set([Math.sin(a) * R * 3700, y * 3700, -Math.cos(a) * R * 3700], i * 3); K.set([.86, .92, 1, (.3 + .7 * m) * S(0, .1, y)], i * 4); T.set([1.2 + 3 * m, u() * 6.28], i * 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 4)); g.setAttribute('t', new THREE.BufferAttribute(T, 2)); puntosCielo = g;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo, escalaPx },
    vertexShader: 'attribute vec4 k;attribute vec2 t;varying vec4 c;uniform float tiempo,escalaPx;void main(){c=k;c.a*=.78+.22*sin(tiempo*(.6+fract(t.y*7.)*1.6)+t.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(t.x*escalaPx*1.22,1.4);}',
    fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.15,r));}' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -9; cielo.add(p);
}

// ------------------------------------------------------------------ luz
const hemi = new THREE.HemisphereLight(0xa9b4e6, 0x6a5340, 1.15); escena.add(hemi);
const sol = new THREE.DirectionalLight(0xffe0bd, 2.35); sol.position.set(4.6, 7.2, 3.6); sol.target.position.set(0, .4, 0); sol.castShadow = true; sol.shadow.mapSize.setScalar(Math.min(CELULAR ? 2048 : 4096, render.capabilities.maxTextureSize));
Object.assign(sol.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: .1, far: 24 }); sol.shadow.radius = 4; sol.shadow.bias = -.0006; sol.shadow.normalBias = .018; escena.add(sol, sol.target);
const borde = new THREE.DirectionalLight(0xffb27a, 1.5); borde.position.set(6, 1.6, -5.5); escena.add(borde);

// ------------------------------------------------------------------ montana y personaje
paisaje.add(crearTerreno());
const rocas = pieza(bRocas), repisa = pieza(bSaliente); rocas.material = repisa.material = ROCA; repisa.castShadow = false; escena.add(rocas, repisa);
const LEJOS_MAT = material({ defines: { STANDARD: '', LEJANO: '' } });
const chico = new THREE.Group(), cuerpo = new THREE.Group(), brazo = new THREE.Group(), brazoI = new THREE.Group(), cabeza = new THREE.Group(); chico.add(cuerpo, brazo, brazoI, cabeza); escena.add(chico);
const DEDO = new THREE.Vector3(.154, .549, -.066), DEDOdir = DEDO.clone().normalize(), CARA = new THREE.Vector3(.24, .20, -1).normalize(); let K = armar('orgullo', 'm');
let fase = 0; const cabezaQ = new THREE.Quaternion(), q1 = new THREE.Quaternion(), V1 = new THREE.Vector3(), extraB = new THREE.Quaternion(); const giroBrazo = new THREE.Quaternion(), giroCabeza = new THREE.Quaternion(), ID = new THREE.Quaternion();
function apuntar(dir) { // el brazo y la mirada siguen a la estrella elegida, sin forzar la pose
  if (!dir) { giroBrazo.identity(); giroCabeza.identity(); return; }
  const lim1 = (q, max) => { const a = 2 * Math.acos(lim(Math.abs(q.w), 0, 1)); return a > max ? ID.clone().slerp(q, max / a) : q; };
  giroBrazo.copy(lim1(new THREE.Quaternion().setFromUnitVectors(DEDOdir, dir), .55)); giroCabeza.copy(lim1(new THREE.Quaternion().setFromUnitVectors(CARA, dir), .42));
}
// fauna: zorro y conejos al otro lado de la cima, venados en la pradera
const pon = (bin, x, z, giro, esc = 1, y) => { const m = pieza(bin); m.position.set(x, y ?? suelo(x, z), z); m.rotation.y = giro; m.scale.setScalar(esc); escena.add(m); return m; };
const rayo = new THREE.Raycaster();
const sobreRoca = (x, z) => { rayo.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)); const h = rayo.intersectObjects([rocas, repisa])[0]; return (h ? h.point.y : saliente(x, z)) - .012; };
const AMIGOS = { zorro: pon(bZorro, -.45, .02, -.25, 1.0, sobreRoca(-.45, .02) - .01), conejo: pon(bConejo, -.40, .02, -.3, 1.35, sobreRoca(-.40, .02)) }; for (const k in AMIGOS) AMIGOS[k].visible = false;
// piezas del personaje: cada vertice sabe a que zona pertenece (piel, pelo, casaca...) y se tine al vuelo
const cache = {}, lin8 = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return 2 * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); }), aLin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
// jadeo: el pecho se llena, los hombros suben y el torso se balancea; el brazo sigue apuntando
const JAD = { uJad: { value: 0 } }, CARNE = material(); { const b0 = CARNE.onBeforeCompile; CARNE.onBeforeCompile = s => { b0(s); Object.assign(s.uniforms, JAD); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uJad;attribute vec3 resp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=resp*uJad;'); }; CARNE.customProgramCacheKey = () => 'carne'; }
const DEL_CUERPO = /^(top|correas|mochila|pierna|bufanda|llavero|equipo)/;
function piezaP(n, zonas, espejo = false) {
  const id = n + (espejo ? '|i' : ''); let m = cache[id]; if (!m) { const g = malla(PZ[n]), del = DEL_CUERPO.test(n), nv = g.attributes.position.count, N8 = g.attributes.normal.array; if (del) g.setAttribute('resp', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); if (espejo) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    m = cache[id] = new THREE.Mesh(g, del ? CARNE : PLASTICO); m.castShadow = m.receiveShadow = true; const nor = new Float32Array(nv * 3), zo = new Uint8Array(nv); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) nor[i * 3 + k] = N8[i * 4 + k] / 127; zo[i] = N8[i * 4 + 3]; } m.userData = { orig: g.attributes.color.array.slice(), pos: g.attributes.position.array.slice(), nor, zo, espejo }; }
  const C = m.geometry.attributes.color, Zo = m.userData.zo, o = m.userData.orig, z = zonas.map(aLin); for (let i = 0; i < C.count; i++) { const q = z[Zo[i]] || z[0]; for (let k = 0; k < 3; k++) C.array[i * 4 + k] = Math.min(255, 255 * Math.pow(lin8[o[i * 4 + k]] * q[k], 1 / 2.2)); } C.needsUpdate = true; return m;
}
const gC = new THREE.Vector3(...GORRO.c), gE = [GORRO.x, GORRO.y, GORRO.z].map(v => new THREE.Vector3(...v));
function aplastar(m, si) { // el pelo se mete debajo del gorro
  if (m.userData.gorro === si) return; m.userData.gorro = si; const P = m.geometry.attributes.position, o = m.userData.pos, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromArray(o, i * 3); if (si) { v.sub(gC); const q = gE.map(e => v.dot(e)), h = q[2], l = Math.hypot(q[0] / GORRO.r[0], q[1] / GORRO.r[1], Math.max(0, q[2]) / GORRO.r[2]), t = S(-.005, .03, h), mx = .93; if (l > mx) v.multiplyScalar(1 + (mx / l - 1) * t); v.add(gC); } P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; m.geometry.computeBoundingSphere();
}
const CARAS = { feliz: ['arcoI', 'arcoD', 'risa', 'ceja'], sonriente: ['puntoI', 'puntoD', 'sonrisa', 'ceja', 'pestana'], guino: ['puntoI', 'arcoD', 'risa', 'ceja', 'pestana'], sereno: ['cerrado', 'sonrisa', 'ceja'], neutral: ['puntoI', 'puntoD', 'recta', 'ceja', 'pestana'], asombrado: ['puntoI', 'puntoD', 'oh', 'ceja', 'pestana'], cansado: ['cerrado', 'oh', 'cejaT'], triste: ['puntoI', 'puntoD', 'mueca', 'cejaT', 'pestana', 'lagrima'] }, SOMBREROS = ['gorro', 'gorra', 'chullo'];
export let altoPose = 0;
let turnoV = 0; export let vestido = Promise.resolve();
export function vestir(p) { // si falta bajar una prenda, se queda con la anterior hasta que llegue
  const n = ++turnoV, F = faltan(p); if (!F.length) { vestirYa(p); return; }
  vestido = traerPiezas(F).then(() => { if (n === turnoV) vestirYa(p); });  vestido.catch(() => { });
}
function vestirYa(p) {
  const f = p.base === 'chica' ? 'f' : 'm', X = k => p.extras.includes(k), z = ['#ffffff', p.piel, p.cpelo, p.casaca, p.pantalon, p.mochila, p.botas, p.acento, p.camisa], zm = [...z]; if (X('guantes')) zm[1] = p.acento; for (const g of [cuerpo, brazo, brazoI, cabeza]) g.clear();
  K = armar(p.pose, f); const con = p.bolso !== 'nada', chica = p.bolso === 'pequena';
  const poner = (n, tipo = '', mueve = null) => { const m = piezaP(n, z); m.userData.mueve = mueve; doblarCuerpo(m, K, tipo); cuerpo.add(m); };
  poner(`top_${p.prenda}_${f}`); poner(`pierna_${p.pierna}_${f}`, p.pierna === 'falda' ? 'falda' : ''); const E = f === 'f' && !chica ? { c: [0, 1.20, .118], e: .87, d: [0, .01, p.prenda === 'chaleco' ? .008 : -.010] } : { c: [0, 0, 0], e: 1, d: [0, 0, p.prenda === 'chaleco' ? .012 : f === 'f' ? -.014 : .004] };
  if (con) { poner('mochila_' + p.bolso, 'rigido', E); poner(`correas_${p.prenda}_${f}`); if (X('equipo') && !chica) poner('equipo', 'rigido', E); if (X('llavero')) poner('llavero', 'rigido', chica ? { c: [0, 0, 0], e: 1, d: [-.034, .075, -.022] } : E); } if (X('bufanda')) poner('bufanda', 'rigido', f === 'f' ? { c: [0, 1.46, 0], e: .90, d: [0, 0, 0] } : null);
  for (const [g, B, esp] of [[brazo, K.der, false], [brazoI, K.izq, true]]) { const a = piezaP(`manga_${p.prenda}_${f}`, z, esp), h = piezaP('mano_' + B.m, zm, esp); doblarBrazo(a, K, B, false); doblarBrazo(h, K, B, true); g.add(a, h); g.quaternion.copy(B.q); g.position.copy(B.H); }
  DEDO.copy(punta(K, K.der)); DEDOdir.copy(DEDO).normalize(); chico.scale.setScalar(TALLA[f]); cabeza.scale.setScalar(CABEZA[f]); chico.position.set(0, K.suelo * TALLA[f], K.atras); altoPose = K.alto;
  const pelo = piezaP(p.pelo, z), som = SOMBREROS.find(X); aplastar(pelo, !!som); cabeza.add(piezaP('cabeza_' + f, z), pelo); for (const k of CARAS[p.cara] || CARAS.feliz) if (PZ[k + '_' + f] && !(k === 'pestana' && X('sol'))) cabeza.add(piezaP(k + '_' + f, z)); if (f === 'm' && p.barba !== 'nada') cabeza.add(piezaP(p.barba + '_m', z)); for (const k of ['lentes', 'sol', 'audifonos', 'flor', 'aretes', ...SOMBREROS]) if (X(k)) cabeza.add(piezaP(k, z));
  for (const k in AMIGOS) AMIGOS[k].visible = p.amigo === k; quieto(); render.shadowMap.needsUpdate = true;
}
function quieto(J = 0) { // coloca hombros y cabeza segun la respiracion
  V1.set(0, .0195 * J, .010 * J * .75).applyQuaternion(K.Q); brazo.position.copy(K.der.H).add(V1); brazoI.position.copy(K.izq.H).add(V1); V1.set(0, .0160 * J, .010 * J * .9).applyQuaternion(K.Q); cabeza.position.copy(K.cabeza).add(V1);
}

// ------------------------------------------------------------------ bosque
const lin = h => new THREE.Color(h);
const _HOJA = ['#5d9a2f', '#74a838', '#4c8a3a', '#8fb23a', '#3f7d38', '#6a9a35'].map(lin), _PINO = ['#23674a', '#2c6f4d', '#1f5a45', '#3b7146', '#2a5f3a'].map(lin);
let semMonte; const geo = { tm: bTM, pm: bPM, tl: bTL, pl: bPL }, grupos = {}, bosques = [], ZM = (EJE - 5.1) / ESCP + 5.1; const planta = (tipo, x, z, esc, col, anillo) => { const s = anillo * 100 + Math.floor((Math.atan2(x, -z) / Math.PI + 1) * 12); const k = tipo + '|' + s; (grupos[k] ||= []).push([x, z, esc, col]); };
const heroes = [];
{
  const ocupado = (x, z, e) => heroes.some(h => Math.hypot(h[0] - x, h[1] - z) < (h[2] + e) * 1.0);
  const frenteLibre = (x, z) => { // no tapar a los protagonistas
    const D = OJO0.z - z; if (D < 6) return true; const X = x / D; return !heroes.some(h => { const d = OJO0.z - h[1]; return D < d + 1 && Math.abs(h[0] / d - X) < (h[2] + 1) / d * .9; });
  };
  for (const [r0, r1, paso] of [[24, 64, 1.12], [64, 112, 1.22]]) {
    for (let x = -r1; x < r1; x += paso) for (let z = -r1; z < r1; z += paso) {
      const px = x + entre(-.5, .5) * paso * .9, pz = z + entre(-.5, .5) * paso * .9, r = Math.hypot(px, pz), u = az(), v = az(), w = az(); if (r < r0 || r >= r1) continue;
      if (claro(px, pz) > .45 && u > .03) continue; if (r > 98 && u > (112 - r) / 14) continue; if (Math.hypot(px, pz - ZM) < 45 || Math.abs(Math.atan2(px, -pz)) > 2.45) continue; const pin = fbm(px / FE / 26 + 4, pz / FE / 26, 2) * 1.3 + (v - .5) * .9 > .20; let esc = (.36 + .28 * w * w);
      const tono = fbm(px / 17 + 40, pz / 17, 2); const c = { k: pin ? 'p' : 'h', i: Math.floor(u * 997) % (pin ? 5 : 6), m: 1, l: 0 }; const osc = r < 64 ? .70 : .60; const e2 = 3, lx = (suelo(px - e2, pz) - suelo(px + e2, pz)) / (2 * e2), lz = (suelo(px, pz - e2) - suelo(px, pz + e2)) / (2 * e2), relieve = lim(.92 + lx * 1.3 + lz * .9, .42, 1.45); c.m = relieve * osc * (.82 + .36 * v + tono * .5); if (!pin) c.l = .30;
      planta(pz < 0 && r > 50 && r < 76 ? (pin ? 'pm' : 'tm') : pin ? 'pl' : 'tl', px, pz, esc, c, r < 64 ? 1 : 2);
    }
  }
  // manchones de arboles en los cerros
  for (let i = 0; i < 7000; i++) { const a = az() * 6.283, r = entre(108, 255), x = Math.sin(a) * r, z = -Math.cos(a) * r; const n = fbm(x / 19, z / 19 + 9, 3), y = altura(x, z); if (n < .12 || y < -43 || Math.abs(a - Math.PI) < .5) continue; planta(az() > .4 ? 'tl' : 'pl', x, z, entre(.40, .68), { k: 'c', m: entre(.6, 1.1) }, 3); }
  for (const k in geo) geo[k] = malla(geo[k]);
  const matB = material({ defines: { STANDARD: '', LEJANO: '' } }, .40), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3();
  let total = 0; for (const k in grupos) { const L = grupos[k]; { let q = 9; for (let i = L.length - 1; i > 0; i--) { q = (q * 16807) % 2147483647; const j = q % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } } const im = new THREE.InstancedMesh(geo[k.split('|')[0]], matB, L.length); L.forEach(([x, z, s, c], i) => { p.set(x, suelo(x, z) - .04, z); Q.setFromAxisAngle(Y, (x * 12.9 + z * 7.1) % 6.28); e.set(s, s * (.94 + ((x * 3.7) % 1 + 1) % 1 * .18), s); M.compose(p, Q, e); im.setMatrixAt(i, M); im.setColorAt(i, lin('#ffffff')); }); bosques.push({ im, L, hero: k.endsWith('|0') }); im.computeBoundingSphere(); paisaje.add(im); total += L.length; }
  semMonte = semilla; semilla = 1622026762;
  window.__arboles = total;
}
let matas; const matasT = [];
{ // pasto y florcitas sobre la saliente
  const V = [], N = [], C = []; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .02 + (i % 3) * .03, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .10 + (i % 4) * .03, dx = Math.cos(a) * .06, dz = Math.sin(a) * .06, px = -Math.sin(a) * .012, pz = Math.cos(a) * .012; V.push(x - px, 0, z - pz, x + px, 0, z + pz, x + dx, h, z + dz); N.push(0, 1, .2, 0, 1, .2, 0, 1, .2); for (const k of [70, 70, 235]) C.push(k, k, k, 225); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); const n = MATAS.length, im = matas = new THREE.InstancedMesh(g, material({ side: THREE.DoubleSide }, .9), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3();
  MATAS.forEach(([x, y, z], i) => { p.set(x, y, z); Q.setFromAxisAngle(Y, az() * 6.28); e.setScalar(entre(.7, 1.6)); M.compose(p, Q, e); im.setMatrixAt(i, M); matasT.push([az() > .93 ? 0 : az() > .5 ? 1 : 2, entre(.7, 1.1)]); im.setColorAt(i, lin('#ffffff')); }); im.computeBoundingSphere(); im.receiveShadow = im.castShadow = true; escena.add(im);
}
for (let i = 0, n = 0; i < 4000 && n < 5; i++) { const x = entre(-70, 70), z = -entre(62, 105); if (claro(x, z) < .8) continue; n++; const v = pon(bVenado, x, z, az() * 6.28, .62); v.castShadow = v.receiveShadow = false; v.material = LEJOS_MAT; paisaje.add(v); }

// ------------------------------------------------------------------ texturas dibujadas
const pinta = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; };
const pixeles = (n, f) => pinta(n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++)for (let x = 0; x < n; x++) { const v = f((x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1), o = (y * n + x) * 4; im.data.set([255, 255, 255, 0], o); if (v.length) im.data.set(v.map((q, i) => i < 3 ? lim(q, 0, 1) * 255 : lim(q, 0, 1) * 255), o); else im.data[o + 3] = lim(v, 0, 1) * 255; } g.putImageData(im, 0, 0); });
const TX = { halo: pixeles(128, (x, y) => { const d = Math.hypot(x, y); return Math.max(0, 1 - d) ** 2.2; }), aro: pixeles(256, (x, y) => { const d = Math.hypot(x, y); return Math.exp(-(((d - .93) / .016) ** 2)); }),
  aros: pixeles(256, (x, y) => { const d = Math.hypot(x, y), g = (r, w, k) => k * Math.exp(-(((d - r) / w) ** 2)); return g(.94, .014, .50) + g(.60, .017, .62) + g(.775, .014, .22) + .10 * Math.max(0, 1 - d) + (d < .94 ? .035 : 0); }) };
const sprite = (map, color, op, orden = 3, mezcla = THREE.AdditiveBlending) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity: op, transparent: true, depthWrite: false, blending: mezcla, fog: false, toneMapped: false })); s.renderOrder = orden; return s; };

// ------------------------------------------------------------------ bruma y luces del valle
// vaho de la respiracion
const vahos = []; let sigVaho = 0, yaVaho = false; function vaho(dt, c, J) {
  if (!vahos.length) for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: 0xf2f4fa, opacity: 0, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 2; s.userData.t = 9; escena.add(s); vahos.push(s); }
  if (c > .46 && !yaVaho) { yaVaho = true; const s = vahos[sigVaho++ % 6]; s.userData.t = 0; s.userData.o = new THREE.Vector3(.012, .055, -.165).applyQuaternion(cabeza.quaternion).add(cabeza.position).applyMatrix4(chico.matrix); s.userData.d = new THREE.Vector3(.05, .10, -.30).applyQuaternion(cabeza.quaternion); } if (c < .4) yaVaho = false;
  for (const s of vahos) { const q = (s.userData.t += dt) / 1.25; s.visible = q < 1; if (q < 1) { const w = 1 - (1 - q) ** 2; s.position.copy(s.userData.o).addScaledVector(s.userData.d, w); s.scale.setScalar(.07 + .26 * w); s.material.opacity = .26 * Math.min(1, q * 7) * (1 - q) ** 1.4 * (UN.uNieve.value ? 1.5 : .8); } }
}
const brumas = [];
{
  const nube = k => pixeles(256, (x, y) => { const d = Math.hypot(x, y * 1.0); const n = fbm(x * 1.7 + k * 9, y * 1.25 + k, 4) * 1.25 + .50; return Math.max(0, 1 - d) ** 1.1 * S(.18, .95, n) * 1.25; }), T = [nube(1), nube(2), nube(3), nube(4)]; brumas.T = T;
  const pon = (p, w, h, op, k, calor) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T[k % 4], color: 0xffffff, opacity: op, transparent: true, depthWrite: false, fog: false })); s.position.copy(p); s.scale.set(w, h, 1); s.renderOrder = 1; paisaje.add(s); brumas.push({ s, x: p.x, z: p.z, f: az() * 6.28, v: entre(.5, 1), op, calor }); };
  // [x, y, ancho px, alto px, distancia, opacidad] tomadas de la foto
  for (const [x, y, w, h, D, o] of [[60, 622, 360, 110, 96, .85], [215, 632, 360, 100, 84, .8], [20, 645, 240, 70, 74, .4], [450, 628, 330, 60, 105, .42], [1240, 655, 360, 130, 78, .8], [1420, 632, 380, 120, 88, .8], [1130, 655, 260, 70, 92, .4], [1330, 690, 260, 60, 64, .3], [900, 585, 330, 60, 190, .5], [980, 566, 380, 56, 250, .5], [1180, 560, 240, 46, 250, .42], [560, 520, 380, 52, 300, .5], [230, 520, 420, 44, 300, .5], [690, 486, 260, 40, 380, .45], [960, 468, 300, 34, 520, .5], [1260, 455, 300, 26, 600, .5], [940, 440, 260, 26, 640, .4], [860, 545, 200, 40, 290, .35]])
    { const d = dirFoto(x, y), hs = alSuelo(x, y), t = Math.min(D * 1.6 / -d.z, (hs ? hs.t : 1e4) * .90); pon(OJO0.clone().addScaledVector(d, t), w * t * -d.z / F * .8, h * t * -d.z / F * .7, o * .46, Math.floor(az() * 4), S(500, 1400, x) * .8); }
  // jirones de nube que rozan la pared: dan escala
  for (let i = 0; i < 22; i++) { const lado = i % 2 ? 1 : -1, th = lado * entre(.30, 1.5), y = i < 6 ? entre(4, 24) : entre(-95, -14), w = entre(22, 52), R = radio(y, th) + w * .34, x = Math.sin(th) * R, z = EJE - Math.cos(th) * R; if (Math.hypot(x, z) < 34) continue; pon(new THREE.Vector3(x, y, z), w, w * entre(.20, .32), entre(.30, .52), i, .3); const q = brumas[brumas.length - 1]; q.cerca = 1; escena.add(q.s); }
}
let luces;
{ // pueblo: hileras de luces siguiendo el rio
  const L = [], camino = (pts, n, ruidoPx) => { for (let i = 0; i < n; i++) { const t = az() * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k; const h = alSuelo(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f + entre(-1, 1) * ruidoPx * 1.8, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f + entre(-.6, .6) * ruidoPx); if (h && h.t < 1500) L.push([h.p.x, h.p.y + .9, h.p.z, h.t]); } };
for (let i = 0; i < 330; i++) { const d = 262 + 420 * az() ** 1.15, [vx, vz] = valle(d), f = (az() + az() + az() - 1.5) * (3 + 7 * az()), x = vx + f, z = vz + entre(-2, 2); L.push([x, altura(x, z) + .35, z, 1]); }
  for (const [cx, cz, n, q] of [[-92, -172, 34, 7], [-46, -212, 26, 6], [112, -168, 30, 7], [150, -250, 26, 9], [-150, -120, 24, 8], [160, -60, 22, 8]]) for (let i = 0; i < n; i++) { const x = cx + (az() + az() - 1) * q, z = cz + (az() + az() - 1) * q; L.push([x, altura(x, z) + .35, z, 1]); }
  const P = new Float32Array(L.flatMap(l => l.slice(0, 3))), T = new Float32Array(L.flatMap(l => [entre(.6, 1.25), az() * 6.28])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('t', new THREE.BufferAttribute(T, 2));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo, escalaPx }, vertexShader: 'attribute vec2 t;varying float b;uniform float tiempo,escalaPx,nivel;void main(){b=t.x*(.88+.12*sin(tiempo*2.+t.y))*step(nivel,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0004*gl_Position.w;gl_PointSize=3.5*escalaPx*t.x;}', fragmentShader: 'varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;float n=smoothstep(.42,.12,r),h=pow(max(0.,1.-r),2.);gl_FragColor=vec4(mix(vec3(1.,.55,.20),vec3(1.,.80,.48),n),(n*.85+h*.55)*b);}' })); pts.frustumCulled = false; pts.renderOrder = 2; paisaje.add(pts); luces = pts; pts.material.uniforms.nivel = { value: -99 };
}
// luciernagas entre los arboles y aves
let luciernagas; {
  const n = 90, P = new Float32Array(n * 3), T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const z = entre(-1.5, 15), x = entre(-1, 1) * (2.5 + z * .5); P.set([x, Math.max(saliente(x, z), -1.2) + entre(.4, 2.4), z], i * 3); T.set([entre(.7, 1.2), az() * 6.28], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('t', new THREE.BufferAttribute(T, 2)); luciernagas = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo, escalaPx }, vertexShader: 'attribute vec2 t;varying float b;uniform float tiempo,escalaPx;void main(){vec3 p=position;p+=vec3(sin(tiempo*.5+t.y),sin(tiempo*.7+t.y*2.)*.5,cos(tiempo*.4+t.y))*.7;b=smoothstep(.1,.9,sin(tiempo*.9+t.y*5.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=5.*escalaPx*t.x;}', fragmentShader: 'varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.86,.45,pow(max(0.,1.-r),2.)*b*.8);}' })); luciernagas.frustumCulled = false; luciernagas.renderOrder = 2; escena.add(luciernagas);
}
const aves = []; {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -.24, 0, .02, .20, 1.25, .12, .20, 0, 0, -.24, -1.25, .12, .20, 0, .02, .20]), 3)); g.computeVertexNormals(); const m = new THREE.MeshLambertMaterial({ color: 0x8a86a0, side: THREE.DoubleSide }); m.onBeforeCompile = s => Object.assign(s.uniforms, AIRE);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(g.clone(), m); escena.add(b); aves.push({ b, i, g: i < 5 ? 0 : 1, f: az() * 6 }); }
}

// ------------------------------------------------------------------ estrellas con mensaje
const RAD = 3500, tam = px => px * RAD / F; // tamano en pixeles de la foto
export const estrellas = []; const figuras = [], POLVO = new THREE.BufferGeometry(); { const P = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .62 + (i * .37 % 1) * .42; P.push(Math.cos(a) * r, Math.sin(a) * r, i); } POLVO.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); }
const colorT = c => new THREE.Color(...COLORES[c][1]).lerp(new THREE.Color(1, 1, 1), .12);
// o: { forma, color, aros, halo, fig, efecto, capa, msg }
export function crearEstrella(dir, px, o) {
  const g = new THREE.Group(), forma = o.forma || 'destello', dest = forma === 'destello', col = o.color || 'oro', tinte = colorT(col); px *= dest ? 1.32 : 1.5; g.position.copy(dir).multiplyScalar(RAD);
  const s = sprite(txForma(forma, col), 0xffffff, 1, 4, dest ? THREE.AdditiveBlending : THREE.NormalBlending), h = sprite(TX.halo, tinte, o.halo ?? .28, 3); s.scale.setScalar(tam(px)); h.scale.setScalar(tam(px * 2.1)); g.add(h, s); let a = null, polvo = null;
  if (o.aros) { a = sprite(TX.aros, tinte.clone().lerp(new THREE.Color(1, 1, 1), .55), .8, 3); a.scale.setScalar(tam(o.aros)); g.add(a); }
  if (o.efecto === 'polvo') { polvo = new THREE.Points(POLVO, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo, escalaPx, R: { value: tam(px) * ESC }, c: { value: tinte } }, vertexShader: 'uniform float tiempo,escalaPx,R;varying float a;void main(){float i=position.z,w=tiempo*(.25+fract(i*.37)*.3);mat2 m=mat2(cos(w),sin(w),-sin(w),cos(w));vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=m*position.xy*R*(1.+.12*sin(tiempo+i));a=.35+.65*pow(.5+.5*sin(tiempo*2.2+i*1.9),3.);gl_Position=projectionMatrix*v;gl_PointSize=escalaPx*(3.+3.5*fract(i*.61));}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(c,vec3(1.),.4),a*pow(max(0.,1.-r),1.5));}' })); polvo.frustumCulled = false; polvo.renderOrder = 4; g.add(polvo); }
  cielo.add(g); const e = { g, s, h, a, polvo, dir: dir.clone(), px, f: (dir.x * 91 + dir.y * 57) % 6.28, hov: 0, sel: 0, vis: 1, visM: 1, haloOp: o.halo ?? .28, aros: o.aros || 0, latido: o.efecto === 'latido', dest, ...o }; estrellas.push(e); return e;
}
const lineaMat = (fig, tinte = [1, .95, .86], px = 1.75) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { u: fig.u, prog: fig.prog, escalaPx, tiempo, c: { value: new THREE.Vector3(...tinte) } }, vertexShader: `attribute float k;varying float a;uniform float escalaPx,u,tiempo,prog;void main(){a=u*(.8+.2*sin(tiempo*3.+k*30.)*step(.9,u))*step(k,prog);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,(${px.toFixed(2)}+u*.6)*escalaPx);}`, fragmentShader: 'varying float a;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.45,r));}' });
const puntos = (P, K, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = 3; cielo.add(p); return p; };
const trazar = (P, K, a, b, k0, k1, paso) => { const ang = a.angleTo(b), n = Math.max(3, Math.round(ang * F / paso)); for (let i = 1; i < n; i++) { const t = i / n, q = a.clone().lerp(b, t).normalize().multiplyScalar(RAD); P.push(q.x, q.y, q.z); K.push(k0 + (k1 - k0) * t); } };
// el mensaje entero escrito en el cielo, letra por letra
export function crearLetrero(dir, texto, o) {
  const T = escribir(texto), an = [250, 330, 430][o.tam ?? 1], u = Math.min(an / Math.max(T.W, 20), 6.2) / F, der = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), arr = new THREE.Vector3().crossVectors(der, dir).normalize(), en = v => dir.clone().addScaledVector(der, v[0] * u).addScaledVector(arr, v[1] * u).normalize();
  const fig = { u: { value: .95 }, prog: { value: 1 }, hov: 0, base: .95, capa: o.capa }, tinte = colorT(o.color).lerp(new THREE.Color(1, 1, 1), .45), P = [], K = [], P2 = [], K2 = []; for (const [a, b] of T.S) trazar(P, K, en(a), en(b), a[2] / T.n, (b[2] + .9) / T.n, 1.5); const vistos = new Set(); for (const v of T.V) { const id = v.join(); if (vistos.has(id)) continue; vistos.add(id); const q = en(v).multiplyScalar(RAD); P2.push(q.x, q.y, q.z); K2.push(v[2] / T.n); }
  const l = puntos(P, K, lineaMat(fig, tinte.toArray(), 1.55)), m = puntos(P2, K2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u: fig.u, prog: fig.prog, escalaPx, tiempo, map: { value: txForma('destello', o.color) }, w: { value: Math.min(Math.max(u * F * 2.5, 6.5), 12) } }, vertexShader: 'attribute float k;varying float a;uniform float escalaPx,u,tiempo,prog,w;void main(){float n=smoothstep(0.,.05,prog-k);a=n;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=escalaPx*w*(.85+.25*sin(tiempo*2.+k*71.+position.x)+u*.35)*(1.+(1.-smoothstep(0.,.12,prog-k))*n*1.6);}', fragmentShader: 'uniform sampler2D map;varying float a;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(t.rgb,t.a*a);}' }));
  figuras.push(fig); const e = { g: null, piezas: [l, m], figura: fig, fig, dir: dir.clone(), der, arr, caja: [T.W * u / 2 + .012, T.H * u / 2 + .016], px: 40, hov: 0, sel: 0, vis: 1, visM: 1, f: 0, ...o }; estrellas.push(e); return e;
}
function figura(nodos, lineas, dirDe, o) { // constelacion
  const fig = { u: { value: .66 }, prog: { value: 1 }, hov: 0, base: o.decor ? .5 : .66, capa: o.capa }; figuras.push(fig); const D = nodos.map(n => dirDe(n[0], n[1])); let mayor = 0; nodos.forEach((n, i) => { if ((n[2] || 0) > (nodos[mayor][2] || 0)) mayor = i; }); const lista = [];
  nodos.forEach((n, i) => lista.push(crearEstrella(D[i], (n[2] || 14) * (o.decor ? .85 : 1), { forma: o.forma, color: o.col(n[3], i), fig, halo: o.decor ? .10 : .2, capa: o.capa, msg: o.msg, principal: i === mayor })));
  if (o.lineas) { const P = [], K = []; for (const [a, b] of lineas) trazar(P, K, D[a], D[b], 0, 0, 2.7); fig.piezas = [puntos(P, K, lineaMat(fig))]; } return lista[mayor];
}
export function vaciar(capa) { for (let i = estrellas.length - 1; i >= 0; i--) { const e = estrellas[i]; if (e.capa !== capa) continue; for (const p of e.g ? [e.g] : e.piezas) { cielo.remove(p); p.traverse(q => { q.material?.dispose?.(); }); } estrellas.splice(i, 1); if (activa === e) activa = null; if (sobre === e) sobre = null; } for (let i = figuras.length - 1; i >= 0; i--) if (figuras[i].capa === capa) { for (const p of figuras[i].piezas || []) { cielo.remove(p); p.material.dispose(); p.geometry.dispose(); } figuras.splice(i, 1); } }
export const dirAng = (a, e) => { a *= Math.PI / 180; e *= Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }, aAng = d => [Math.atan2(d.x, -d.z) * 180 / Math.PI, Math.asin(d.y / d.length()) * 180 / Math.PI];
// el cielo nace vacio: el polvo de estrellas de fondo crece con cada persona que deja la suya (n = cuantas; Infinity = portada)
let cuantas = 0; export function llenar(n = cuantas) { cuantas = n; n === Infinity ? puntosCielo.setDrawRange(0, 10500) : puntosCielo.setDrawRange(1500, Math.min(9000, Math.round(n * 260))); }
// portada: muchas estrellas comunes repartidas por todo el cielo
export function cieloLleno() { let sem = 7; const al = () => (sem = sem * 16807 % 2147483647) / 2147483647, L = []; for (let i = 0; i < 4000 && L.length < (W < 720 ? 150 : 250); i++) { const a = (al() * 2 - 1) * (W < 720 ? 26 : 68), e = 5 + 58 * al() ** 1.15, d = dirAng(a, e); if ((Hh <= 480 && W > Hh ? a > -55 && a < -22 && e > 8 && e < 24 : Math.abs(a) < 9 && e > 17 && e < 31) || L.some(q => q.angleTo(d) < (W < 720 ? .043 : .049)) || estrellas.some(q => q.dir.angleTo(d) < .07)) continue; L.push(d); const g = al(); crearEstrella(d, g > .93 ? 30 : g > .72 ? 20 : 9 + 8 * al(), { forma: 'destello', color: al() > .38 ? 'oro' : 'azul', capa: 'adorno', msg: null, halo: g > .72 ? .35 : .14, aros: g > .965 ? 44 : 0 }); } }
// la estrella que deja una persona
// en un celular vertical el cielo es angosto: lo que la gente puso a los lados se acerca al centro para que todo quede a la vista
export const estrecho = () => W < 720 && Hh > W;
const ANG = .42, TOPE_A = 60, RESTO = (180 - TOPE_A * ANG) / (180 - TOPE_A), GR = 180 / Math.PI, signo = (a, v) => a < 0 ? -v : v;
export const aVista = ([a, e], forma) => { if (!estrecho() || forma === 'mensaje') return [a, e]; const s = Math.abs(a); return [signo(a, s <= TOPE_A ? s * ANG : TOPE_A * ANG + (s - TOPE_A) * RESTO), e]; };
export const aGuardar = ([a, e], forma) => { if (!estrecho() || forma === 'mensaje') return [a, e]; const s = Math.abs(a), c = TOPE_A * ANG; return [signo(a, s <= c ? s / ANG : TOPE_A + (s - c) / RESTO), e]; };
const estorba = (d, rad) => { for (const e of estrellas) { if (!e.rad && !e.caja) continue; const g = d.angleTo(e.dir) * GR; if (e.caja ? Math.abs(Math.asin(lim(d.dot(e.der), -1, 1))) < e.caja[0] + rad / GR && Math.abs(Math.asin(lim(d.dot(e.arr), -1, 1))) < e.caja[1] + rad / GR && g < 60 : g < (rad + e.rad) * .94) return true; } return false; };
function acomodar(v, rad) { // el hueco más cercano a donde la dejaron, sin encimarse con otra
  const frente = Math.abs(v[0]) <= 21.5, borde = 14.6 - rad; if (frente) v = [lim(v[0], -borde, borde), v[1]]; if (!estorba(dirAng(...v), rad)) return v; for (const techo of [Hh < 720 ? 18.5 : 20.5, 34, 60]) for (let q = .8; q < 40; q += .8) { const n = Math.ceil(q * 7); let m = null, mejor = 9e9; for (let i = 0; i < n; i++) { const t = i / n * 6.2832 + q, a = v[0] + Math.cos(t) * q, e = v[1] + Math.sin(t) * q; if (e < 7 || e > techo || (frente && Math.abs(a) > borde)) continue; if (estorba(dirAng(a, e), rad)) continue; const c = Math.abs(e - 12); if (c < mejor) { mejor = c; m = [a, e]; } } if (m) return m; } return v;
}
export function ponerEstrella(m, capa = 'reales') {
  const chica = capa !== 'adorno' && estrecho(), px = [28, 40, 56][m.tam] * (chica ? .84 : 1), rad = px * (m.efecto === 'aros' ? 1.55 * (m.forma === 'destello' ? 1 : 1.35) / 2 : .8) / F * GR; let v = chica ? aVista(m.pos, m.forma) : m.pos; if (chica && capa !== 'borrador' && m.forma !== 'mensaje') v = acomodar(v, rad); const dir = dirAng(v[0], v[1]); if (m.forma === 'mensaje') return crearLetrero(dir, m.cielo || m.msg || 'Te quiero', { color: m.color, tam: m.tam, capa, msg: m });
  return crearEstrella(dir, px, { rad: capa === 'borrador' ? 0 : rad, puesta: dirAng(m.pos[0], m.pos[1]), forma: m.forma, color: m.color, efecto: m.efecto, aros: m.efecto === 'aros' ? px * 1.55 * (m.forma === 'destello' ? 1 : 1.35) : 0, halo: .5, capa, msg: m });
}
export const conMensaje = () => { const v = new Map(); for (const e of estrellas) if (e.msg && (!v.has(e.msg) || e.px > v.get(e.msg).px)) v.set(e.msg, e); return [...v.values()].sort((a, b) => Math.atan2(a.dir.x, -a.dir.z) - Math.atan2(b.dir.x, -b.dir.z)); };
export function lugarLibre(letrero) { // busca un hueco del cielo lejos de las demas estrellas
  const cand = letrero ? [[27, 9.5], [-25, 9.5], [24, 22], [-20, 24], [50, 12], [-50, 12], [72, 14], [-72, 14], [48, 27], [-48, 27], [0, 34], [80, 30], [-80, 30]] : [[8.5, 10.5], [-7, 11], [15, 10], [-13.5, 13], [16, 15], [-14, 7], [22, 11.5], [-20.5, 10], [23, 16], [-21, 15.5], [28.5, 9], [-27.5, 12], [30, 14], [-28, 7]]; if (!letrero) for (const a of [15, 21, -20, 27, -26, 31, -31, 10, -14, 36, -36, 44, -44, 52, -52, 60, -60, 70, -70, 80, -80]) for (const e of [9, 14, 5.5, 18.5, 24]) cand.push([a, e]);
  if (!letrero && estrecho()) { const l = [[13, 15], [-15, 14.5], [25, 12], [-26, 11], ...cand].find(c => { const v = aVista(c); return Math.abs(v[0]) < 11 && c[1] < 19 && !estorba(dirAng(...v), 3.3); }); return l || aGuardar(acomodar([5, 15], 3.3)); }
  let m = cand[0], mejor = -1; cand.forEach((c, i) => { const d = dirAng(...c); let q = 9; for (const e of estrellas) if (e.capa !== 'borrador') q = Math.min(q, d.angleTo(e.puesta || e.dir) - (e.caja ? e.caja[0] * .9 : 0)); q = Math.min(q, letrero ? .20 : .11) - i * .0012 - (letrero ? 0 : Math.random() * .012); if (q > mejor) { mejor = q; m = c; } }); return m;
}

// efectos del clic
const ondas = [0, 1, 2].map(i => { const s = sprite(TX.aro, 0xffe6bf, 0, 5); s.visible = false; cielo.add(s); return s; }), flash = sprite(TX.halo, 0xffe2b0, 0, 5); flash.visible = false; cielo.add(flash);
const NC = 46, chispas = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { p: { value: 2 }, escalaPx }, vertexShader: 'attribute vec4 k;uniform float p,escalaPx;varying float a;void main(){float q=clamp(p*1.25-k.w*.25,0.,1.);float e=1.-pow(1.-q,3.);vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=k.xy*e;v.y-=k.z*q*q*.35;a=(1.-q)*step(.001,q);gl_Position=projectionMatrix*v;gl_PointSize=escalaPx*(2.+5.*fract(k.w*9.))*(1.-q*.5);}', fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.86,.60,a*pow(max(0.,1.-r),1.4));}' }));
{ const K = new Float32Array(NC * 4); for (let i = 0; i < NC; i++) { const a = i / NC * 6.283 + entre(-.1, .1), r = tam(entre(30, 105)); K.set([Math.cos(a) * r * ESC, Math.sin(a) * r * ESC, r * ESC, az()], i * 4); } chispas.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NC * 3), 3)); chispas.geometry.setAttribute('k', new THREE.BufferAttribute(K, 4)); chispas.frustumCulled = false; chispas.renderOrder = 6; cielo.add(chispas); }
const NT = 44, estela = Array.from({ length: NT }, (_, i) => { const s = sprite(i ? TX.halo : txForma('destello', 'oro'), i ? 0xffc680 : 0xffffff, 0, 6); s.visible = false; escena.add(s); return s; });
const brillo = sprite(TX.halo, 0xffcf8f, 0, 6); escena.add(brillo);

// ------------------------------------------------------------------ camara: girar, acercar, mirar al cielo
const vista = { yaw: 0, pitch: PITCH0, dist: DIST0, vy: 0, vp: 0, ox: 0, oy: 0, alto: 0, zoom: 1 }, meta = { yaw: null, pitch: null, dist: DIST0, ox: 0, oy: 0, alto: 0, zoom: 1 };
export const margen = { x: 0, y: 0 }; // espacio que ocupan los paneles
const PMIN = -.92, PMAX = 1.05;
const choca = (x, y, z) => dentroMonte(x, y, z, 1.6) || dentroSaliente(x, y, z, .35);
function colocar() {
  // al dar la vuelta la camara se aleja: se ve la saliente y la montana entera detras
  const cr = S(3.5, 4.9, vista.dist), fr = S(.22, .92, (1 - Math.cos(vista.yaw)) / 2) * cr, la = Math.sin(vista.yaw) ** 2 * cr, D = vista.dist * (1 + 2.9 * fr + .75 * la), oy = OBJ.y + vista.alto + 1.1 * fr;
  const p = vista.pitch + .185 * fr, e = lim(-p, -.26, .92), c = Math.cos(e), dx = Math.sin(vista.yaw) * c, dy = Math.sin(e), dz = Math.cos(vista.yaw) * c; let d = 1.2; for (const paso = Math.max(.12, D / 90); d < D; d += paso) if (choca(OBJ.x + dx * (d + paso), oy + dy * (d + paso), OBJ.z + dz * (d + paso))) break; d = Math.min(d, D);
  vista.lib = vista.lib === undefined ? d : d < vista.lib ? d : vista.lib + (d - vista.lib) * .12; if (vista.lib > D) vista.lib = D; camara.position.set(OBJ.x + dx * vista.lib, oy + dy * vista.lib, OBJ.z + dz * vista.lib); { const s = saliente(camara.position.x, camara.position.z); if (camara.position.y > s - .6 && camara.position.y < s + .7) camara.position.y = s + .7; }
  const q = Math.cos(p); camara.lookAt(camara.position.x - Math.sin(vista.yaw) * q, camara.position.y + Math.sin(p), camara.position.z - Math.cos(vista.yaw) * q); cielo.position.copy(camara.position);
}
let W = 1, Hh = 1, calidad = 1, fovBase = FOV;
// resolucion de dibujo: por encima de la pantalla si el equipo puede
let modoCal = 'auto', accion = 0; const despertar = () => { accion = performance.now(); }, proporcion = () => { const d = devicePixelRatio || 1, px = innerWidth * innerHeight, tope = m => Math.sqrt(m * 1e6 / px); if (TEST && !/hd/.test(location.search)) return 1; return modoCal === 'maxima' ? Math.min(Math.max(2, d), 3, Math.max(1, tope(16))) : modoCal === 'ligera' ? Math.min(d, 1) : Math.max(Math.min(1, d), Math.min(Math.max(1.5, Math.min(d, 2)), Math.max(1, tope(9))) * calidad); };
let arbolesMax = 1;
export function calidadGrafica(v, inicio) { const g = inicio && v === 'auto' ? recordado : { c: 1, a: 1 }; modoCal = v; calidad = g.c; arbolesMax = g.a; medir(); }
function medir() {
  W = innerWidth; Hh = innerHeight; const a = W / Hh; camara.aspect = a; fovBase = a >= 1.25 ? FOV : FOV + (62 - FOV) * S(1.25, .5, a); camara.fov = 2 * Math.atan(Math.tan(fovBase * Math.PI / 360) * vista.zoom) * 180 / Math.PI;
  render.setPixelRatio(proporcion()); render.setSize(W, Hh, false); escalaPx.value = render.getPixelRatio() * lim(Hh / 864, .62, 1.5) * Math.tan(FOV / 2 * Math.PI / 180) / Math.tan(camara.fov / 2 * Math.PI / 180) ** .5 * .92 / .64; escalaPx.value = render.getPixelRatio() * lim(Hh / 864, .7, 1.6);
  camara.updateProjectionMatrix(); pedir();
}
function desplazar() { if (Math.abs(vista.ox) < .3 && Math.abs(vista.oy) < .3) camara.clearViewOffset(); else camara.setViewOffset(W, Hh, vista.ox, vista.oy, W, Hh); }

// ------------------------------------------------------------------ luna, fugaces, lago y cosas que caen
const luna = new THREE.Group(); let lunaS, lunaH; { luna.position.copy(dirFoto(232, 158)).multiplyScalar(3650); lunaH = sprite(TX.halo, 0xffffff, .38, -8); lunaH.scale.setScalar(3650 / F * 330); lunaS = sprite(TX.halo, 0xffffff, 1, -7, THREE.NormalBlending); lunaS.scale.setScalar(3650 / F * 84); luna.add(lunaH, lunaS); cielo.add(luna); luna.visible = false; }
const texLuna = llena => pinta(256, (g, n) => { const im = g.createImageData(n, n), cr = [[-.35, -.3, .24], [.28, .12, .30], [-.12, .42, .20], [.42, -.42, .16], [-.55, .18, .13], [.05, -.62, .12]]; for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * 1.04, y = ((j + .5) / n * 2 - 1) * 1.04, d = Math.hypot(x, y), z = Math.sqrt(Math.max(0, 1 - d * d)); let l = .86 + .14 * (-x * .3 - y * .5 + z * .5), a = S(1.0, .975, d); for (const [cx, cy, r] of cr) { const q = Math.hypot(x - cx, y - cy) / r; l -= .13 * S(1.05, .8, q); } if (!llena) { const q = Math.hypot(x - .42, y + .20); a *= S(.93, 1.0, q); } im.data.set([255 * Math.min(1, l * 1.02), 250 * Math.min(1, l), 232 * Math.min(1, l), 255 * a], (j * n + i) * 4); } g.putImageData(im, 0, 0); });
const LUNAS = {}; let hayFugaz = 1, hayFig = 0; const fugaz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { p: { value: 2 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float p;void main(){float c=p*1.5-.1;float x=v.x-c;float t=x<0.?exp(x*5.):exp(-x*90.);float w=abs(v.y-.5)*2.;float g=(1.-w)*exp(-w*w*(8.+30.*max(0.,-x)));gl_FragColor=vec4(1.,.95,.85,t*g*smoothstep(1.,.7,p)*smoothstep(0.,.1,p)*step(x,.05)*.95);}' })); fugaz.renderOrder = -6; fugaz.frustumCulled = false; fugaz.visible = false; cielo.add(fugaz); let sigFugaz = 5, tF = 9;
const lago = new THREE.Mesh(new THREE.RingGeometry(70, 900, 160, 24), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...AIRE, rampa: matCielo.uniforms.rampa, tiempo }, vertexShader: `varying vec3 w;varying vec3 cm;void main(){vec3 g=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(g,1.);vec3 o=vec3(0.,1.5,5.1);w=(g-o)/${ESCP}.+o;cm=(cameraPosition-o)/${ESCP}.+o;}`, fragmentShader: `varying vec3 w;varying vec3 cm;uniform sampler2D rampa;uniform float tiempo;uniform vec3 uAF,uAC,uBF,uBC;float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 v=w-cm;float d=length(v);v/=d;float r1=vn(w.xz*vec2(.10,.30)+tiempo*vec2(.05,.12)),r2=vn(w.xz*vec2(.32,.9)-tiempo*vec2(.1,.05));vec3 n=normalize(vec3((r1-.5)*.10,1.,(r2-.5)*.10));vec3 q=reflect(v,n);float a=atan(q.x,-q.z),k=(a-.75)/.74,c=exp(-k*k),e=degrees(asin(clamp(abs(q.y),0.,1.)));vec3 s=texture2D(rampa,vec2(c*.996+.002,sqrt(e/90.))).rgb;float fr=.35+.6*pow(1.-clamp(-v.y,0.,1.),3.);vec3 col=mix(vec3(.07,.15,.21),s*1.06,fr);col+=smoothstep(.80,.95,r2*r1*1.6)*.10;float k2=(atan(v.x,-v.z)-.75)/.74;col=mix(col,mix(uAF,uAC,exp(-k2*k2)),1.-exp(-d/1500.));gl_FragColor=vec4(col,1.);}` })); lago.rotation.x = -Math.PI / 2; lago.position.y = -40.6; lago.visible = false; paisaje.add(lago);
let caida; { const n = 620, P = new Float32Array(n * 3), T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P.set([Math.random() * 26 - 13, Math.random() * 11, Math.random() * 26 - 13], i * 3); T.set([Math.random(), Math.random()], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('t', new THREE.BufferAttribute(T, 2)); caida = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tiempo, escalaPx, tipo: { value: 0 }, c1: { value: new THREE.Vector3() }, c2: { value: new THREE.Vector3() }, foc: { value: 1 } }, vertexShader: 'attribute vec2 t;uniform float tiempo,escalaPx,tipo,foc;varying float gi,k,al;void main(){float vel=tipo<.5?.55:.38;vec3 p=position;p.y=mod(p.y-tiempo*vel*(.7+t.x*.6),11.)-4.5;p.x=mod(p.x+tiempo*.22+sin(tiempo*.8+t.y*9.)*.35+13.,26.)-13.;p.z+=cos(tiempo*.6+t.x*9.)*.4;gi=tiempo*(.6+t.x)*(t.y>.5?1.:-1.)+t.y*6.28;k=t.x;vec4 v=modelViewMatrix*vec4(p,1.);al=smoothstep(.8,2.2,-v.z)*smoothstep(16.,9.,-v.z)*smoothstep(-4.5,-3.5,p.y);gl_Position=projectionMatrix*v;gl_PointSize=clamp(foc*(tipo<.5?.030+.028*t.y:.052+.03*t.y)/-v.z,1.5,60.);}', fragmentShader: 'uniform float tipo;uniform vec3 c1,c2;varying float gi,k,al;void main(){vec2 q=(gl_PointCoord-.5)*2.;float a;vec3 c=mix(c1,c2,k);if(tipo<.5){a=smoothstep(1.,.25,length(q));}else{q=mat2(cos(gi),sin(gi),-sin(gi),cos(gi))*q;q.y*=1.55+.9*abs(sin(gi*.7));float w=length(q*vec2(1.,1.+.35*q.x));a=smoothstep(.95,.80,w);c*=.86+.22*q.y;}gl_FragColor=vec4(c,a*al);}' })); caida.frustumCulled = false; caida.renderOrder = 2; caida.visible = false; escena.add(caida); }
function caer(dt) { caida.material.uniforms.foc.value = render.getPixelRatio() * Hh / 2 / Math.tan(camara.fov * Math.PI / 360); if (!hayFugaz || calma) { fugaz.visible = false; return; } tF += dt; if (tF > sigFugaz) { tF = 0; sigFugaz = 3.5 + Math.random() * 6; const a = -vista.yaw * 180 / Math.PI + (Math.random() - .5) * 60, e = 12 + Math.random() * 16; fugaz.position.copy(dirAng(a, e)).multiplyScalar(3600); fugaz.scale.set(tam(260 + Math.random() * 160), tam(7), 1); fugaz.up.set(0, 1, 0); fugaz.lookAt(0, 0, 0); fugaz.updateMatrix(); fugaz.quaternion.copy(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), fugaz.position, new THREE.Vector3(0, 1, 0)))); fugaz.rotateZ((Math.random() < .5 ? -.45 : Math.PI + .45) + (Math.random() - .5) * .3); } fugaz.material.uniforms.p.value = tF / .95; fugaz.visible = tF < .95; }

// ------------------------------------------------------------------ aplicar personalizacion
const v3de = a => new THREE.Vector3(...a);
let vias = 0, uVia = 0; const verVia = v => { uVia = v; if (v && !vias) { vias = 1; const U = matCielo.uniforms, ya = () => { if (++vias === 3) U.uVia.value = uVia; }; U.via.value = tex(viaURL, ya); U.polvo.value = tex(polvoURL, ya); } matCielo.uniforms.uVia.value = vias >= 3 ? v : 0; }; // la imagen de la Vía Láctea es enorme: solo se baja si alguien la elige
export function pintarCielo(c, e) {
  const t = CIELOS[c.tono], L = VALLES[e.valle].b; matCielo.uniforms.rampa.value.dispose(); const R = rampaCielo(t.frio, t.calido); matCielo.uniforms.rampa.value = R; lago.material.uniforms.rampa = matCielo.uniforms.rampa; verVia(t.via * c.via + (t.via < .3 ? Math.max(0, c.via - 1) * .8 : 0)); matCielo.uniforms.uTinte.value.set(...t.tinte); matCielo.uniforms.uAur.value = t.aurora;
  AIRE.uAF.value.set(...t.aire[0]); AIRE.uAC.value.set(...t.aire[1]); AIRE.uBF.value.set(...t.bruma[0]); AIRE.uBC.value.set(...t.bruma[1]); AIRE.uBn.value.set(...L); TERR.uSol.value = t.ras ?? 1;
  hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; sol.color.set(t.sol[0]); sol.intensity = t.sol[1]; borde.color.set(t.borde[0]); borde.intensity = t.borde[1];
  const a = lin(t.nube[0]), b = lin(t.nube[1]); for (const q of brumas) { q.s.material.color.copy(a).lerp(b, q.calor); q.s.visible = e.valle !== 'despejado' && (e.valle !== 'lago' || q.cerca || q.s.position.length() < 200) || !!q.cerca; }
  llenar(); luna.visible = c.luna !== 'sin'; if (luna.visible) { const m = LUNAS[c.luna] ||= texLuna(c.luna === 'llena'); lunaS.material.map = m; lunaS.material.needsUpdate = true; lunaH.material.opacity = c.luna === "llena" ? .5 : .16; } hayFugaz = c.fugaz; reflejar();
}
let lugarYa = null; const colorear = ({ im, L }, e) => { const l = LUGARES[e.lugar], H = l.hoja.map(lin), P = l.pino.map(lin), lj = lin(l.lejos), ce = lin(l.cerro), c = new THREE.Color(); L.forEach((q, i) => { const o = q[3]; if (o.hex && e.lugar === 'valle') c.set(o.hex); else if (o.k === 'c') c.copy(ce).multiplyScalar(o.m); else { c.copy(o.k === 'p' ? P[o.i % P.length] : H[o.i % H.length]).multiplyScalar(o.hex ? 1.12 : o.m); if (o.l) c.lerp(lj, o.l); } im.setColorAt(i, c); }); im.instanceColor.needsUpdate = true; im.count = Math.ceil(L.length * l.dens * arbolesMax); };
export function pintarLugar(e) {
  lugarYa = e; const l = LUGARES[e.lugar], c = new THREE.Color(); for (const b of bosques) colorear(b, e);
  matasT.forEach(([k, m], i) => matas.setColorAt(i, c.set(l.mata[k]).multiplyScalar(m))); matas.instanceColor.needsUpdate = true; matas.visible = !l.nieve; UN.uNieve.value = TERR.uNieve.value = l.nieve; TERR.uVerde.value = l.verde ?? 1; TERR.uP1.value.set(...l.pasto[0]); TERR.uP2.value.set(...l.pasto[1]); TERR.uP3.value.set(...l.pasto[2]); TERR.uB1.value.set(...l.bosque[0]); TERR.uB2.value.set(...l.bosque[1]); TERR.uPico.value = e.montes === 'picos' ? 1 : 0;
  lago.visible = e.valle === 'lago'; luces.material.uniforms.nivel.value = e.valle === 'lago' ? -40.5 : -99; luces.visible = !!e.luces && e.valle !== 'nubes'; luciernagas.visible = e.aire === 'luciernagas'; caida.visible = ['petalos', 'nieve', 'hojas'].includes(e.aire); const u = caida.material.uniforms; u.tipo.value = e.aire === 'nieve' ? 0 : 1; const [a, b] = { petalos: [[1, .72, .80], [1, .88, .92]], nieve: [[1, 1, 1], [.86, .92, 1]], hojas: [[.90, .45, .16], [.96, .72, .26]] }[e.aire] || [[1, 1, 1], [1, 1, 1]]; u.c1.value.set(...a); u.c2.value.set(...b);
}

// ------------------------------------------------------------------ la montaña de atras: llega después de entrar
let monte = 0, montePide = null; // 2 = ya se ve
export const traerMonte = () => montePide ||= (async () => {
  const G = await crearMontana(UN, await traerRiscos()); let q0 = semMonte; const z = () => (q0 = (q0 * 16807) % 2147483647) / 2147483647, en = (a, b) => a + (b - a) * z();
  const R = G.userData.repisas, L = {}; for (let i = 0; i < 16500; i++) { let q = R[Math.floor(z() * R.length)]; if (i > 9000) for (let k = 0; k < 6 && q[1] > -140; k++) q = R[Math.floor(z() * R.length)]; if (q[3] < .56 - .1 * S(-30, -120, q[1]) || q[1] > 44 || z() > .45 + .55 * S(10, -60, q[1])) continue; const f = Math.hypot(q[0], q[1], q[2]), k = z() > .55 ? 'pl' : 'tl';
    const zona = k + '|' + Math.floor((Math.atan2(q[0], EJE - q[2]) / Math.PI + 1) * 6) + '|' + (q[1] > -60 ? 0 : 1); (L[zona] ||= []).push([q[0], q[2], en(.10, .27) * (1 + .9 * S(-40, -150, q[1]) + 7 * S(-125, -168, q[1])) * (f < 30 ? .6 : 1), { k: k === 'pl' ? 'p' : 'h', i: Math.floor(z() * 30), m: en(.55, .95), l: .15 }, q[1]]); }
  const mt = material({}, .40), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3();
  for (const k in L) { const im = new THREE.InstancedMesh(geo[k.split('|')[0]], mt, L[k].length), b = { im, L: L[k] }; L[k].forEach(([x, z, s, c, y], i) => { p.set(x, y - .12, z); Q.setFromAxisAngle(Y, (x * 12.9 + z * 7.1) % 6.28); e.set(s, s, s); M.compose(p, Q, e); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(1, 1, 1)); }); im.computeBoundingSphere(); G.add(im); bosques.push(b); if (lugarYa) colorear(b, lugarYa); }
  if (!TEST) try { await Promise.race([render.compileAsync(G, camara, escena), new Promise(f => setTimeout(f, 2500))]); } catch { } escena.add(G); monte = 2; pedir();
})().catch(() => { montePide = null; });
export const hayMonte = () => monte === 2;

// ------------------------------------------------------------------ interaccion
const v3 = new THREE.Vector3(); let sobre = null, activa = null; export const oir = { estrella: null, vacio: null, cielo: null, gesto: null }; let colocando = false; export const modoColocar = v => { colocando = v; lienzo.classList.toggle('colocar', v); };
export const enPantalla = e => { v3.copy(e.dir).multiplyScalar(RAD).add(cielo.position).project(camara); return v3.z > 1 || v3.z < -1 ? null : [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * Hh]; };
const rayoEn = (x, y) => { rayo.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / Hh * 2), camara); return rayo.ray.direction; }, tapa = () => { if (rayo.intersectObjects([chico], true).length) return true; const d = rayo.ray.direction, o = rayo.ray.origin; for (let t = 1; t < 420; t *= 1.07) if (dentroMonte(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) || dentroSaliente(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, -.1)) return true; return false; };
function buscar(x, y, radio) { let m = null, d = radio; const q = rayoEn(x, y).clone(), pxr = Hh / 2 / Math.tan(camara.fov * Math.PI / 360); for (const e of estrellas) { if (!e.msg || e.capa === 'borrador' || e.vis < .5) continue; let k; if (e.caja) { const z = q.dot(e.dir); if (z < .5) continue; const dx = Math.abs(q.dot(e.der)) / z - e.caja[0], dy = Math.abs(q.dot(e.arr)) / z - e.caja[1]; k = Math.hypot(Math.max(0, dx), Math.max(0, dy)) * pxr + (dx < 0 && dy < 0 ? 4 : 8); } else { const p = enPantalla(e); if (!p) continue; k = Math.hypot(p[0] - x, p[1] - y) - Math.min(18, e.px * .3); } if (k < d) { d = k; m = e; } } return m && tapa() ? null : m; }
const punteros = new Map(); let arrastre = 0, pellizco = 0, ultimoMov = 0; const CERCA = 1.7, LEJOS = 24;
lienzo.addEventListener('pointerdown', e => { turnoM++; despertar(); lienzo.setPointerCapture(e.pointerId); punteros.set(e.pointerId, [e.clientX, e.clientY]); if (punteros.size === 1) { arrastre = 0; vista.vy = vista.vp = 0; meta.yaw = meta.pitch = null; } if (punteros.size === 2) { const [a, b] = [...punteros.values()]; pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); arrastre = 99; } });
lienzo.addEventListener('pointermove', e => {
  const p = punteros.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { sobre = buscar(e.clientX, e.clientY, 20); lienzo.classList.toggle('estrella', !!sobre); } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; arrastre += Math.abs(dx) + Math.abs(dy);
  if (punteros.size === 2) { const [a, b] = [...punteros.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) meta.dist = lim(meta.dist * pellizco / d, CERCA, LEJOS); pellizco = d; return; }
  if (arrastre < 5) return; lienzo.classList.add('girando'); sobre = null; const k = 2.7 / Math.min(W, Hh * 1.4) * vista.zoom; vista.vy = -dx * k; vista.vp = dy * k * .8; vista.yaw += vista.vy; vista.pitch = lim(vista.pitch + vista.vp, PMIN, PMAX); ultimoMov = performance.now(); despertar(); oir.gesto?.();
});
const soltar = e => { if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId); if (punteros.size) return; lienzo.classList.remove('girando'); if (performance.now() - ultimoMov > 60) vista.vy = vista.vp = 0; if (e.type === 'pointerup' && arrastre < 6) { if (colocando) { const d = rayoEn(e.clientX, e.clientY).clone(), a = aAng(d); if (a[1] > .5 && !tapa()) oir.cielo?.(a); return; } const s = buscar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 20 : 34); if (s) oir.estrella?.(s); else oir.vacio?.(); } };
lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar); lienzo.addEventListener('pointerleave', () => { sobre = null; });
lienzo.addEventListener('wheel', e => { e.preventDefault(); meta.dist = lim(meta.dist * Math.exp(lim(e.deltaY, -120, 120) * .0011), CERCA, LEJOS); oir.gesto?.(); }, { passive: false });
addEventListener('keydown', e => { const k = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (k && (e.target === lienzo || e.target === document.body)) { vista.vy = -k[0] * .35; vista.vp = k[1] * .35; meta.yaw = meta.pitch = null; oir.gesto?.(); e.preventDefault(); } });
export const sobreEstrella = e => { sobre = e; };
const cerca = y => { while (y - vista.yaw > Math.PI) y -= Math.PI * 2; while (y - vista.yaw < -Math.PI) y += Math.PI * 2; return y; };
let turnoM = 0;
export function mirar(o = {}) { // para darse la vuelta espera a que la montaña haya llegado
  const { yaw = 0, pitch = PITCH0, dist = DIST0, alto = 0, zoom = 1 } = o, n = ++turnoM; despertar(); if (monte !== 2 && Math.cos(yaw) < .3) { traerMonte().then(() => { if (n === turnoM && monte === 2) mirar(o); }); return; } meta.yaw = cerca(yaw); meta.pitch = pitch; meta.dist = dist; meta.alto = alto; meta.zoom = zoom; vista.vy = vista.vp = 0; }
export const girada = () => Math.cos(vista.yaw) < 0;
export const DEFRENTE = { yaw: Math.PI, pitch: PITCH0, dist: DIST0 };
export const FOTO = { yaw: 0, pitch: PITCH0, dist: DIST0 };
let ev = null;
// tipo 'baja': la luz va de la estrella al chico; 'sube': del chico a la estrella; 'llega': cae del cielo a su sitio
export function festejar(e, tipo = 'baja') { despertar(); ev = { e, t: 0, tipo, d: tipo === 'baja' ? 0 : .95 }; if (tipo !== 'baja') { e.vis = 0; e.visM = 0; } if (e.figura) { e.figura.prog.value = tipo === 'baja' ? 1 : 0; e.escribe = tipo !== 'baja'; } }
export function seleccionar(e, { mover = false, lado = null } = {}) { // devuelve de que lado conviene abrir la tarjeta
  activa = e; apuntar(e ? e.dir : null); if (!e) { meta.zoom = 1; return null; } const p = enPantalla(e), movil = W < 720, l = lado || (p && !mover ? (p[0] < W * .52 ? 'der' : 'izq') : 'der'); vista.vy = vista.vp = 0; const y = -Math.atan2(e.dir.x, -e.dir.z), el = Math.asin(e.dir.y); if (e.figura && !mover) { mirar({ yaw: y, pitch: lim(el - (movil ? .06 : .03), PITCH0, .9), dist: vista.dist, zoom: movil ? .8 : .72 }); return l; } if (mover || !p || p[0] < 30 || p[0] > W - 30 || p[1] < 30) { mirar({ yaw: y + (e.figura ? 0 : movil ? .09 : .10), pitch: lim(el - (movil ? .24 : e.figura ? .06 : .17), PITCH0, .8), dist: DIST0, zoom: e.figura ? .8 : 1 }); } return l;
}
export const mostrarCaja = (px, y = 0) => { margen.x = px; margen.y = y; };

// ------------------------------------------------------------------ animacion
const curva = (a, b, c, t, o) => o.copy(a).multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t), pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3(), q3 = new THREE.Vector3();
let t0 = 0;
function cuadro(dt) {
  t0 += dt; const t = t0; tiempo.value = t; escena.fog.density = t; const k = 1 - Math.exp(-dt * 5), k2 = 1 - Math.exp(-dt * 3.2);
  if (!punteros.size) { vista.yaw += vista.vy; vista.pitch = lim(vista.pitch + vista.vp, PMIN, PMAX); const f = Math.exp(-dt * 3.4); vista.vy *= f; vista.vp *= f; }
  if (meta.yaw !== null) { vista.yaw += (meta.yaw - vista.yaw) * k2; vista.pitch += (meta.pitch - vista.pitch) * k2; }
  { vista.zoom += (meta.zoom - vista.zoom) * k2; const ab = 1 + .24 * S(.22, .92, (1 - Math.cos(vista.yaw)) / 2) * S(3.5, 4.9, vista.dist), nf = 2 * Math.atan(Math.tan(fovBase * Math.PI / 360) * vista.zoom * ab) * 180 / Math.PI; if (Math.abs(nf - camara.fov) > .01) { camara.fov = nf; camara.updateProjectionMatrix(); } vista.alto += (meta.alto + K.alto * (.35 + .65 * S(4.6, 2.8, meta.dist)) - vista.alto) * k2; } vista.dist += (meta.dist - vista.dist) * k2; vista.ox += (meta.ox + margen.x - vista.ox) * k2; vista.oy += (meta.oy + margen.y - vista.oy) * k2; desplazar(); colocar();
  // chico
  const mov = extraB.angleTo(giroBrazo) > .002; extraB.slerp(giroBrazo, k2); cabezaQ.slerp(giroCabeza, k2); if (mov) render.shadowMap.needsUpdate = true; const fiesta = K.P.baile && !calma && !activa ? 1 : 0;
  q1.setFromAxisAngle(V1.set(0, 0, 1), fiesta * .075 * Math.sin(t * 4.4)); brazo.quaternion.multiplyQuaternions(extraB, K.der.q).premultiply(q1); q1.setFromAxisAngle(V1.set(0, 0, 1), fiesta * .13 * Math.sin(t * 4.4 + 1.1)); brazoI.quaternion.multiplyQuaternions(q1, K.izq.q); q1.setFromAxisAngle(V1.set(0, 0, 1), fiesta * .04 * Math.sin(t * 2.2)); cabeza.quaternion.multiplyQuaternions(cabezaQ, K.qCab).premultiply(q1);
  if (!calma) { // ciclo de respiracion: inhala rapido y suelta mas lento; el ritmo depende de como fue el año
    fase += dt * (K.P.ritmo + .05 * Math.sin(t * .31)); const c = fase % 1, r = c < .40 ? suave(c / .40) : 1 - suave((c - .40) / .60), am = K.P.amp * (.82 + .18 * Math.sin(t * .23 + 1) + .30 * Math.max(0, Math.sin(t * .19)) ** 12), J = r * am; JAD.uJad.value = J; quieto(J); q1.setFromAxisAngle(V1.set(1, 0, 0), .040 * J - .012); cabeza.quaternion.multiply(q1); vaho(dt, c, J); }
  // estrellas
  const figSobre = sobre?.fig, figSel = activa?.fig; for (const f of figuras) { f.hov += (((f === figSobre || f === figSel) ? 1 : 0) - f.hov) * k; f.u.value = f.base + f.hov * .6; }
  for (const e of estrellas) {
    e.hov += ((e === sobre ? 1 : e.fig && e.fig === figSobre ? .45 : 0) - e.hov) * (1 - Math.exp(-dt * 9)); e.sel += ((e === activa ? 1 : e.fig && e.fig === figSel ? .4 : 0) - e.sel) * k; e.vis += (e.visM - e.vis) * (1 - Math.exp(-dt * 7)); if (e.escribe && e.visM) { const f = e.figura; f.prog.value = Math.min(1.2, f.prog.value + dt / 3.2); if (f.prog.value >= 1.2) e.escribe = false; } if (!e.g) { continue; }
    const tit = 1 + Math.sin(t * 1.7 + e.f) * .07 + Math.sin(t * 4.3 + e.f * 3) * .03, h = e.hov, s = e.sel, lat = e.latido ? .22 * Math.max(0, Math.sin(t * 5.2)) ** 6 + .14 * Math.max(0, Math.sin(t * 5.2 - .9)) ** 6 : 0, pul = h * .10 * Math.sin(t * 7) + lat, v = e.vis; e.g.visible = v > .01; if (!e.g.visible) continue;
    e.s.scale.setScalar(tam(e.px) * (tit + h * (e.dest ? .62 : .34) + s * .32 + pul) * v); e.s.material.rotation = (e.dest ? 1 : .55) * (h * .35 * Math.sin(t * 2.2) + s * Math.sin(t * .8) * .12) + (e.dest ? 0 : .06 * Math.sin(t * .9 + e.f)); e.h.scale.setScalar(tam(e.px * (2.1 + h * 1.6 + s * 1.1 + lat * 2)) * v); e.h.material.opacity = (e.haloOp + h * .35 - s * .10) * v; if (e.polvo) e.polvo.material.uniforms.R.value = ESC * tam(e.px) * (1 + h * .25) * v; if (e.a) { e.a.scale.setScalar(tam(e.aros) * (1 + Math.sin(t * 1.3 + e.f) * .035 + h * .28 + s * .22) * v); e.a.material.opacity = (.8 + h * .2) * v; }
  }
  if (ev) { ev.t += dt; const T = calma ? 9 : ev.t, B = T - ev.d; if (B > -.02 && ev.e.visM === 0) { ev.e.visM = 1; if (calma && ev.e.figura) { ev.e.figura.prog.value = 1.2; ev.e.escribe = false; } } for (const o of [...ondas, flash, chispas]) o.position.copy(ev.e.dir).multiplyScalar(RAD * .995);
    ondas.forEach((o, i) => { const p = (B - .02 - i * .16) / .95; o.visible = p > 0 && p < 1; if (o.visible) { const q = 1 - (1 - p) ** 3; o.scale.setScalar(tam(24 + q * (150 + i * 60))); o.material.opacity = (1 - p) ** 1.5 * .85; } });
    { const p = B / .6; flash.visible = p > 0 && p < 1; if (flash.visible) { flash.scale.setScalar(tam(60 + 170 * suave(Math.min(1, p * 1.6)))); flash.material.opacity = (1 - p) ** 1.4 * .95; } } chispas.material.uniforms.p.value = B > 0 ? B / 1.15 : 2;
    const dedo = pc.copy(DEDO).applyQuaternion(extraB).add(brazo.position).applyMatrix4(chico.matrix); pa.copy(ev.e.dir).multiplyScalar(46).add(camara.position); let A1 = pa, C1 = dedo; pb.copy(ev.e.dir).multiplyScalar(9).add(dedo); pb.y += 1.2;
    if (ev.tipo === 'sube') { A1 = q3.copy(dedo); C1 = pa; } else if (ev.tipo === 'llega') { A1 = q3.copy(ev.e.dir).multiplyScalar(40).add(camara.position); A1.y += 34; A1.x -= 14; C1 = pa; pb.copy(A1).lerp(pa, .5); pb.x -= 4; }
    const p = (T - .16) / .78; estela.forEach((s, i) => { const q = p - i * .0085; s.visible = p > 0 && p < 1.35 && q > 0 && q < 1; if (!s.visible) return; curva(A1, pb, C1, suave(q), s.position); const d = s.position.distanceTo(camara.position); s.scale.setScalar(d / F * (i ? 15 * (1 - i / NT) + 2 : 44)); s.material.opacity = (i ? .62 * (1 - i / NT) : 1) * Math.min(1, q * 8) * (T < .94 ? 1 : .6); });
    const g = ev.tipo === 'baja' ? lim((T - .86) / .14, 0, 1) * (activa ? 1 : 0) : ev.tipo === 'sube' ? lim(1 - T / .5, 0, 1) : 0; brillo.position.copy(dedo); brillo.position.y += .02; brillo.material.opacity += (g * (.55 + .12 * Math.sin(t * 3)) - brillo.material.opacity) * k; brillo.scale.setScalar(.34 + Math.max(0, 1 - Math.abs(T - 1) / .3) * .35); if (!activa && T > 3 && brillo.material.opacity < .01) ev = null; }
  for (const b of brumas) { b.s.position.x = b.x + Math.sin(t * .05 * b.v + b.f) * b.s.scale.x * .10; b.s.material.opacity = b.op * (.88 + .12 * Math.sin(t * .23 * b.v + b.f)); }
  caer(dt); for (const a of aves) { const R = a.g ? 95 : 70, w = (a.g ? -.055 : .07), fila = a.i - (a.g ? 7 : 2), th = w * t + (a.g ? 2.2 : 1.35) + Math.abs(fila) * .035 * Math.sign(-w), r = R + fila * 2.6; a.b.position.set(Math.sin(th) * r * .55, -22 + (a.g ? 12 : 0) + Math.sin(t * .4 + a.i) * .5, -92 - Math.cos(th) * r * .55); a.b.rotation.y = -th + (w > 0 ? -Math.PI / 2 : Math.PI / 2); const al = Math.sin(t * 6 + a.f) * (.35 + .25 * Math.sin(t * .7 + a.f)), P = a.b.geometry.attributes.position; P.setY(2, .12 + al); P.setY(4, .12 + al); P.needsUpdate = true; }
  if (!calma) { AMIGOS.zorro.scale.y = 1 + Math.sin(t * 2) * .006; }
}
let ult = 0, muestras = [], pendiente = false; function pedir() { pendiente = true; }
const PISO = CELULAR ? .5 : .67;
function bucle(ms) {
  requestAnimationFrame(bucle); const real = ms - ult, reposo = TACTIL && ms - accion > 5000 && !ev && !activa && !punteros.size; if (TACTIL && real < (reposo ? 30 : 10)) return; // quieto dibuja la mitad de veces: gasta menos batería
  const dt = Math.min(.05, real / 1000 || .016); ult = ms; cuadro(dt); render.render(escena, camara);
  if (modoCal === 'auto' && !reposo && !document.hidden && ms > despues && (calidad > PISO || arbolesMax > .7)) { muestras.push(real); if (muestras.length >= 40) { const m = muestras.sort((a, b) => a - b)[20]; muestras = []; if (m > 25) { if (calidad > PISO) { calidad = Math.max(PISO - .01, calidad - (m > 45 ? .34 : .17)); medir(); } else { arbolesMax = .7; for (const b of bosques) b.im.count = Math.ceil(b.im.count * .7); } recordar(Math.max(.5, calidad), arbolesMax); } } } }
let despues = 0; lienzo.addEventListener('webglcontextrestored', () => setTimeout(() => { reflejo = null; reflejar(); render.shadowMap.needsUpdate = true; medir(); }, 0)); // el celular a veces suelta la imagen al cambiar de aplicación
document.addEventListener('visibilitychange', () => { muestras = []; ult = performance.now(); despertar(); });
addEventListener('resize', medir); medir();
export { cuadro, vista, meta, escena, camara, calma, buscar };
export const dibujarEscena = () => { render.shadowMap.needsUpdate = true; render.render(escena, camara); };
export const infoRender = () => render.info.render;
export async function arrancar() {
  await vestido; vista.ox = margen.x; vista.oy = margen.y; cuadro(.016); if (!TEST) try { await Promise.race([render.compileAsync(escena, camara), new Promise(f => setTimeout(f, 6000))]); } catch { } // prepara todo sin congelar la pantalla de carga
  cuadro(.016); render.render(escena, camara); document.body.classList.add('listo'); despues = performance.now() + 2500; accion = despues + 3000; if (!TEST) requestAnimationFrame(bucle); const ahorro = navigator.connection?.saveData; if (TEST && !window.__paq) await traerMonte(); else if (!ahorro) setTimeout(traerMonte, 1200);
}
