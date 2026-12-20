# Árbol de Navidad para equipos: pasos para publicarlo

Una sola publicación sirve para todos los equipos. El árbol de Good Solutions es `?e=good` y cada equipo nuevo tiene el suyo con su propio link, su clave y su fecha de apertura.

Archivos de la carpeta:

- `index.html`: la página.
- `apps-script/Code.gs`: guarda los mensajes y los equipos en la hoja de Google.
- `logo.png`: el logo de Good, tal cual.
- `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`: permiten instalarlo como app en el celular.

Súbelos todos juntos, en la misma carpeta.

## 1. La hoja de Google

1. Crea una hoja de Google nueva y llámala "Árbol de Navidad datos".
2. Entra a Extensiones > Apps Script.
3. Borra lo que aparece, pega todo el contenido de `Code.gs` y guarda.
4. Arriba, en el menú de funciones, elige `prepararHojas` y toca Ejecutar. Acepta los permisos que pida Google. Si aparece una pantalla de advertencia, toca Avanzado y luego Ir a (nombre del proyecto).
5. Toca Implementar > Nueva implementación > engranaje > Aplicación web.
   - Ejecutar como: Yo.
   - Quién tiene acceso: Cualquier persona.
6. Toca Implementar y copia la URL de la aplicación web. Termina en `/exec`.

Se crean dos pestañas: `Equipos` (una fila por árbol, ya viene la de Good) y `Mensajes` (todos los regalos, con la columna `equipo`).

## 2. La página

1. Abre `index.html` y busca `SCRIPT_URL: ""`. Pega la URL entre las comillas.
2. Sube la carpeta a GitHub y desde ahí impórtala en Vercel. No necesita ninguna configuración.

## 3. Cómo funciona para cualquier empresa

- Solo administra quien está en la pestaña `Admins` de la hoja (columnas `dni` y `correo`, una fila por persona). Se entra desde el botón "Ingreso de administrador" de la página de inicio, o con `?admin` al final del link.
- Desde el panel (lista de árboles) el administrador crea árboles, los abre, los edita, copia su link y los borra. La sesión dura 6 horas. Tras 8 intentos fallidos el ingreso se bloquea 15 minutos.
- Cada árbol se personaliza con: logo, color principal, fondo (blanco, crema o noche), nieve, título, mensaje de bienvenida, clave, fecha de apertura y cuántas personas son. El logo aparece arriba, en los adornos del árbol y en las tarjetas.
- Quien entra con el link de un árbol (y su clave, si tiene) solo deja y lee regalos. Si la sesión de administrador está abierta, también quita mensajes y descarga todos los mensajes en un archivo para Excel después de la apertura.
- Los equipos no se ven entre sí. Cada árbol solo lee las filas de su `equipo`, y si tiene clave, nadie entra sin ella.
- El árbol de Good es `?e=good`. Es la fila `good` de la pestaña `Equipos` y no se puede borrar desde el panel.
- Para quitar el "Hecho por Good Solutions" de un árbol (por ejemplo, si lo vendes como servicio), escribe `si` en la columna `sinmarca` de su fila.
- Se pueden crear hasta 40 árboles por día y 300 en total (los crea solo el administrador). Lo cambias en `CONFIG` de `Code.gs`.
- Los logos se guardan en la hoja, dentro de la celda `logo`. La página los reduce antes de enviarlos para que ocupen menos de 46.000 caracteres.

## 4. Cómo probarlo antes del día de apertura

Cambia la fecha `abre` de ese equipo en la pestaña `Equipos` (formato 2026-12-25) por una fecha pasada, recarga la página y los regalos ya se podrán abrir. No hace falta crear una versión nueva. Al terminar, vuelve a poner la fecha real.

Los regalos se abren a las 00:00 de la fecha elegida, hora de Lima.

Cada cambio en `Code.gs` sí necesita una versión nueva: Implementar > Administrar implementaciones > lápiz > Versión: Nueva versión > Implementar.

## Detalles

- Cada colaborador puede borrar su último regalo hasta 24 horas después, desde el mismo celular.
- Si cambias la clave de un equipo en la hoja, quienes ya habían entrado deberán escribir la nueva.
- Los colores están al inicio de `index.html`, en `:root`. El azul es el del logo (#002242).
- Para instalar la app: en Android aparece el botón "Instalar como app". En iPhone se usa Compartir > Agregar a pantalla de inicio.
