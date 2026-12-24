# Un cielo para ti

- `index.html`: la página completa en un solo archivo.
- `modelos_blender/`: personajes, saliente, rocas, árboles y fauna (.blend y .glb).
- `codigo/`: fuentes.

Los datos se guardan en el navegador del dueño y los enlaces llevan dentro el diseño. No hay servidor.
Para que los enlaces funcionen entre personas, sube `index.html` a un hosting.

## Dónde cambiar cosas
- Resolución de dibujo: función `proporcion` en `codigo/src/escena.js`
- Texturas de roca, copas y pasto: `codigo/src/texturas.c`. Cielo: `codigo/src/sky.c`
- Fuerza del sol del atardecer en cada cielo: valor `ras` en `codigo/src/cielos.js`
- Grosor y altura de la montaña: listas `YR` y `RR` en `codigo/blender/montana.py`. La erosión que la talla está en `codigo/blender/erosion.c` (necesita `gcc`)
- Forma de la saliente: `LZ`, `LT`, `LW`, `LK`. Repite el cambio en `codigo/src/montana.js`
- Qué tan pequeño se ve el paisaje: `FE` y `BAJO` en `codigo/src/aire.js`
- Mensajes de ejemplo: `codigo/src/mensajes.json`

## Volver a armar
    cd codigo
    npm install
    node armar.mjs                 # crea build/index.html
    pip install bpy scipy          # solo si quieres regenerar modelos
    python3 blender/personajes.py  # personajes
    python3 blender/build.py       # montaña, saliente, árboles y fauna
