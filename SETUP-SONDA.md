# Sonda MCP Connect: setup (Windows and macOS)

Requirements: Node.js 18 or newer, Git, Figma Desktop, Claude Code.

## 1. Download and build

```bash
git clone https://github.com/rlunasanchez/sonda-mcp-connect.git
cd sonda-mcp-connect
git remote add upstream https://github.com/southleft/figma-console-mcp.git
npm ci
npm run build:local
```

`npm ci` installs exactly the versions in `package-lock.json`. Run `npm audit` afterwards and review the result.

## 2. Register the server in Claude Code

Use the absolute path to `dist/local.js`.

```bash
# macOS
claude mcp add --scope user sonda-mcp-connect -- node --env-file=/Users/<you>/sonda-mcp-connect/.env /Users/<you>/sonda-mcp-connect/dist/local.js

# Windows (PowerShell)
claude mcp add --scope user sonda-mcp-connect -- node --env-file=C:\Users\<you>\sonda-mcp-connect\.env C:\Users\<you>\sonda-mcp-connect\dist\local.js
```

`--scope user` makes the server available in every folder (without it, it only exists in the folder where you ran
the command, and the skill would not see it when you work in another project folder).

`--env-file` (Node 22.13 or newer) makes Node read the token from `.env`, so the token never goes into the
Claude Code configuration. The flag must come before the path to `dist/local.js`. Create the `.env` first (next step).

Check it with `/mcp` inside Claude Code: `sonda-mcp-connect` must appear as connected.

### The Figma token lives only in `.env`

The plugin connects with a Figma personal access token. Create it in Figma (Settings, Security) with the
minimum scopes, then:

```bash
cp .env.example .env          # Windows: copy .env.example .env
# edit .env and set FIGMA_ACCESS_TOKEN=<your token>
chmod 600 .env                # macOS only; on Windows keep the file inside your user folder
```

- **The token never goes to the cloud.** `.env` is git-ignored: never commit it, never paste it in a chat
  (Claude included), and keep this folder outside OneDrive, iCloud, Dropbox and Google Drive synced folders.
- Turn on the commit guard once per clone: `git config core.hooksPath .githooks`. It blocks any staged `.env`
  file and any text that looks like a Figma token.
- Do not use `claude mcp add -e FIGMA_ACCESS_TOKEN=...`: that would store the token in the Claude Code configuration too.
- Check before every push: `git status` must not list `.env`.
- If the token is ever exposed, revoke it in Figma and create a new one.

## 3. Import the plugin in Figma

Figma Desktop: Plugins, Development, Import plugin from manifest, then pick
`figma-desktop-bridge/manifest.json`. Open your file and run "Sonda MCP Connect Bridge".
It must show as connected.

## 4. Safety rules

- Keep the server on `localhost`. Do not set `FIGMA_WS_HOST=0.0.0.0`.
- The write tools can change or delete things in your Figma file. Save a named version in the
  Figma version history before a creation session.
- This fork has no cloud mode: the plugin manifest only allows `localhost`.

## 5. Pull updates from the original project

```bash
git fetch upstream
git log main..upstream/main --oneline        # see what changed
git checkout -b update/upstream-$(date +%F)  # on Windows use any branch name
git merge upstream/main
node scripts/rebrand.mjs                     # re-applies the Sonda changes
git diff HEAD~1 -- package.json package-lock.json   # review dependency changes before building
npm ci && npm run build:local && npm test
```

Review new dependencies, install scripts and network calls before merging into `main`.
The branch `upstream-mirror` is an untouched copy of the original at v1.46.0.

## 6. Status and pending (notes for the next session)

- Built and pushed, **not yet compiled or tested in Figma**: run step 1 to 3 and check that the bridge plugin shows as connected.
- The Figma token lives only in the local `.env` (loaded with `node --env-file`). Never in the cloud, a chat or a synced folder.
- This repository is a **public fork** (GitHub does not allow private forks). Pending: duplicate it into a private repository, keep the `upstream` remote and delete the public fork.
- Optional hardening: require a shared token on the local WebSocket (today it accepts connections without an origin or with origin `null`). Keep it as an isolated patch, it touches `src/core/websocket-server.ts` and `figma-desktop-bridge/ui.html`.
- This plugin is separate from the `sonda-figma-to-fullstack` skill (private repo `rlunasanchez/sonda-skill`, see its `docs/NOTAS-COMPLETAS.md`). They only share the MCP connection.

## 7. Consumo de tokens: `SONDA_TOOLS`

Cada conversacion envia al modelo la definicion de todas las herramientas publicadas. Con las 130 son unos
54.000 tokens. `SONDA_TOOLS` en el `.env` elige cuales publicar (lo lee el servidor al arrancar; reinicia el cliente):

| Valor | Herramientas | Tokens aprox. | Para que |
|---|---|---|---|
| `esencial` | 13 | 6.000 | Leer el archivo abierto, ejecutar codigo en Figma (`figma_execute`), capturas. Basta para la skill. |
| `diseno` | 32 | 12.500 | Lo anterior + crear y editar nodos, variables y componentes. |
| `todo` o sin definir | 130 | 54.500 | Comportamiento original. |
| lista | las que indiques | segun | Por ejemplo `esencial,figma_get_comments` (los comentarios necesitan token). |

