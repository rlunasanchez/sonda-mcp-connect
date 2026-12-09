# Notas para probar en casa (rama `feature/token-y-config-claude`)

Escrito el 2026-12-09 al terminar la sesion de desarrollo. Si eres Claude y lees esto en casa: aqui esta todo lo que
se decidio, lo que se probo y lo que falta. Hablar en espanol con el usuario.

## Reglas del usuario para esta rama

- Es una **copia de trabajo**. `main` es la version que funciona: **no modificarla ni borrarla**, y no borrar la
  instalacion actual hasta que el usuario pruebe esta rama en casa y diga que va bien.
- Volver atras: `git checkout main && npm run build:local`.
- No pegar el token de Figma en chats ni en archivos versionados. Vive solo en `.env` (ignorado por git).

## Que se pidio

1. Pegar el token de Figma en el plugin y que se guarde solo en `.env` (sin copiarlo a mano).
2. Ver al conectar cuantos dias le quedan al token y poder cambiarlo por uno nuevo.
3. Que el plugin deje configurados Claude Desktop y Claude Code, sin conexiones manuales.

## Que se hizo

| Pieza | Archivo |
|---|---|
| Logica (token, expiracion, registro en Claude Desktop/Code, manejo de mensajes) | `src/core/sonda-config.ts` |
| Gancho: mensajes `SONDA_*` emiten el evento `sondaRequest` | `src/core/websocket-server.ts` (bloque "SONDA" en `handleMessage`) |
| Gancho: `on("sondaRequest")` reinicia el cliente REST al cambiar el token | `src/local.ts` (cerca de `fileConnected`) |
| Panel "Token y Claude", linea de dias, logica JS | `figma-desktop-bridge/ui.html` (buscar "SONDA") |
| Registro inicial por consola | `scripts/setup-clients.mjs` (`npm run setup:clients`) |
| Instalacion en un paso | `scripts/instalar.mjs`, `instalar.bat`, `instalar.command` (`npm run instalar`); aviso de primera vez en `ui.html` (`#sonda-install-hint`) |
| Pruebas | `tests/sonda-config.test.ts` (14 pruebas) |
| Documentacion de uso | `SETUP-SONDA.md` seccion 8 |

Mensajes WebSocket plugin -> servidor: `SONDA_GET_STATUS`, `SONDA_SET_TOKEN {token?, days|null}`,
`SONDA_CONFIGURE_CLIENTS`. Respuesta: `<tipo>_RESULT` con el mismo `reqId`. El token nunca vuelve en una respuesta.
Escribir token y configurar clientes solo se acepta de un socket que ya envio `FILE_INFO`.

## Decisiones y por que

- **Expiracion introducida por el usuario**: la API de Figma no informa cuando vence un token personal. Se guarda
  `SONDA_TOKEN_EXPIRES=AAAA-MM-DD` en `.env` segun el plazo elegido al pegar el token (30/60/90/1 dia/sin vencimiento).
- **Primer registro por consola**: el plugin solo habla con un servidor ya corriendo y el servidor lo arranca Claude;
  por eso `npm run setup:clients` hace el primer registro y el boton del plugin repara/consulta despues.
- **Claude Desktop**: edita `claude_desktop_config.json` (copia `.sonda.bak`, conserva otros servidores, no toca JSON
  invalido). Usa `process.execPath` (ruta absoluta de node) porque Desktop suele no tener node en el PATH, y
  `--env-file=<repo>/.env`. Soporta tambien la ruta de la version Microsoft Store (`%LOCALAPPDATA%\Packages\Claude_*`).
- **Claude Code**: usa el CLI (`claude mcp remove` + `claude mcp add --scope user`), no edita `~/.claude.json` a mano.
- Se crea un `.env` vacio si no existe, porque `node --env-file` falla cuando falta el archivo.

## Lo que se probo (en la maquina del escritorio, 2026-12-09)

