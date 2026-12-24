// Arma la página de dos formas:
//   build/index.html  un solo archivo que abre con doble clic
//   ../publico/       archivos separados para internet, con barra de carga (si existe la carpeta)
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { createHash } from 'crypto';
const base = { entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' }, F = f => fs.readFileSync('node_modules/@fontsource-variable/' + f), fred = F('fredoka/files/fredoka-latin-wght-normal.woff2'), nuni = F('nunito/files/nunito-latin-wght-normal.woff2');
const estilo = fs.readFileSync('src/estilo.css', 'utf8'), planta = fs.readFileSync('src/plantilla.html', 'utf8'), seguro = t => t.replace(/<\/script/g, '<\\/script');
{
  const r = await build({ ...base, loader: { '.bin': 'binary', '.jpg': 'dataurl', '.json': 'json' } }), b = u => 'data:font/woff2;base64,' + u.toString('base64');
  const h = planta.replace('/*WEB*/', '').replace('/*CARGA*/', '').replace('/*CSS*/', () => estilo.replace('FREDOKA', b(fred)).replace('NUNITO', b(nuni))).replace('/*JS*/', () => seguro(r.outputFiles[0].text)); fs.writeFileSync('build/index.html', h); console.log('archivo unico', (h.length / 1e6).toFixed(1), 'MB');
}
const OUT = process.env.PUBLICO || '../publico'; if (fs.existsSync(OUT)) {
  fs.rmSync(OUT + '/a', { recursive: true, force: true }); fs.mkdirSync(OUT + '/a'); let peso = 0; const poner = (n, ext, d) => { const u = `/a/${n}.${createHash('sha256').update(d).digest('hex').slice(0, 10)}.${ext}`; fs.writeFileSync(OUT + u, d); return u; };
  const trozos = [], L = []; let largo = 0; const vistos = new Map(), vistasJ = new Set();
  const r = await build({ ...base, loader: { '.json': 'json' }, plugins: [{ name: 'fuera', setup(b) {
    b.onLoad({ filter: /\.bin$/ }, a => { if (!vistos.has(a.path)) { const d = fs.readFileSync(a.path), z = (8 - d.length % 8) % 8; vistos.set(a.path, [largo, d.length]); trozos.push(d, Buffer.alloc(z)); largo += d.length + z; } return { contents: `export default window.__M(${vistos.get(a.path)})`, loader: 'js' }; });
    b.onLoad({ filter: /\.jpg$/ }, a => { const n = path.basename(a.path, '.jpg'); if (!vistasJ.has(n)) { vistasJ.add(n); const d = fs.readFileSync(a.path); L.push({ u: poner(n, 'jpg', d), n, t: d.length, m: 'image/jpeg' }); } return { contents: `export default window.__J[${JSON.stringify(n)}]`, loader: 'js' }; }); } }] });
  const M = Buffer.concat(trozos), Z = zlib.gzipSync(M, { level: 9 }); L.sort((a, b) => a.n < b.n ? -1 : 1); const pesoJ = L.reduce((s, a) => s + a.t, 0); L.push({ u: poner('modelos', 'gz', Z), t: Z.length, m: 'application/gzip', z: true }, { u: poner('modelos', 'bin', M), t: 0, m: 'application/octet-stream', z: false });
  const app = poner('app', 'js', r.outputFiles[0].text), css = estilo.replace('FREDOKA', poner('fredoka', 'woff2', fred)).replace('NUNITO', poner('nunito', 'woff2', nuni)) + fs.readFileSync('src/carga.css', 'utf8');
  const h = planta.replace('/*WEB*/', () => fs.readFileSync('web.html', 'utf8') + `<link rel="preload" as="script" href="${app}">`).replace('/*CARGA*/', '<div id="carga"><p id="cargaT">Un cielo para ti</p><div><i id="cargaB"></i></div><small id="cargaM" role="status">Encendiendo las estrellas</small><button id="cargaR" class="boton principal" type="button" hidden>Reintentar</button></div>').replace('/*CSS*/', () => css).replace('/*JS*/', () => seguro(fs.readFileSync('src/carga.js', 'utf8').replace('/*LISTA*/0', () => JSON.stringify(L)).replace('/*APP*/', app)));
  fs.writeFileSync(OUT + '/index.html', h); fs.writeFileSync(OUT + '/_headers', '/a/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
  fs.writeFileSync(OUT + '/robots.txt', 'User-agent: *\nDisallow: /api/\n'); fs.writeFileSync(OUT + '/icono.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#232944"/><path d="M32 8c2.600 15.500 8.500 21.400 24 24-15.500 2.600-21.400 8.500-24 24-2.600-15.500-8.500-21.400-24-24 15.500-2.600 21.400-8.500 24-24z" fill="#f6c983"/></svg>'); if (fs.existsSync('vista.jpg')) fs.copyFileSync('vista.jpg', OUT + '/vista.jpg');
  console.log('internet: descarga', ((pesoJ + Z.length + app.length) / 1e6).toFixed(1), 'MB; modelos', (Z.length / 1e6).toFixed(1), 'texturas', (pesoJ / 1e6).toFixed(1), 'programa', (r.outputFiles[0].text.length / 1e6).toFixed(2));
}
