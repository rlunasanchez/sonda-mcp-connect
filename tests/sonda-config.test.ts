import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import {
	checkToken,
	codeStatusFast,
	revokedGateMessage,
	verifyTokenStatus,
	configureDesktop,
	desktopStatus,
	getTokenStatus,
	handleSondaRequest,
	setToken,
	tokenGateMessage,
	upsertEnvVar,
} from "../src/core/sonda-config";

const tmp = () => mkdtempSync(join(tmpdir(), "sonda-"));
const TOKEN = "figd_abcdefghijklmnop";
const okUser = async () => ({ id: "1", handle: "x", email: "" });

describe("upsertEnvVar", () => {
	it("replaces an existing key and keeps the rest", () => {
		const f = join(tmp(), ".env");
		writeFileSync(f, "# c\nFIGMA_ACCESS_TOKEN=old\nSONDA_TOOLS=esencial\n");
		upsertEnvVar(f, "FIGMA_ACCESS_TOKEN", "new");
		expect(readFileSync(f, "utf8")).toBe("# c\nFIGMA_ACCESS_TOKEN=new\nSONDA_TOOLS=esencial\n");
	});
	it("appends a missing key and creates the file", () => {
		const f = join(tmp(), ".env");
		upsertEnvVar(f, "A", "1");
		upsertEnvVar(f, "B", "2");
		expect(readFileSync(f, "utf8")).toBe("A=1\nB=2\n");
	});
	it("refuses values with newlines", () => {
		expect(() => upsertEnvVar(join(tmp(), ".env"), "A", "x\nB=1")).toThrow();
	});
});

describe("getTokenStatus", () => {
	const now = Date.parse("2026-12-09T12:00:00");
	it("counts days left", () => {
		const s = getTokenStatus({ FIGMA_ACCESS_TOKEN: "t", SONDA_TOKEN_EXPIRES: "2026-12-19" }, now);
		expect(s).toEqual({ hasToken: true, expiresAt: "2026-12-19", daysLeft: 10 });
	});
	it("reports expired tokens as negative", () => {
		expect(getTokenStatus({ FIGMA_ACCESS_TOKEN: "t", SONDA_TOKEN_EXPIRES: "2026-12-05" }, now).daysLeft).toBe(-4);
	});
	it("is unknown without an expiry", () => {
		expect(getTokenStatus({ FIGMA_ACCESS_TOKEN: "t" }, now)).toEqual({ hasToken: true, expiresAt: null, daysLeft: null });
	});
});

describe("tokenGateMessage", () => {
	const now = Date.parse("2026-12-11T12:00:00");
	it("blocks the plugin when there is no token", () => {
		expect(tokenGateMessage({}, now)).toMatch(/Sin token/);
		expect(tokenGateMessage({ FIGMA_ACCESS_TOKEN: "  " }, now)).toMatch(/Sin token/);
	});
	it("blocks an expired token", () => {
		const env = { FIGMA_ACCESS_TOKEN: TOKEN, SONDA_TOKEN_EXPIRES: "2026-12-01" };
		expect(tokenGateMessage(env, now)).toMatch(/vencido/);
	});
	it("allows a valid token, with or without expiry", () => {
		expect(tokenGateMessage({ FIGMA_ACCESS_TOKEN: TOKEN }, now)).toBeNull();
		expect(tokenGateMessage({ FIGMA_ACCESS_TOKEN: TOKEN, SONDA_TOKEN_EXPIRES: "2027-01-10" }, now)).toBeNull();
	});
	it("can be turned off with SONDA_REQUIRE_TOKEN=0", () => {
		expect(tokenGateMessage({ SONDA_REQUIRE_TOKEN: "0" }, now)).toBeNull();
	});
});

describe("setToken", () => {
	const now = Date.parse("2026-12-09T12:00:00");
	it("validates, writes .env and updates env", async () => {
		const envFile = join(tmp(), ".env");
		const env: NodeJS.ProcessEnv = {};
		const r = await setToken({ token: TOKEN, days: 30 }, { envFile, env, now, validate: okUser });
		expect(r.ok).toBe(true);
		expect(r.token.daysLeft).toBe(30);
		expect(readFileSync(envFile, "utf8")).toContain(`FIGMA_ACCESS_TOKEN=${TOKEN}`);
		expect(readFileSync(envFile, "utf8")).toContain("SONDA_TOKEN_EXPIRES=2027-01-08");
		expect(env.FIGMA_ACCESS_TOKEN).toBe(TOKEN);
	});
	it("counts calendar days on the local clock, even late at night", async () => {
		for (const time of ["00:00:00", "23:30:00"]) {
			const at = Date.parse(`2026-12-09T${time}`);
			const r = await setToken({ token: TOKEN, days: 1 }, { envFile: join(tmp(), ".env"), env: {}, now: at, validate: okUser });
			expect(r.token).toEqual({ hasToken: true, expiresAt: "2026-12-10", daysLeft: 1 });
		}
	});
	it("saves nothing when Figma rejects the token", async () => {
		const envFile = join(tmp(), ".env");
		const r = await setToken({ token: TOKEN, days: 30 }, { envFile, env: {}, now, validate: async () => null });
		expect(r.ok).toBe(false);
		expect(existsSync(envFile)).toBe(false);
	});
	it("rejects text that is not a token", async () => {
		const r = await setToken({ token: "hola", days: 30 }, { envFile: join(tmp(), ".env"), env: {}, validate: okUser });
		expect(r.ok).toBe(false);
	});
	it("updates only the expiry of the existing token", async () => {
		const envFile = join(tmp(), ".env");
		const env: NodeJS.ProcessEnv = { FIGMA_ACCESS_TOKEN: TOKEN };
		const r = await setToken({ days: 60 }, { envFile, env, now });
		expect(r.ok).toBe(true);
		expect(readFileSync(envFile, "utf8")).not.toContain("FIGMA_ACCESS_TOKEN");
	});
	it("needs a token when none is stored", async () => {
		expect((await setToken({ days: 60 }, { envFile: join(tmp(), ".env"), env: {} })).ok).toBe(false);
	});
});

