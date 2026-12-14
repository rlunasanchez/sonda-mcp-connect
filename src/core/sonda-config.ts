/**
 * SONDA: token and client configuration, driven from the Desktop Bridge plugin UI.
 *
 *  - Saves the Figma token into the local .env (never anywhere else) and tracks its expiry.
 *  - Registers this server in Claude Desktop and Claude Code.
 *
 * Figma's REST API does not report when a personal access token expires, so the expiry is
 * entered by the user when pasting the token (Figma offers 30/60/90 days or no expiration)
 * and stored as SONDA_TOKEN_EXPIRES=YYYY-MM-DD.
 *
 * Isolated patch: reached through the `sondaRequest` event of FigmaWebSocketServer (SONDA_* messages).
 */
import { exec } from "child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, copyFileSync } from "fs";
import { homedir } from "os";
import { dirname, join } from "path";
import { validateFigmaPAT } from "./figma-pat.js";
import { PACKAGE_ROOT } from "./resolve-package-root.js";

export const SERVER_NAME = "sonda-mcp-connect";
const TOKEN_KEY = "FIGMA_ACCESS_TOKEN";
const EXPIRES_KEY = "SONDA_TOKEN_EXPIRES";
const DAY_MS = 86_400_000;

export const envFilePath = (root = PACKAGE_ROOT) => join(root, ".env");
export const serverEntryPath = (root = PACKAGE_ROOT) => join(root, "dist", "local.js");

// ---------------------------------------------------------------- .env

/** Set KEY=value in an .env file, keeping every other line. Written atomically, owner-only. */
export function upsertEnvVar(file: string, key: string, value: string): void {
	if (/[\r\n]/.test(value)) throw new Error("Valor invalido para .env");
	const lines = existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/) : [];
	const re = new RegExp(`^\\s*${key}\\s*=`);
	const idx = lines.findIndex((l) => re.test(l));
	const line = `${key}=${value}`;
	if (idx >= 0) lines[idx] = line;
	else {
		if (lines.length && lines[lines.length - 1] === "") lines.pop();
		lines.push(line);
	}
	const tmp = `${file}.tmp`;
	writeFileSync(tmp, `${lines.join("\n").replace(/\n*$/, "")}\n`, { mode: 0o600 });
	renameSync(tmp, file);
}

/** Node's --env-file fails when the file is missing, so make sure it exists before registering clients. */
export function ensureEnvFile(file: string): void {
	if (!existsSync(file)) writeFileSync(file, `${TOKEN_KEY}=\n`, { mode: 0o600 });
}

// ---------------------------------------------------------------- token

export interface TokenStatus {
	hasToken: boolean;
	/** YYYY-MM-DD, or null when no expiry was recorded (or the token never expires). */
	expiresAt: string | null;
	/** Whole days left (0 = expires today, negative = already expired); null when unknown. */
	daysLeft: number | null;
}

