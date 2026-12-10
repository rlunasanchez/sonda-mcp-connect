# Instalar en un equipo nuevo (Windows o Mac)

Para reinstalar, cierra antes todas las sesiones de Claude: un servidor viejo abierto guardaria en la carpeta anterior.
Antes: Node 22.13 o mas nuevo, Git, Figma Desktop y Claude (Desktop o Code).

1. **Clona**:
   ```bash
   git clone https://github.com/rlunasanchez/sonda-mcp-connect.git
   ```
2. **Doble clic** dentro de la carpeta en `instalar.bat` (Windows) o `instalar.command` (Mac; la primera vez clic
   derecho > Abrir). Instala, compila, crea `.env` y registra Claude. Debe decir "Configurado" en ambos.
   Si Claude Code dice que no encuentra `claude`, ejecuta `npm run setup:clients` en una terminal normal.
3. **Claude Desktop**: cierralo del todo (tambien en la bandeja) y abrelo de nuevo.
   **Claude Code**: escribe `/mcp`, elige `sonda-mcp-connect` y pulsa **Reconnect**.
4. **En Figma**: Plugins > Development > Import plugin from manifest. La ruta ya queda copiada: pegala.
   Ejecuta "Sonda MCP Connect Bridge".
5. **Token**: crealo en Figma (Settings > Security > Personal access tokens). En el plugin: `+` > **Token y Claude**,
   pegalo, elige el mismo plazo (1, 7, 30 o 90 dias) y **Guardar token**. No lo pegues en ningun chat.
6. **Prueba**: pide a Claude "lee los componentes de este archivo".

## Si algo falla
Anota el paso y el mensaje exacto. Detalle completo en `docs/NOTAS-PRUEBA-CASA.md`.
