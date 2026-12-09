# Pasos para probar en casa

Rama de prueba: `feature/token-y-config-claude`. La version que funciona (`main`) no se toca.
No borres la instalacion actual hasta confirmar que esta rama funciona.
Detalle completo, historial y lista de comprobaciones: `docs/NOTAS-PRUEBA-CASA.md`.

1. **Descarga la rama en una carpeta nueva** (sin pisar la que funciona):
   ```bash
   git clone https://github.com/rlunasanchez/sonda-mcp-connect.git sonda-prueba
   cd sonda-prueba
   git checkout feature/token-y-config-claude
   ```
2. **Doble clic en `instalar.bat`** (Windows) o `instalar.command` (Mac; la primera vez clic derecho > Abrir).
   Tambien vale `npm run instalar`. Debe terminar con "Configurado" en Claude Desktop y Claude Code.
   Si Claude Code dice que no encuentra `claude`, ejecuta `npm run setup:clients` en una terminal normal.
3. **Crea el token en Figma**: Settings > Security > Personal access tokens, con los permisos minimos.
   Anota el plazo que elijas (30, 60 o 90 dias). No lo pegues en ningun chat.
4. **Cierra Claude Desktop del todo** (tambien en la bandeja) y abrelo de nuevo. En Claude Code abre una sesion nueva
   y escribe `/mcp`: `sonda-mcp-connect` debe aparecer conectado.
5. **En Figma**: Plugins > Development > Import plugin from manifest > `figma-desktop-bridge/manifest.json`
   de la carpeta nueva. Ejecuta "Sonda MCP Connect Bridge": debe mostrar que esta conectado.
6. **En el plugin**: pulsa `+` y luego **Token y Claude**. Pega el token, elige el mismo plazo que en Figma y pulsa
   **Guardar token**. Debe salir "Token vigente: quedan N dias". Los dos estados de Claude deben decir "Configurado".
7. **Prueba con Claude**: abre un archivo en Figma y pide "lee los componentes de este archivo".

## Si algo falla
Anota en que paso fue y el mensaje exacto, y dile a Claude que lea `docs/NOTAS-PRUEBA-CASA.md`.
Para volver a la version que funciona: `git checkout main` y `npm run build:local`.
