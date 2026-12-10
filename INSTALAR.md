# Instalar Sonda MCP Connect (Windows o Mac)

**Antes necesitas:** Node 22.13 o superior, Git, Figma Desktop y Claude (Desktop o Code).

**Si vas a reinstalar:** cierra primero todas las sesiones de Claude, para que no quede un servidor viejo guardando
en la carpeta anterior.

## 1. Clonar

En PowerShell (Windows) o Terminal (Mac), en la carpeta donde quieras dejarlo:

```bash
git clone https://github.com/rlunasanchez/sonda-mcp-connect.git
```

## 2. Instalar

Entra en la carpeta `sonda-mcp-connect` y haz doble clic en:

- Windows: `instalar.bat`
- Mac: `instalar.command` (la primera vez, clic derecho > Abrir)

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
copiada (es `figma-desktop-bridge/manifest.json` dentro de la carpeta).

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
