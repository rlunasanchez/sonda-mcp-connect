// SONDA: one-step install. Run with `npm run instalar` or double-click instalar.bat (Windows) / instalar.command (macOS).
// Does: check Node, install dependencies, build, create .env, register Claude Desktop and Claude Code.
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const step = (n, text) => console.log(`\n[${n}/5] ${text}`);
const run = (cmd) => spawnSync(cmd, { shell: true, stdio: "inherit" }).status === 0;
const die = (msg) => {
	console.error(`\nERROR: ${msg}`);
	process.exit(1);
};

step(1, "Comprobando Node");
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) die(`Hace falta Node 22.13 o mas nuevo (tienes ${process.versions.node}). Descargalo en https://nodejs.org`);
console.log(`Node ${process.versions.node}: ok`);

step(2, "Instalando dependencias");
if (existsSync(join(root, "node_modules", "typescript"))) console.log("Ya instaladas");
else if (!run("npm ci")) die("npm ci fallo. Revisa tu conexion o el mensaje de arriba.");

step(3, "Compilando");
if (!run("npm run build:local")) die("La compilacion fallo. Revisa el mensaje de arriba.");

step(4, "Preparando .env");
const env = join(root, ".env");
if (existsSync(env)) console.log(".env ya existe: no se toca");
else {
	copyFileSync(join(root, ".env.example"), env);
	if (process.platform !== "win32") chmodSync(env, 0o600);
	console.log(".env creado (el token lo pegas despues desde el plugin)");
}
if (existsSync(join(root, ".git"))) spawnSync("git config core.hooksPath .githooks", { shell: true, stdio: "ignore" }); // commit guard, optional

step(5, "Registrando Claude Desktop y Claude Code");
let r = { desktop: { configured: true }, code: { configured: true } };
if (process.argv.includes("--sin-clientes")) console.log("Omitido (--sin-clientes)");
else {
	const { configureClients } = await import(pathToFileURL(join(root, "dist", "core", "sonda-config.js")).href);
	r = await configureClients();
	console.log(`Claude Desktop: ${r.desktop.detail}`);
	console.log(`Claude Code:    ${r.code.detail}`);
}

const manifest = join(root, "figma-desktop-bridge", "manifest.json");
// Leaves the manifest path ready to paste into Figma.
const clip = { win32: "clip", darwin: "pbcopy" }[process.platform];
if (clip && spawnSync(clip, { input: manifest }).status === 0) console.log("\nRuta del manifest copiada al portapapeles.");
console.log(`
------------------------------------------------------------
LISTO. Falta lo que solo puedes hacer tu:
 1. Cierra Claude Desktop del todo (tambien en la bandeja) y abrelo de nuevo.
 2. En Claude Code escribe /mcp, elige sonda-mcp-connect
    (sale con un check si esta conectado, o con una X si no)
    y pulsa Reconnect, este conectado o no.
    Es obligatorio despues de instalar: el servidor lo arranca Claude, no este instalador.
    Si el plugin dice "Primera vez... ejecuta instalar" y ya lo ejecutaste, solo falta este paso.
 3. En Figma: clic derecho en el lienzo > Plugins > Desarrollo > Importar plugin desde el manifiesto:
    ${manifest}
 4. Genera tu token en Figma: casita (Home) > tu nombre > Configuracion > Seguridad > Generar un nuevo token.
    Elige el plazo (1, 7, 30 o 90 dias) y copialo: Figma lo muestra una sola vez.
    No lo pegues en ningun chat.
 5. Ejecuta el plugin, pulsa "+" y luego "Token y Claude". Pega el token, elige el mismo plazo
    que en Figma y pulsa "Guardar token".
 6. Pidele a Claude que lea los componentes.
    Sin token el plugin no funciona: dice "Plugin inactivo" hasta que lo guardes (o si vence).
------------------------------------------------------------`);
process.exit(r.desktop.configured && r.code.configured ? 0 : 2);
