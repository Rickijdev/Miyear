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

No hay cuentas ni contraseñas. Al crear su cielo, el navegador del dueño guarda una llave secreta.
La base de datos solo guarda la huella de esa llave, así que **no se puede recuperar**: si alguien borra
los datos de su navegador y no guardó su enlace privado (botón "Mi llave"), pierde el acceso a su cielo.

Los amigos ven las estrellas y los nombres. Los mensajes solo salen del servidor con la llave del dueño.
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
