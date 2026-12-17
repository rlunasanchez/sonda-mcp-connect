# Notas de la rama `feature/token-y-config-claude` (historico)

> **2026-12-10:** probado e integrado en `main`. Para instalar usa `INSTALAR.md`; las reglas de abajo sobre
> no tocar `main` y las pruebas pendientes eran de la etapa de prueba.

Escrito el 2026-12-09 en el equipo del escritorio. Si eres Claude y lees esto en casa: aqui esta todo lo que se pidio,
se hizo, se decidio, se probo y falta probar. Habla en espanol con el usuario (Rodrigo). Empieza por la seccion 1.

---

## 1. QUE HACER EN CASA (guia paso a paso)

**Reglas:** `main` es la version que funciona (commit `0c8c61f`): no la modifiques ni la borres. No borres la instalacion
actual hasta que Rodrigo diga que esta rama funciona. Para volver atras: `git checkout main` y `npm run build:local`.
El token de Figma nunca va en un chat ni en un archivo versionado: vive solo en `.env`.

### Preparacion (una vez)
1. Necesitas Node 22.13 o mas nuevo (`node -v`), Git, Figma Desktop y Claude Code.
2. Descarga la rama en una **carpeta nueva** (para no pisar la que funciona; fuera de OneDrive/iCloud/Dropbox):
   ```bash
   git clone https://github.com/rlunasanchez/sonda-mcp-connect.git sonda-prueba
   cd sonda-prueba
   git checkout feature/token-y-config-claude
   ```
   Si ya tienes un clon: `git fetch origin && git checkout feature/token-y-config-claude && git pull`.
3. Instala todo con un paso: **doble clic en `instalar.bat`** (Windows) o `instalar.command` (Mac; la primera vez clic
   derecho > Abrir). Tambien: `npm run instalar`. Hace: comprobar Node, `npm ci`, compilar, crear `.env`, registrar
   Claude Desktop y Claude Code. Debe terminar con "Configurado" en ambos. Si Claude Code dice que no encuentra
   `claude`, ejecuta `npm run setup:clients` en una terminal normal donde `claude` funcione.
4. Crea el token en Figma (Settings > Security > Personal access tokens), con los permisos minimos, y **anota el plazo**
   que elijas (1, 7, 30 o 90 dias). No lo pegues en ningun chat.
5. Opcional: en `.env` pon `SONDA_TOOLS=esencial` (menos tokens por conversacion). Para `figma_get_comments`:
   `SONDA_TOOLS=esencial,figma_get_comments`.

### Primer uso
6. Cierra **Claude Desktop del todo** (tambien el icono de la bandeja) y abrelo. En Claude Code abre una sesion nueva y
   escribe `/mcp`: `sonda-mcp-connect` debe aparecer conectado.
7. En Figma: Plugins > Development > Import plugin from manifest > `figma-desktop-bridge/manifest.json` de la carpeta
   nueva. Si ya tienes importado el plugin de `main`, quitalo solo en Figma (no borres su carpeta) o distingue cual es cual.
8. Ejecuta "Sonda MCP Connect Bridge": debe mostrar que esta conectado.
9. Pulsa `+` y luego **Token y Claude**:
   - Pega el token, elige el mismo plazo que en Figma, **Guardar token**. Debe salir "Token vigente: quedan N dias".
   - Si ya tenias token en `.env` y solo quieres poner la fecha: deja el campo del token vacio, elige el plazo y guarda.
   - Comprueba que los dos estados de Claude digan "Configurado".
10. Abre un archivo de Figma y pidele a Claude: "lee los componentes de este archivo".

### Que comprobar y reportar
Marca cada casilla. Si algo falla, anota **en que paso** y el **mensaje exacto**, y dile a Claude.