Un nombre mal escrito se avisa por stderr (`[sonda] SONDA_TOOLS: no such tool(s)...`). El codigo esta en
`src/core/tool-profiles.ts` y se engancha con una linea en `createMcpServer()` de `src/local.ts`
(al traer cambios del original, revisa que esa linea siga ahi).

## 8. Rama `feature/token-y-config-claude` (copia de prueba)

**Esta rama es una copia de trabajo. `main` no se ha tocado y sigue siendo la version que funciona.**
No borrar `main` ni la instalacion actual hasta probar esta rama en casa. Para volver atras basta
`git checkout main` (y `npm run build:local`).

Probar la rama en casa:

```bash
git fetch origin
git checkout feature/token-y-config-claude
npm ci && npm run build:local
npm run setup:clients        # registra el servidor en Claude Desktop y Claude Code (una sola vez)
```

Reinicia Claude Desktop (cerrarlo del todo) y abre una sesion nueva de Claude Code. Despues, en Figma:
abre el plugin, pulsa `+` y luego **Token y Claude**.

### Que anade

1. **Pegar el token en el plugin.** El token se escribe en el `.env` local (`FIGMA_ACCESS_TOKEN`). Antes de guardarlo
   se comprueba con Figma (`GET /v1/me`); si Figma lo rechaza no se guarda nada. El servidor aplica el token nuevo
   sin reiniciar (las herramientas que usan la API REST). El token no viaja de vuelta al plugin ni se escribe en logs.
2. **Dias que le quedan al token.** El plugin muestra una linea con "quedan N dias" (amarillo con 7 o menos,
   rojo si vencio). **Figma no informa la fecha de vencimiento de un token**, por eso al pegarlo eliges el mismo
   plazo que elegiste en Figma (30, 60, 90 dias, 1 dia o sin vencimiento). Se guarda como `SONDA_TOKEN_EXPIRES=AAAA-MM-DD`
   en el `.env`. Para renovar: crea el token nuevo en Figma, pegalo y elige el plazo.
3. **Configurar Claude Desktop y Claude Code.** El boton escribe la configuracion por ti:
   - Claude Desktop: agrega `sonda-mcp-connect` a `claude_desktop_config.json` (guarda copia `.sonda.bak`, conserva
     tus otros servidores y no toca un archivo que no sea JSON valido). Usa la ruta absoluta de `node`.
   - Claude Code: ejecuta `claude mcp add --scope user ...`.
   - Crea el `.env` vacio si no existe (`node --env-file` falla si falta).

### Limite importante

El plugin solo puede hablar con un servidor que **ya esta corriendo**, y el servidor solo corre si Claude lo arranca.
Por eso la primera configuracion se hace con `npm run setup:clients`; despues el boton del plugin sirve para
revisar el estado y repararla (por ejemplo si mueves la carpeta).

### Seguridad

- Guardar token y configurar clientes solo se acepta de un socket que ya envio `FILE_INFO` (se comporta como el plugin).
  El servidor sigue aceptando conexiones locales sin origen o con origen `null`, asi que otro programa de tu equipo
  podria imitarlo: no es peor que antes (puede leer el `.env`), pero sigue pendiente el token compartido del punto 6.
- Si hay varias instancias del servidor (puertos 9223-9232), el plugin envia el token a todas; las que no esten
  conectadas lo leeran del `.env` al reiniciarse.

### Estado de la prueba

- Compilado y 14 pruebas nuevas pasan (`tests/sonda-config.test.ts`); servidor arrancado y consultado por WebSocket.
- **No probado**: interfaz del plugin dentro de Figma, registro real en Claude Code / Claude Desktop, ni Windows con
  Claude Desktop de la Microsoft Store.
- Archivos nuevos: `src/core/sonda-config.ts`, `scripts/setup-clients.mjs`. Parches pequenos en
  `src/core/websocket-server.ts` (mensajes `SONDA_*`), `src/local.ts` (un `on("sondaRequest")`) y `figma-desktop-bridge/ui.html`.
  Al traer cambios del original, revisa que sigan ahi.
- El servidor copia el plugin a `~/.figma-console-mcp/plugin` cada vez que arranca: si importas el plugin desde esa
  carpeta, arrancar esta rama la sobrescribe con la version nueva.

### Instalacion en un paso (rama `feature/token-y-config-claude`)

Windows: doble clic en `instalar.bat`. macOS: doble clic en `instalar.command` (la primera vez, clic derecho > Abrir).
O desde la terminal: `npm run instalar`. Comprueba Node, instala, compila, crea el `.env` y registra Claude Desktop
y Claude Code; al final imprime lo que falta (reiniciar Claude, importar el manifest, pegar el token).
`node scripts/instalar.mjs --sin-clientes` hace todo menos tocar la configuracion de Claude.
Si abres el plugin y no encuentra ningun servidor durante 12 segundos, muestra un aviso apuntando a estos archivos.

Pasos cortos: `docs/PASOS-CASA.md`. Guia completa para probar esta rama en casa, historial y pendientes: `docs/NOTAS-PRUEBA-CASA.md`.
