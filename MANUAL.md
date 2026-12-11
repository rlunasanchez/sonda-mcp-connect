# Manual de Sonda MCP Connect

Conecta Claude (Desktop o Code) con Figma para leer y modificar archivos. Funciona **solo en tu equipo**: el modo
nube está desactivado y el token de Figma se guarda únicamente en el archivo `.env` de la carpeta del plugin.

Es un fork MIT de `southleft/figma-console-mcp`.

## Índice

1. [Cómo funciona](#1-cómo-funciona)
2. [Requisitos](#2-requisitos)
3. [Instalación](#3-instalación)
4. [El token de Figma](#4-el-token-de-figma)
5. [Uso diario](#5-uso-diario)
6. [Actualizar](#6-actualizar)
7. [Desinstalar y reinstalar](#7-desinstalar-y-reinstalar)
8. [Problemas frecuentes](#8-problemas-frecuentes)
9. [Configuración opcional](#9-configuración-opcional)
10. [Qué cambió en esta versión](#10-qué-cambió-en-esta-versión)

## 1. Cómo funciona

| Pieza | Qué es |
|---|---|
| Servidor | Programa en Node (`dist/local.js`). **Lo arranca Claude**, no se ejecuta a mano. |
| Plugin de Figma | "Sonda MCP Connect Bridge". Se conecta al servidor por `localhost`. |
| `.env` | Archivo local con el token y su fecha de vencimiento. Nunca se sube a git. |

Si no hay ningún Claude abierto, no hay servidor y el plugin no puede conectarse.

## 2. Requisitos

- Node **22.13 o superior** (`node -v`)
- Figma Desktop
- Claude Desktop o Claude Code

## 3. Instalación

Se entrega como zip (`sonda-mcp-connect.zip`); no hace falta Git.

### 3.1 Descomprimir

Extrae el zip en `dev` dentro de tu carpeta de usuario, para que quede `C:\Users\<usuario>\dev\sonda-mcp-connect`
(Mac: `/Users/<usuario>/dev/sonda-mcp-connect`). En Windows, clic derecho > **Extraer todo** y deja el destino en
`...\dev`, sin añadir otro `\sonda-mcp-connect`. No lo dejes en Descargas ni en una carpeta temporal.

### 3.2 Ejecutar el instalador

Doble clic en `instalar.bat` (Windows) o `instalar.command` (Mac; la primera vez, clic derecho > Abrir).

El instalador:

1. Comprueba la versión de Node.
2. Instala las dependencias (necesita internet).
3. Compila.
4. Crea `.env` si no existe.
5. Registra el servidor en Claude Desktop y Claude Code.
6. Copia al portapapeles la ruta del `manifest.json` e imprime los pasos que faltan.

Debe decir **"Configurado"** en Claude Desktop y en Claude Code.

### 3.3 Conectar Claude

- **Claude Desktop:** ciérralo del todo (también el icono de la bandeja) y ábrelo de nuevo.
- **Claude Code (Reconnect):** si el plugin no toma los cambios, escribe `/mcp`, haz clic en `sonda-mcp-connect` (marca verde) y luego en **Reconnect**. Hazlo cada vez que instales o actualices. Si no funciona, cierra Claude Code y ábrelo de nuevo.

### 3.4 Importar el plugin en Figma

En Figma Desktop: **Plugins > Development > Import plugin from manifest** y pega la ruta (`Ctrl+V` o `Cmd+V`).
Es `dev/sonda-mcp-connect/figma-desktop-bridge/manifest.json` dentro de tu carpeta de usuario.

Ejecuta **Sonda MCP Connect Bridge**. Debe decir **"Connected"**.

## 4. El token de Figma

### Guardarlo

1. En Figma: **Settings > Security > Personal access tokens**. Crea uno con los permisos mínimos que necesites y
   anota el plazo.
2. En el plugin: **+** > **Token y Claude**.
3. Pega el token, elige el mismo plazo (1, 7, 30 o 90 días) y pulsa **Guardar token**.

Antes de guardarlo se comprueba con Figma; si lo rechaza, no se guarda. **No lo pegues en ningún chat.**

Figma no informa cuándo vence un token, por eso los días se calculan con el plazo que eliges.

### Qué significa la línea de estado

| Mensaje | Significado |
|---|---|
| Token vigente: quedan N días | Funciona. En amarillo cuando quedan 7 o menos. |
| El token vence hoy / Token vencido | Crea uno nuevo y pégalo. |
| Figma rechaza el token (revocado o vencido) | Figma ya no lo acepta. Pega uno nuevo. |
| ... sin comprobar con Figma | No hubo respuesta de Figma (sin internet, por ejemplo). |

El plugin vuelve a preguntar a Figma cada 30 segundos.

Para cambiar solo el plazo de un token ya guardado, deja vacío el campo del token, elige el plazo y guarda.

## 5. Uso diario

1. Abre Claude.
2. Abre el archivo en Figma y ejecuta el plugin.
3. Pide lo que necesites, por ejemplo:

```
lee los componentes de este archivo de Figma
```

## 6. Actualizar

Con una versión nueva del zip:

1. Cierra todas las sesiones de Claude.
2. Extrae el zip nuevo sobre `dev` (reemplaza los archivos; `.env` no está en el zip, así que tu token se conserva).
3. Ejecuta `instalar.bat` (o `instalar.command`) otra vez.
4. Abre Claude y haz **`/mcp` > `sonda-mcp-connect` > Reconnect**.
5. En Figma, cierra y vuelve a abrir el plugin.

## 7. Desinstalar y reinstalar

**Importante:** antes de borrar, cierra todas las sesiones de Claude (Desktop y terminales). Un servidor viejo que
siga abierto hace que el plugin guarde el token y registre Claude en la carpeta anterior.

1. En Figma, quita el plugin de la lista de desarrollo.
2. Quita el registro de Claude Code:
   ```bash
   claude mcp remove sonda-mcp-connect --scope user
   ```
3. En Claude Desktop, borra la entrada `sonda-mcp-connect` de `claude_desktop_config.json`:
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - Mac: `~/Library/Application Support/Claude/claude_desktop_config.json`
4. Borra las carpetas. Esto elimina también el token guardado.

   Windows (PowerShell):
   ```powershell
   cd $HOME
   Remove-Item -Recurse -Force "$HOME\dev\sonda-mcp-connect"
   Remove-Item -Recurse -Force "$HOME\.figma-console-mcp" -ErrorAction SilentlyContinue
   ```
   Mac:
   ```bash
   cd "$HOME"
   rm -rf "$HOME/dev/sonda-mcp-connect" "$HOME/.figma-console-mcp"
   ```

Para reinstalar, vuelve a la [sección 3](#3-instalación).

## 8. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| El plugin dice "primera vez... haz doble clic en instalar.bat" | No hay ningún servidor corriendo. | Abre Claude o usa `/mcp` > Reconnect. Solo instala si nunca lo hiciste. |
| `Cannot find module ...dist\local.js` | Claude está registrado con una carpeta que ya no existe. | En la carpeta actual: `npm run setup:clients`, y reinicia Claude. |
| Guardas el token y no aparece en `.env` | El plugin habla con un servidor viejo de otra carpeta. | Cierra todas las sesiones de Claude, ábrelas de nuevo y guarda otra vez. |
| El plugin sigue igual después de actualizar | El servidor abierto tiene el código anterior. | `/mcp` > `sonda-mcp-connect` > **Reconnect**, y cierra y abre el plugin. |
| Figma abre un plugin viejo | Figma guarda plugins por id y conserva la entrada anterior. | Quítalo en Plugins > Development (`...` > Remove), cierra Figma del todo e impórtalo de nuevo. |
| No deja borrar la carpeta ("en uso") | Una terminal o un programa está dentro de ella. | Cierra esa terminal y borra de nuevo. |
| Claude Code dice que no encuentra `claude` al instalar | `claude` no está en el PATH de esa ventana. | Ejecuta `npm run setup:clients` en una terminal donde `claude` funcione. |
| `npm warn` al instalar | Es un aviso, no un error. | Los errores aparecen como `npm error`. No uses `npm audit fix --force`. |

Si pides ayuda, indica en qué paso fue y copia el mensaje exacto, sin el token.

## 9. Configuración opcional

En `.env`:

```
# esencial (13 herramientas) | diseno (32) | todo (130, por defecto)
SONDA_TOOLS=esencial
```

Menos herramientas significa menos tokens de Claude por conversación. Se pueden sumar herramientas sueltas, por
ejemplo `SONDA_TOOLS=esencial,figma_get_comments`. Reconecta Claude después de cambiarlo.

No cambies `FIGMA_WS_HOST`: el servidor debe quedarse en `localhost`.

## 10. Qué cambió en esta versión

- Panel **Token y Claude** en el plugin: pegar el token, ver los días que quedan y configurar Claude.
- Instalador de un paso para Windows y Mac.
- Corregido: el vencimiento mostraba un día de más al guardar de noche (se usaba la fecha UTC).
- Plazos disponibles: 1, 7, 30 y 90 días.
- Corregido: un token revocado seguía apareciendo como vigente.
- Dependencias actualizadas: sin vulnerabilidades conocidas ni paquetes obsoletos al instalar (diciembre de 2026).
- Se quitó `wrangler` (publicación en Cloudflare), porque el modo nube no se usa.
- El requisito de Node subió a 22.13.

### Pendientes y límites

- No se ha probado en Mac.
- La suite completa tiene 3 pruebas que ya fallaban antes de estos cambios (`accessibility-scan-no-script-exec` y
  `component-doc-report-3`).
- El servidor acepta conexiones locales sin identificar el origen; ver `SETUP-SONDA.md`, sección 6.

Más detalle técnico en `SETUP-SONDA.md` e historial en `docs/NOTAS-PRUEBA-CASA.md`.