- [ ] `instalar.bat` / `npm run instalar` termina sin error y dice "Configurado" en Claude Desktop y Claude Code.
- [ ] `instalar.command` funciona en macOS (permiso de ejecucion), si se usa Mac.
- [ ] Con el plugin importado y **sin** servidor corriendo, a los 12 s aparece el aviso de primera vez; desaparece al conectar.
- [ ] Claude Desktop reiniciado: `sonda-mcp-connect` conectado. Claude Code: `/mcp` lo muestra conectado.
- [ ] El plugin abre en Figma y conecta (nunca se ha probado en Figma con esta copia).
- [ ] Al pulsar `+` aparece "Token y Claude"; el panel se ve bien en tema claro y oscuro y la ventana se redimensiona.
- [ ] Token real guardado: aparece en `.env`, sale "quedan N dias" y las herramientas REST funcionan sin reiniciar.
- [ ] Token falso: Figma lo rechaza y `.env` no cambia.
- [ ] Linea de dias: amarilla con 7 o menos, roja si vencio (editar `SONDA_TOKEN_EXPIRES` en `.env` y reiniciar para probar).
- [ ] El boton "Configurar Claude Desktop y Claude Code" repara la configuracion si se borra la entrada.
- [ ] Claude Desktop de la Microsoft Store (si lo usa): la ruta del config es la correcta.
- [ ] Con varios servidores abiertos (puertos 9223-9232): el token nuevo llega a todos.
- [ ] El token no aparece en ningun log del servidor.
- [ ] Claude lee los componentes de un archivo real.

### Cuando todo funcione
Preguntar a Rodrigo si quiere fusionar la rama a `main` (**solo con su aprobacion**) y actualizar `SETUP-SONDA.md`
(seccion 6, estado) y este archivo. Si algo falla, corregir en esta rama, nunca en `main`.

---

## 2. Que se pidio (en orden)

1. Seguir trabajando en el plugin `sonda-mcp-connect` (fork de `southleft/figma-console-mcp`). La carpeta de trabajo
   del escritorio estaba vacia: se clono el repo.
2. Pegar el token de Figma en el plugin y que se guarde solo en `.env` (sin copiarlo a mano).
3. Ver al conectar cuantos dias le quedan al token y poder cambiarlo por uno nuevo.
4. Que al seleccionar el plugin se configuren Claude Desktop y Claude Code, sin conexiones manuales.
5. Hacerlo en una **copia** en git (rama) para no arruinar la version que funciona, documentarlo y no borrar la otra
   hasta probar en casa.
6. Mas automatizado: menos pasos a mano (por eso el instalador de un paso).

## 3. Que se hizo

Commits de la rama (sobre `main` = `0c8c61f`): `83adecb` funciones de token y Claude, `b1daca7` notas de casa,
`44703ae` instalador de un paso y aviso de primera vez, y el commit de esta actualizacion de documentos.

| Pieza | Archivo |
|---|---|
| Logica (token, expiracion, registro en Claude Desktop/Code, manejo de mensajes) | `src/core/sonda-config.ts` |
| Gancho: mensajes `SONDA_*` emiten el evento `sondaRequest` | `src/core/websocket-server.ts` (bloque "SONDA" en `handleMessage`) |
| Gancho: `on("sondaRequest")` reinicia el cliente REST al cambiar el token | `src/local.ts` (cerca de `fileConnected`) |
| Panel "Token y Claude", linea de dias, aviso de primera vez, logica JS | `figma-desktop-bridge/ui.html` (buscar "SONDA") |
| Registro de Claude por consola | `scripts/setup-clients.mjs` (`npm run setup:clients`) |
| Instalacion en un paso | `scripts/instalar.mjs`, `instalar.bat`, `instalar.command` (`npm run instalar`; `--sin-clientes` no toca Claude) |
| Pruebas | `tests/sonda-config.test.ts` (14 pruebas) |
| Documentacion | `SETUP-SONDA.md` seccion 8, este archivo, aviso en `CLAUDE.md`, `.env.example` |

