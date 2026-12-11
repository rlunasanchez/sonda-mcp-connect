# Instalar Sonda MCP Connect (Windows o Mac)

Se entrega como un **zip** (`sonda-mcp-connect.zip`). No hace falta Git ni descargar nada del repositorio.

**Antes necesitas:** Node 22.13 o superior (`node -v`), Figma Desktop y Claude (Desktop o Code).

**Si vas a reinstalar:** cierra primero todas las sesiones de Claude, para que no quede un servidor viejo.

## 1. Descomprimir

Extrae el zip en `dev` dentro de tu carpeta de usuario, para que quede:

- Windows: `C:\Users\<usuario>\dev\sonda-mcp-connect`
- Mac: `/Users/<usuario>/dev/sonda-mcp-connect`

En Windows: clic derecho > **Extraer todo**, y en el destino deja `...\dev` (sin añadir otro `\sonda-mcp-connect`,
porque el zip ya trae esa carpeta). No lo dejes en Descargas ni en una carpeta temporal: Claude guarda esa ruta.

## 2. Instalar

Abre la carpeta `sonda-mcp-connect` y haz doble clic en:

- Windows: `instalar.bat` (si sale SmartScreen: **Más información > Ejecutar de todas formas**)
- Mac: `instalar.command` (la primera vez, clic derecho > **Abrir**)

Instala dependencias (necesita internet), compila, crea `.env` y registra Claude. Debe decir **"Configurado"** en
Claude Desktop y en Claude Code, y al final imprime estos mismos pasos. Deja copiada la ruta del `manifest.json`.

## 3. Reiniciar Claude Desktop

Ciérralo del todo (también el icono de la bandeja) y ábrelo de nuevo.

## 4. Conectar Claude Code (Reconnect)

Si el plugin no toma los cambios, haz esto:

1. Escribe `/mcp`.
2. Te aparece `sonda-mcp-connect` con una marca verde: haz clic.
3. Haz clic en **Reconnect**.

Se reconecta y se actualiza. Hazlo cada vez que instales o actualices. Si no funciona, cierra Claude Code y ábrelo
de nuevo.

## 5. Importar el plugin en Figma

Si ya tenías el plugin, quítalo antes (**Plugins > Development**, menú `...` > **Remove**) y cierra Figma del todo.

Luego: **Plugins > Development > Import plugin from manifest** y elige el archivo
`dev/sonda-mcp-connect/figma-desktop-bridge/manifest.json` (el archivo, no la carpeta).

## 6. Ejecutar el plugin

Ejecuta **Sonda MCP Connect Bridge**. Debe decir "Connected". Abajo del plugin hay una sección **Sonda** plegable
con estos mismos pasos.

## 7. Token

1. Créalo en Figma: **Settings > Security > Personal access tokens**, con los permisos mínimos.
2. En el plugin: **+** > **Token y Claude**.
3. Pégalo, elige el mismo plazo que en Figma (1, 7, 30 o 90 días) y pulsa **Guardar token**.

No pegues el token en ningún chat.

## 8. Probar

Pide a Claude:

```
lee los componentes de este archivo de Figma
```

## Si algo falla

Anota en qué paso fue y el mensaje exacto.

Manual completo (uso, actualizar, desinstalar y problemas frecuentes): `MANUAL.md`.
