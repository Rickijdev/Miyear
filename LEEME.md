# El cielo de tu 2026

## Publicar
Cloudflare está conectado a tu repositorio de GitHub: cada cambio que subes a la rama `main` se publica solo.

El contenido de esta carpeta va en la **raíz** del repositorio. `wrangler.jsonc` tiene que verse apenas lo abres.
No subas `node_modules` ni `.wrangler`: son archivos temporales de tu computadora.

`publicar.bat` publica directo desde tu computadora, sin pasar por GitHub. Si lo usas, sube también esos cambios al
repositorio; si no, la próxima subida a GitHub los deshace.

## Cómo funciona
| Dirección | Qué es |
|---|---|
| `/` | Portada, o el cielo propio si ya existe en ese navegador |
| `/c/CODIGO` | Enlace para los amigos. Muestra siempre la vista de amigo, también al dueño |
| `/mio#CODIGO.LLAVE` | Enlace privado del dueño, para entrar desde otro equipo |

Desde `/c/CODIGO` siempre se puede crear un cielo propio y nunca se entra a uno privado, aunque ese navegador guarde su llave.
Un navegador puede guardar varios cielos (botón "Mis cielos"). "Mi llave" permite cerrar un cielo en un equipo prestado.

No hay cuentas ni contraseñas. Al crear su cielo, el navegador del dueño guarda una llave secreta.
La base de datos solo guarda la huella de esa llave, así que **no se puede recuperar**: si alguien borra
los datos de su navegador y no guardó su enlace privado (botón "Mi llave"), pierde el acceso a su cielo.

Los amigos ven solo las estrellas. Los mensajes y el nombre de quien los dejó solo salen del servidor con la llave del dueño.
Tú, como administrador de la cuenta de Cloudflare, sí puedes leerlos en la base de datos.

## Abrir los mensajes el 1 de enero
En `wrangler.jsonc`, cambia `"ABRE": ""` por `"ABRE": "2027-01-01T00:00:00-05:00"` (medianoche en Lima) y publica otra vez.
Hasta esa hora el dueño ve quién le dejó una estrella, pero no el mensaje.

## Base de datos
En Cloudflare: Storage & Databases, D1, `miyear`.
- `cielos`: código, huella de la llave, diseño, fechas
- `estrellas`: a qué cielo pertenece, mensaje y diseño, fecha

## Límites
- 200 estrellas por cielo (`TOPE_ESTRELLAS` en `servidor/index.js`)
- Por minuto y por conexión: 6 cielos nuevos y 20 estrellas (`wrangler.jsonc`)

## Cómo se llena un cielo
Un cielo nuevo nace vacío. Cada estrella de un amigo suma también un poco de polvo de estrellas de fondo (`llenar` en `pagina/src/escena.js`).
La portada usa `cieloLleno`, en el mismo archivo.

## Defensas contra robots
- Topes de peticiones por minuto: están en `wrangler.jsonc`, en `ratelimits`.
- Antes de crear un cielo o dejar una estrella, el navegador resuelve una cuenta corta. Si llegan muchos mensajes falsos, sube `DIFICULTAD` a 18 o 20 en `wrangler.jsonc`.
- El servidor recuerda unos segundos cada cielo para no consultar la base de datos en cada visita.
- Quien no es el dueño no recibe el mensaje ni el nombre de quien dejó la estrella.
- El plan gratis de Cloudflare atiende 100 000 peticiones al día. Al pasarlas, los cielos dejan de abrir hasta las 19:00 de Lima. El plan de pago quita ese tope.
- No actives la opción `cache` de Workers: haría que cada archivo de la página cuente para ese tope.

## Cómo carga en celulares
Al entrar se baja solo lo que se ve (unos 7,6 MB). La montaña de atrás llega un momento después, y el resto de la ropa cuando alguien personaliza.
Qué pieza va en qué paquete está en `pagina/src/grupos.js`; la calidad y el ajuste a cada equipo, en `pagina/src/equipo.js`.
En pantalla vertical las estrellas se acomodan para que entren todas (`acomodar` en `pagina/src/escena.js`). Su posición guardada no cambia.

## Dónde cambiar cosas de la página
- Frases de la carga: lista `F` en `pagina/src/carga.js`. La primera está también en `pagina/armar.mjs`
- Texto y botón de la portada: `pagina/src/plantilla.html`. Estrellas que la decoran: `ADORNOS` en `pagina/src/main.js`
- Poses: `POSES` en `pagina/src/poses.js`. Sus nombres: `POSE` en `pagina/src/datos.js`
- El título "El cielo de tu 2026": `TITULO` en `pagina/src/datos.js`, y en `web.html`, `plantilla.html` y `servidor/index.js`

## Carpetas
- `servidor/`: el servidor
- `publico/`: la página ya armada. No la edites, se genera
- `pagina/`: el código de la página. Tras cambiarlo: `npm run pagina` y publicar

Para probar en tu computadora sin publicar: `npx wrangler dev`