- `tsc -p tsconfig.local.json` compila sin errores.
- 14 pruebas nuevas pasan. Suite completa: 5 suites fallan **igual sin mis cambios** (preexistentes):
  `accessibility-scan-no-script-exec`, `component-doc-report-3`, `history/generate-component-doc-history`,
  `history/git-history`, `port-discovery`.
- Servidor real arrancado en el puerto 9223 y consultado por WebSocket: `SONDA_GET_STATUS` responde; `SONDA_SET_TOKEN`
  desde un socket sin identificar responde "Conexion no identificada" (correcto).

## Lo que NO se probo (hacer en casa)

Marcar cada punto al probarlo.

- [ ] `git fetch origin && git checkout feature/token-y-config-claude`, luego doble clic en `instalar.bat` (o `npm run instalar`): termina con "Configurado" en Claude Desktop y Claude Code. (Probado solo con `--sin-clientes` en el escritorio: la parte de registrar Claude NO se ejecuto alli a proposito.)
- [ ] Con el plugin importado y sin servidor corriendo, a los 12 s aparece el aviso de primera vez; desaparece al conectar.
- [ ] `instalar.command` en macOS (permiso de ejecucion).
- [ ] Reiniciar Claude Desktop del todo: `sonda-mcp-connect` aparece conectado. En Claude Code: `/mcp` lo muestra conectado.
- [ ] El plugin abre en Figma y conecta (esto tampoco se habia probado antes en la rama `main` de esta copia).
- [ ] Al pulsar `+` aparece "Token y Claude"; el panel se ve bien en tema claro y oscuro y la ventana se redimensiona.
- [ ] Pegar un token real y elegir plazo: se guarda en `.env`, aparece "quedan N dias" y las herramientas REST
      (p. ej. `figma_get_comments`, necesita `SONDA_TOOLS` que la incluya) funcionan sin reiniciar.
- [ ] Pegar un token falso: Figma lo rechaza y `.env` no cambia.
- [ ] Linea de dias: amarilla con 7 o menos, roja si vencio (probar editando `SONDA_TOKEN_EXPIRES` en `.env` y reiniciando).
- [ ] Boton "Configurar Claude Desktop y Claude Code" repara la configuracion si se borra la entrada.
- [ ] Claude Desktop de la Microsoft Store (si el usuario lo usa): confirmar la ruta del config.
- [ ] Con varios servidores abiertos (varios puertos): el token nuevo llega a todos.
- [ ] El token no aparece en ningun log del servidor.

## Problemas conocidos del entorno del escritorio (no son del codigo)

- Desde la consola de Claude Code en esa maquina, `cmd.exe` no encontraba `node` ni `claude` en el PATH. Por eso
  `npm ci` fallo en el script de `sharp` (se uso `npm ci --ignore-scripts`) y `npm run build:local` no pudo ejecutar su
  `chmod` final. Solucion usada: `export PATH="$(dirname "$(which node)"):$PATH"` y llamar `node node_modules/typescript/bin/tsc`
  y `node node_modules/jest/bin/jest.js`. Es probable que en casa no pase.
- El hook `.githooks/pre-commit` necesita `sh` en el PATH (`C:\Program Files\Git\bin`). No se uso `--no-verify`.
- Para subir a GitHub desde Claude Code en Windows se uso la sesion de `gh` sin tocar la configuracion de git:
  `git -c credential.helper= -c "credential.helper=!\"<ruta a gh>\" auth git-credential" push`.
- Al arrancar, el servidor copia el plugin a `~/.figma-console-mcp/plugin`; si el usuario importo el plugin desde esa
  carpeta, arrancar esta rama la sobrescribe con la version nueva.

## Pendientes que siguen abiertos

- Token compartido en el WebSocket local (hoy acepta conexiones sin origen o con origen `null`): ver `SETUP-SONDA.md` seccion 6.
- Pasar el fork publico a un repositorio privado manteniendo el remoto `upstream`.
- Cuando el usuario confirme que la rama funciona: fusionar a `main` (con su aprobacion) y actualizar `SETUP-SONDA.md`.