describe("verifyTokenStatus", () => {
	const reply = (status: number, err = "") =>
		(async () => ({ ok: status === 200, status, text: async () => err })) as unknown as typeof fetch;

	it("tells a revoked token apart from a working one", async () => {
		expect(await checkToken(TOKEN, reply(200))).toBe("valid");
		expect(await checkToken(TOKEN, reply(401, "Invalid token"))).toBe("rejected");
		expect(await checkToken(TOKEN, reply(403, "Token expired"))).toBe("rejected");
		expect(await checkToken(TOKEN, reply(403, "Invalid scope(s)"))).toBe("valid");
	});
	it("does not call a token revoked when Figma cannot answer", async () => {
		const offline = (async () => {
			throw new Error("offline");
		}) as unknown as typeof fetch;
		expect(await checkToken(TOKEN, offline)).toBe("unknown");
		expect(await checkToken(TOKEN, reply(500))).toBe("unknown");
	});
	it("adds the check to the stored status", async () => {
		const env = { FIGMA_ACCESS_TOKEN: TOKEN, SONDA_TOKEN_EXPIRES: "2099-01-01" };
		expect((await verifyTokenStatus(env, reply(401))).check).toBe("rejected");
		expect((await verifyTokenStatus({}, reply(401))).check).toBeUndefined();
	});
});

describe("Claude Desktop config", () => {
	it("adds the server, keeps other servers, backs up, and reports configured", () => {
		const root = tmp();
		const dir = tmp();
		const file = join(dir, "claude_desktop_config.json");
		writeFileSync(file, JSON.stringify({ theme: "x", mcpServers: { other: { command: "a" } } }));
		expect(desktopStatus(root, [dir]).configured).toBe(false);
		configureDesktop(root, [dir]);
		const cfg = JSON.parse(readFileSync(file, "utf8"));
		expect(cfg.theme).toBe("x");
		expect(cfg.mcpServers.other).toEqual({ command: "a" });
		expect(cfg.mcpServers["sonda-mcp-connect"].args[1]).toBe(join(root, "dist", "local.js"));
		expect(existsSync(`${file}.sonda.bak`)).toBe(true);
		expect(desktopStatus(root, [dir]).configured).toBe(true);
	});
	it("never overwrites a config it cannot parse", () => {
		const dir = tmp();
		const file = join(dir, "claude_desktop_config.json");
		writeFileSync(file, "{ broken");
		expect(() => configureDesktop(tmp(), [dir])).toThrow();
		expect(readFileSync(file, "utf8")).toBe("{ broken");
	});
});

describe("handleSondaRequest", () => {
	it("refuses writes from a socket that never identified itself", async () => {
		const set = (await handleSondaRequest({ type: "SONDA_SET_TOKEN", data: { token: TOKEN, days: 30 }, identified: false })) as any;
		const cfg = (await handleSondaRequest({ type: "SONDA_CONFIGURE_CLIENTS", identified: false })) as any;
		expect(set.ok).toBe(false);
		expect(cfg.ok).toBe(false);
	});
});

describe("codeStatusFast", () => {
	const root = "C:/x/sonda";
	const entry = (args: string[]) => JSON.stringify({ mcpServers: { "sonda-mcp-connect": { command: "node", args } } });
	it("returns null when ~/.claude.json does not exist or is not JSON", () => {
		expect(codeStatusFast(root, join(tmp(), "nope.json"))).toBeNull();
		const f = join(tmp(), ".claude.json");
		writeFileSync(f, "{ broken");
		expect(codeStatusFast(root, f)).toBeNull();
	});
	it("reports missing, other path, and configured", () => {
		const f = join(tmp(), ".claude.json");
		writeFileSync(f, "{}");
		expect(codeStatusFast(root, f)?.configured).toBe(false);
		writeFileSync(f, entry(["C:/other/dist/local.js"]));
		expect(codeStatusFast(root, f)?.detail).toMatch(/otra ruta/);
		writeFileSync(f, entry([`--env-file=${root}/.env`, require("path").join(root, "dist", "local.js")]));
		expect(codeStatusFast(root, f)?.configured).toBe(true);
	});
});

describe("revokedGateMessage", () => {
	it("lets commands through until Figma has said the token is rejected", () => {
		expect(revokedGateMessage()).toBeNull();
	});
});