Mensajes WebSocket plugin -> servidor: `SONDA_GET_STATUS`, `SONDA_SET_TOKEN {token?, days|null}`,
`SONDA_CONFIGURE_CLIENTS`. Respuesta: `<tipo>_RESULT` con el mismo `reqId`. El token nunca vuelve en una respuesta.
Escribir token y configurar clientes solo se acepta de un socket que ya envio `FILE_INFO`.

## 4. Decisiones y por que

- **Expiracion introducida por el usuario**: la API de Figma no informa cuando vence un token personal. Se guarda
  `SONDA_TOKEN_EXPIRES=AAAA-MM-DD` en `.env` segun el plazo elegido al pegar el token (1/7/30/90 dias).
- **El plugin no puede configurar Claude por si solo**: corre aislado en Figma (no escribe archivos ni ejecuta comandos)
  y solo habla con un servidor ya corriendo; el servidor lo arranca Claude. Por eso el primer registro lo hace el
  instalador (`instalar`/`setup:clients`) y el boton del plugin sirve despues para consultar y reparar. Una alternativa
  descartada: que el servidor se registre solo en cada arranque (modifica configuraciones sin pedirlo y no resuelve el
  primer arranque). Si Rodrigo la quiere, se puede anadir.
- **Claude Desktop**: edita `claude_desktop_config.json` (copia `.sonda.bak`, conserva otros servidores, no toca JSON
  invalido). Usa `process.execPath` (ruta absoluta de node) porque Desktop suele no tener node en el PATH, y
  `--env-file=<repo>/.env`. Soporta tambien la ruta de la version Microsoft Store (`%LOCALAPPDATA%\Packages\Claude_*`).
- **Claude Code**: usa el CLI (`claude mcp remove` + `claude mcp add --scope user`), no edita `~/.claude.json` a mano.
  Si el servidor lo arranco Claude Desktop, puede que el PATH no tenga `claude`: en ese caso usar la terminal.
- Se crea un `.env` vacio si no existe, porque `node --env-file` falla cuando falta el archivo.
- Seguridad: el servidor sigue aceptando conexiones locales sin origen o con origen `null`; otro programa local podria
  imitar al plugin. No es peor que antes (ya podria leer `.env`), pero sigue abierto el "token compartido" de `SETUP-SONDA.md` seccion 6.

## 5. Lo que se probo (equipo del escritorio, 2026-12-09)

- `tsc -p tsconfig.local.json` compila sin errores.
- 14 pruebas nuevas pasan. Suite completa: 5 suites fallan **igual sin los cambios** (preexistentes):
  `accessibility-scan-no-script-exec`, `component-doc-report-3`, `history/generate-component-doc-history`,
  `history/git-history`, `port-discovery`.
- Servidor real arrancado en el puerto 9223 y consultado por WebSocket: `SONDA_GET_STATUS` responde; `SONDA_SET_TOKEN`
  desde un socket sin identificar responde "Conexion no identificada".
- `node scripts/instalar.mjs --sin-clientes` corre completo. El JavaScript de `ui.html` no tiene errores de sintaxis.
- **No se ejecuto** el registro real en Claude Desktop / Claude Code (para no tocar la configuracion de ese equipo), ni el
  plugin dentro de Figma, ni macOS, ni la version de Microsoft Store.

## 6. Problemas conocidos del entorno del escritorio (no son del codigo)

- Desde la consola de Claude Code en esa maquina, `cmd.exe` no encontraba `node`, `git` ni `claude` en el PATH. Por eso
  `npm ci` fallo en el script de `sharp` (se uso `npm ci --ignore-scripts`) y `npm run build:local` no pudo ejecutar su
  `chmod` final. Solucion usada: `export PATH="$(dirname "$(which node)"):$PATH"` y llamar `node node_modules/typescript/bin/tsc`
  y `node node_modules/jest/bin/jest.js`. Es probable que en casa no pase.
- El hook `.githooks/pre-commit` necesita `sh` en el PATH (`C:\Program Files\Git\bin`). No se uso `--no-verify`.
- `python` en esa maquina es el atajo de la Microsoft Store y se cuelga: usar `node` para scripts.
- Para subir a GitHub desde Claude Code en Windows se uso la sesion de `gh` sin tocar la configuracion de git:
  `git -c credential.helper= -c "credential.helper=!\"<ruta a gh>\" auth git-credential" push`.
