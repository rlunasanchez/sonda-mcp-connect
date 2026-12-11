# Instalar Sonda MCP Connect (Windows o Mac)

**Antes necesitas:** Node 22.13 o superior, Git, Figma Desktop y Claude (Desktop o Code).

**Si vas a reinstalar:** cierra primero todas las sesiones de Claude, para que no quede un servidor viejo guardando
en la carpeta anterior.

## 1. Clonar

Los comandos usan `$HOME`, que es la carpeta del usuario de cada equipo (en Windows `C:\Users\<usuario>`, en Mac
`/Users/<usuario>`). Copialos tal cual: no hay que escribir ningun nombre.

Windows (PowerShell):

```powershell
New-Item -ItemType Directory -Force "$HOME\dev" | Out-Null
git clone https://github.com/rlunasanchez/sonda-mcp-connect.git "$HOME\dev\sonda-mcp-connect"
```

Mac (Terminal):

```bash
mkdir -p "$HOME/dev"
git clone https://github.com/rlunasanchez/sonda-mcp-connect.git "$HOME/dev/sonda-mcp-connect"
```

## 2. Instalar

Windows:

```powershell
& "$HOME\dev\sonda-mcp-connect\instalar.bat"
```

Mac:

```bash
"$HOME/dev/sonda-mcp-connect/instalar.command"
```

Tambien vale abrir la carpeta y hacer doble clic en el archivo (en Mac, la primera vez, clic derecho > Abrir).
El instalador detecta solo el usuario y la carpeta donde esta.

Instala, compila, crea `.env` y registra Claude. Debe decir "Configurado" en Claude Desktop y Claude Code.
Si Claude Code dice que no encuentra `claude`, ejecuta `npm run setup:clients` en una terminal donde `claude` funcione.

## 3. Reiniciar Claude Desktop

Cierralo del todo (tambien el icono de la bandeja) y abrelo de nuevo.

## 4. Conectar Claude Code

En una sesion nueva o en una ya abierta, escribe:

```
/mcp
```

Elige `sonda-mcp-connect` > **Reconnect**. Debe quedar conectado.

## 5. Importar el plugin en Figma

En Figma Desktop: **Plugins > Development > Import plugin from manifest**. Pega la ruta, que el instalador deja
copiada con el usuario de ese equipo (es `dev/sonda-mcp-connect/figma-desktop-bridge/manifest.json`).

## 6. Ejecutar el plugin

Ejecuta **Sonda MCP Connect Bridge**. Debe decir "Connected".

## 7. Token

1. Crealo en Figma: **Settings > Security > Personal access tokens**, con los permisos minimos.
2. En el plugin: **+** > **Token y Claude**.
3. Pegalo, elige el mismo plazo que en Figma (1, 7, 30 o 90 dias) y pulsa **Guardar token**.

No pegues el token en ningun chat.

## 8. Probar

Pide a Claude:

```
lee los componentes de este archivo de Figma
```

## Si algo falla

Anota en que paso fue y el mensaje exacto.

Manual completo (uso, actualizar, desinstalar y problemas frecuentes): `MANUAL.md`.
