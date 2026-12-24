# Un cielo para ti, con servidor

## Publicar
1. Descomprime esta carpeta.
2. Doble clic en `publicar.bat`.
3. La primera vez se abre el navegador: entra a tu cuenta de Cloudflare y acepta.

Reemplaza lo que hoy está en `miyear` y crea sola la base de datos. Para publicar cambios, repite el paso 2.
Conserva esta carpeta: la primera publicación puede anotar en `wrangler.jsonc` el código de tu base de datos.

En Mac o Linux: `npm install && npx wrangler deploy`.

## Cómo funciona
| Dirección | Qué es |
|---|---|
| `/` | Crear un cielo, o ver el propio si ya existe en ese navegador |
| `/c/CODIGO` | Enlace para los amigos |
| `/mio#CODIGO.LLAVE` | Enlace privado del dueño, para entrar desde otro equipo |

No hay cuentas ni contraseñas. Al crear su cielo, el navegador del dueño guarda una llave secreta.
La base de datos solo guarda la huella de esa llave, así que **no se puede recuperar**: si alguien borra
los datos de su navegador y no guardó su enlace privado, pierde el acceso a su cielo.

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

## Carpetas
- `servidor/`: el servidor
- `publico/`: la página ya armada. No la edites, se genera
- `pagina/`: el código de la página. Tras cambiarlo: `npm run pagina` y publicar

Para probar en tu computadora sin publicar: `npx wrangler dev`