- Al arrancar, el servidor copia el plugin a `~/.figma-console-mcp/plugin`; si Rodrigo importo el plugin desde esa
  carpeta, arrancar esta rama la sobrescribe con la version nueva (en el escritorio ya ocurrio al probar).

## 7. Pendientes abiertos

- Token compartido en el WebSocket local (`SETUP-SONDA.md` seccion 6).
- Pasar el fork publico a un repositorio privado manteniendo el remoto `upstream`.
- Fusionar a `main` solo cuando Rodrigo apruebe tras probar en casa.
- Opcional: que el servidor se registre solo en cada arranque (ver decisiones).

## 8. Decision: boton "Configurar Claude Desktop y Claude Code" del plugin

- `instalar.bat` / `instalar.command` ya registran Claude Desktop y Claude Code (paso 5): el usuario no tiene que pulsar nada en el plugin ni escribir comandos.
- El boton se queda como via de reparacion (carpeta movida, entrada borrada de la configuracion). Aparece **solo si Claude no esta configurado** (Claude Desktop o Claude Code), no segun el token. Si ambos estan configurados, ni el boton ni su linea de estado se ven.
- El plugin comprueba la configuracion cada 10 s con el plugin abierto, igual que el token. Mensaje `SONDA_GET_CLIENTS`: lee el archivo de Claude Desktop y el `~/.claude.json` de Claude Code, sin lanzar el comando `claude`. Contra un servidor viejo que no conoce ese mensaje, el plugin cae a `SONDA_GET_STATUS` (mas lento, cada 30 s).
- Tras un "Listo", durante 45 s se ignoran las respuestas de "falta configurar" (pueden ser respuestas viejas en vuelo) para que el boton no reaparezca. Si no llega respuesta a la configuracion, se deja de ignorar a los 30 s.
- Idea descartada por ahora: renombrarlo a "Reparar conexion con Claude (opcional)". Tambien se descarto un "Listo" verde permanente en el plugin.

## 9. Token: que se ve y que pasa si lo revocan

- Con token valido (con dias) el formulario (pegar token, plazo, Guardar token) se oculta. Vuelve si no hay token, esta vencido o Figma lo rechaza. Al guardar dice "Token guardado y activo." (no hace falta reiniciar Claude: el servidor recarga el token al guardarlo).
- El servidor pregunta a Figma por el token cada 15 s (`startTokenWatch`). Si Figma lo rechaza (401, o 403 con "Invalid token"), `revokedGateMessage` bloquea todos los comandos al plugin; un 403 por falta de scope cuenta como valido. Antes la compuerta solo miraba que hubiera token y la fecha.
- El plugin consulta el token cada 10 s. Si deja de servir: la barra de estado se pone roja ("Token no valido — la IA no puede trabajar"), el panel "Token y Claude" se abre solo con el formulario (una vez por cambio) y el mensaje viejo de "guardado" se borra.
- Probado a mano en la maquina de pruebas: revocar el token con el plugin abierto, borrar la configuracion de Claude con el plugin abierto, y reabrir el plugin tras actualizar `ui.html` (Figma solo lo recarga al abrir el plugin; un plugin ya abierto sigue con el `ui.html` anterior).
- Pendiente: un token revocado se nota en ~25 s, no al instante; offline el estado queda "sin comprobar" y no bloquea.

## 10. Reglas de redaccion de los manuales

- Sin fechas y sin la palabra "ojo" (ni "a ojo"). En su lugar: "Importante" o "Atencion". Antes de entregar los PDF, buscar `ojo` (sin distinguir mayusculas) en los textos fuente y en el HTML generado.
- El paso 8 del manual usa "Importante:" para avisar que, con el plugin abierto, Claude tambien puede modificar el archivo.
