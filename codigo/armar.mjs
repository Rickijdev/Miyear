import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, loader: { '.bin': 'binary', '.jpg': 'dataurl', '.json': 'json' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), b = f => 'data:font/woff2;base64,' + fs.readFileSync('node_modules/@fontsource-variable/' + f).toString('base64');
let css = fs.readFileSync('src/estilo.css', 'utf8').replace('FREDOKA', b('fredoka/files/fredoka-latin-wght-normal.woff2')).replace('NUNITO', b('nunito/files/nunito-latin-wght-normal.woff2'));
let h = fs.readFileSync('src/plantilla.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.writeFileSync('build/index.html', h); console.log('index.html', (h.length / 1e6).toFixed(2), 'MB');