/** The calendar date on the user's clock (not UTC), as YYYY-MM-DD. */
function localDate(d: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getTokenStatus(env: NodeJS.ProcessEnv = process.env, now = Date.now()): TokenStatus {
	const hasToken = !!env[TOKEN_KEY]?.trim();
	const raw = env[EXPIRES_KEY]?.trim();
	const end = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? Date.parse(raw) : Number.NaN;
	if (!Number.isFinite(end)) return { hasToken, expiresAt: null, daysLeft: null };
	// Date-only strings parse as UTC midnight, so both sides are whole calendar days (DST-safe).
	const today = Date.parse(localDate(new Date(now)));
	return { hasToken, expiresAt: raw as string, daysLeft: Math.round((end - today) / DAY_MS) };
}

/**
 * SONDA: reason to refuse plugin commands, or null when they may run. The plugin only works with a
 * Figma token in .env that has not expired. SONDA_REQUIRE_TOKEN=0 disables the check.
 */
export function tokenGateMessage(env: NodeJS.ProcessEnv = process.env, now = Date.now()): string | null {
	if (env.SONDA_REQUIRE_TOKEN?.trim() === "0") return null;
	const status = getTokenStatus(env, now);
	if (!status.hasToken) {
		return "Sin token de Figma: el plugin no esta activo. Abre el plugin, pulsa “+” → Token y Claude, y guarda tu token.";
	}
	if (status.daysLeft !== null && status.daysLeft < 0) {
		return "El token de Figma esta vencido: el plugin no esta activo. Genera uno nuevo y pegalo en el plugin.";
	}
	return null;
}

/**
 * The stored date cannot tell whether the token was revoked, so ask Figma.
 * "unknown" (offline, rate limit, server error) must not be reported as revoked.
 */
export async function checkToken(token: string, fetchImpl: typeof fetch = fetch): Promise<"valid" | "rejected" | "unknown"> {
	try {
		const res = await fetchImpl("https://api.figma.com/v1/me", {
			headers: { "X-Figma-Token": token },
			signal: AbortSignal.timeout(5000),
		});
		if (res.ok) return "valid";
		if (res.status === 401) return "rejected";
		if (res.status !== 403) return "unknown";
		// 403 also means "valid token without the current_user:read scope".
		return /invalid token|token expired/i.test(await res.text()) ? "rejected" : "valid";
	} catch {
		return "unknown";
	}
}

/** getTokenStatus plus what Figma says about the token right now. */
export async function verifyTokenStatus(
	env: NodeJS.ProcessEnv = process.env,
	fetchImpl: typeof fetch = fetch,
): Promise<TokenStatus & { check?: "valid" | "rejected" | "unknown" }> {
	const status = getTokenStatus(env);
	const token = env[TOKEN_KEY]?.trim();
	// Only personal access tokens (figd_) are checked, same as when saving.
	if (!token?.startsWith("figd_")) return status;
	return { ...status, check: await checkToken(token, fetchImpl) };
}

/** Last answer from Figma about the saved token, refreshed in the background so the gate can stay synchronous. */
let lastTokenCheck: "valid" | "rejected" | "unknown" = "unknown";

export async function refreshTokenWatch(): Promise<void> {
	try {
		lastTokenCheck = (await verifyTokenStatus()).check ?? "unknown";
	} catch {
		lastTokenCheck = "unknown";
	}
}

/** Re-check the token with Figma every 15 s, so a revoked token stops working without restarting anything. */
export function startTokenWatch(intervalMs = 15000): void {
	void refreshTokenWatch();
	setInterval(() => void refreshTokenWatch(), intervalMs).unref();
}

/** Refuses commands when Figma said the saved token is revoked or expired. */
export function revokedGateMessage(): string | null {
	if (process.env.SONDA_REQUIRE_TOKEN?.trim() === "0" || lastTokenCheck !== "rejected") return null;
	return "Figma rechazo el token (revocado o vencido): el plugin no esta activo. Abre el plugin, pulsa “+” → Token y Claude, y pega un token nuevo.";
}

export interface SetTokenInput {
	/** New token; omit to only change the expiry of the token already in .env. */
	token?: string;
	/** Days until it expires (1-365); null for a token created with no expiration. */
	days: number | null;
}

export interface SetTokenDeps {
	envFile?: string;
	env?: NodeJS.ProcessEnv;
	now?: number;
	validate?: typeof validateFigmaPAT;
}

export async function setToken(
	input: SetTokenInput,
	deps: SetTokenDeps = {},
): Promise<{ ok: boolean; error?: string; token: TokenStatus }> {
	const env = deps.env ?? process.env;
	const file = deps.envFile ?? envFilePath();
	const now = deps.now ?? Date.now();
	const fail = (error: string) => ({ ok: false, error, token: getTokenStatus(env, now) });

	const token = input.token?.trim();
	const { days } = input;
	if (days !== null && !(Number.isInteger(days) && days >= 1 && days <= 365)) return fail("Dias de vencimiento invalidos");

	if (token) {
		if (!/^fig[du]_[A-Za-z0-9_-]{10,}$/.test(token)) return fail("Eso no parece un token de Figma (empieza con figd_)");
		if (token.startsWith("figd_") && !(await (deps.validate ?? validateFigmaPAT)(token))) {
			return fail("Figma rechazo el token (invalido o vencido). No se guardo nada.");
		}
	} else if (!env[TOKEN_KEY]?.trim()) {
		return fail("Aun no hay token guardado: pega uno.");
	}

	if (token) upsertEnvVar(file, TOKEN_KEY, token);
	let expires = "";
	if (days !== null) {
		const end = new Date(now);
		end.setDate(end.getDate() + days);
		expires = localDate(end);
	}
	upsertEnvVar(file, EXPIRES_KEY, expires);
	if (token) env[TOKEN_KEY] = token;
	env[EXPIRES_KEY] = expires;
	return { ok: true, token: getTokenStatus(env, now) };
}

// ---------------------------------------------------------------- Claude Desktop / Claude Code

export interface ClientStatus {
	configured: boolean;
	detail: string;
}

/** Folders where Claude Desktop keeps claude_desktop_config.json (classic and Microsoft Store installs). */
export function desktopConfigDirs(platform = process.platform, env = process.env, home = homedir()): string[] {
	if (platform === "darwin") return [join(home, "Library", "Application Support", "Claude")];
	if (platform === "win32") {
		const dirs = [join(env.APPDATA ?? join(home, "AppData", "Roaming"), "Claude")];
		const pkgs = join(env.LOCALAPPDATA ?? join(home, "AppData", "Local"), "Packages");
		try {
			for (const p of readdirSync(pkgs)) {
				if (p.startsWith("Claude_")) dirs.push(join(pkgs, p, "LocalCache", "Roaming", "Claude"));
			}
		} catch {
			/* no Store install */
		}
		return dirs;
	}
	return [join(env.XDG_CONFIG_HOME ?? join(home, ".config"), "Claude")];
}

const desktopFiles = (dirs: string[]) => {
	const existing = dirs.filter((d) => existsSync(d));
	return (existing.length ? existing : dirs.slice(0, 1)).map((d) => join(d, "claude_desktop_config.json"));
};

function readJson(file: string): Record<string, any> {
	if (!existsSync(file)) return {};
	const text = readFileSync(file, "utf8").trim();
	return text ? JSON.parse(text) : {};
}

const desiredEntry = (root: string) => ({
	command: process.execPath,
	args: [`--env-file=${envFilePath(root)}`, serverEntryPath(root)],
});

export function desktopStatus(root = PACKAGE_ROOT, dirs = desktopConfigDirs()): ClientStatus {
	const want = serverEntryPath(root);
	for (const file of desktopFiles(dirs)) {
		try {
			const entry = readJson(file).mcpServers?.[SERVER_NAME];
			if (Array.isArray(entry?.args) && entry.args.includes(want)) return { configured: true, detail: "Configurado" };
		} catch {
			return { configured: false, detail: "El archivo de configuracion no es JSON valido" };
		}
	}
	return { configured: false, detail: "Falta configurar" };
}

export function configureDesktop(root = PACKAGE_ROOT, dirs = desktopConfigDirs()): ClientStatus {
	for (const file of desktopFiles(dirs)) {
		const config = readJson(file); // throws on invalid JSON: never overwrite a file we cannot read
		mkdirSync(dirname(file), { recursive: true });
		if (existsSync(file)) copyFileSync(file, `${file}.sonda.bak`);
		config.mcpServers = { ...(config.mcpServers ?? {}), [SERVER_NAME]: desiredEntry(root) };
		writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
	}
	return { configured: true, detail: "Configurado. Reinicia Claude Desktop (cerrarlo del todo)." };
}

const quote = (s: string) => (process.platform === "win32" ? `"${s.replace(/"/g, '\\"')}"` : `'${s.replace(/'/g, "'\\''")}'`);

function runClaude(args: string[]): Promise<{ code: number; out: string }> {
	return new Promise((resolve) => {
		exec(`claude ${args.map(quote).join(" ")}`, { timeout: 20_000, windowsHide: true }, (err, stdout, stderr) => {
			const code = err ? (typeof (err as any).code === "number" ? (err as any).code : 1) : 0;
			resolve({ code, out: `${stdout}${stderr}` });
		});
	});
}

const NO_CLAUDE = "No encuentro el comando `claude` en el PATH";

export async function codeStatus(root = PACKAGE_ROOT): Promise<ClientStatus> {
	const r = await runClaude(["mcp", "get", SERVER_NAME]);
	if (r.code === 0 && r.out.includes(serverEntryPath(root))) return { configured: true, detail: "Configurado" };
	if (r.code === 0) return { configured: false, detail: "Registrado con otra ruta" };
	return { configured: false, detail: /not found|no mcp server/i.test(r.out) ? "Falta configurar" : NO_CLAUDE };
}

/** Cheap check for polling: reads the user-scope entry in ~/.claude.json instead of spawning the CLI. null = cannot tell. */
export function codeStatusFast(root = PACKAGE_ROOT, file = join(homedir(), ".claude.json")): ClientStatus | null {
	if (!existsSync(file)) return null;
	try {
		const entry = readJson(file).mcpServers?.[SERVER_NAME];
		if (!entry) return { configured: false, detail: "Falta configurar" };
		return Array.isArray(entry.args) && entry.args.includes(serverEntryPath(root))
			? { configured: true, detail: "Configurado" }
			: { configured: false, detail: "Registrado con otra ruta" };
	} catch {
		return null;
	}
}

export async function configureCode(root = PACKAGE_ROOT): Promise<ClientStatus> {
	const e = desiredEntry(root);
	await runClaude(["mcp", "remove", "--scope", "user", SERVER_NAME]); // fails harmlessly when absent
	const r = await runClaude(["mcp", "add", "--scope", "user", SERVER_NAME, "--", e.command, ...e.args]);
	if (r.code !== 0) return { configured: false, detail: /not found|no se reconoce|not recognized/i.test(r.out) ? NO_CLAUDE : r.out.trim().slice(0, 200) };
	return { configured: true, detail: "Configurado. Abre una sesion nueva de Claude Code." };
}

export async function configureClients(root = PACKAGE_ROOT): Promise<{ desktop: ClientStatus; code: ClientStatus }> {
	ensureEnvFile(envFilePath(root));
	let desktop: ClientStatus;
	try {
		desktop = configureDesktop(root);
	} catch (e) {
		desktop = { configured: false, detail: e instanceof Error ? e.message : String(e) };
	}
	return { desktop, code: await configureCode(root) };
}

// ---------------------------------------------------------------- plugin messages

export interface SondaRequest {
	type: string;
	data?: any;
	/** True once the socket has sent FILE_INFO (i.e. behaves like the real plugin). */
	identified: boolean;
}

/** Answer a SONDA_* message from the plugin UI. The token is never included in any reply. */
export async function handleSondaRequest(req: SondaRequest, onTokenChanged: () => void = () => {}): Promise<unknown> {
	switch (req.type) {
		case "SONDA_GET_STATUS": {
			let desktop: ClientStatus;
			try {
				desktop = desktopStatus();
			} catch (e) {
				desktop = { configured: false, detail: String(e) };
			}
			const [token, code] = await Promise.all([verifyTokenStatus(), codeStatus()]);
			return { token, desktop, code };
		}
		// Polled by the plugin: Claude Desktop / Claude Code setup without spawning the Claude CLI when possible.
		case "SONDA_GET_CLIENTS": {
			let desktop: ClientStatus;
			try {
				desktop = desktopStatus();
			} catch (e) {
				desktop = { configured: false, detail: String(e) };
			}
			return { desktop, code: codeStatusFast() ?? (await codeStatus()) };
		}
		// Polled by the plugin; unlike GET_STATUS it does not spawn the Claude CLI.
		case "SONDA_GET_TOKEN":
			return { token: await verifyTokenStatus() };
		case "SONDA_SET_TOKEN": {
			if (!req.identified) return { ok: false, error: "Conexion no identificada" };
			const days = req.data?.days === null ? null : Number(req.data?.days);
			const newToken = typeof req.data?.token === "string" ? req.data.token.trim() : "";
			if (!newToken) {
				// Changing only the term must not make a revoked token look valid again.
				const current = await verifyTokenStatus();
				if (current.check === "rejected") {
					return { ok: false, error: "El token guardado ya no sirve: pega uno nuevo.", token: current };
				}
			}
			const result = await setToken({ token: newToken || undefined, days });
			if (result.ok) onTokenChanged();
			return result;
		}
		case "SONDA_CONFIGURE_CLIENTS": {
			if (!req.identified) return { ok: false, error: "Conexion no identificada" };
			return { ok: true, ...(await configureClients()) };
		}
		default:
			return { ok: false, error: `Mensaje desconocido: ${req.type}` };
	}
}
