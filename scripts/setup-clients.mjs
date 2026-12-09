// SONDA: registers this server in Claude Desktop and Claude Code (run once after `npm run build:local`).
// The plugin UI has the same button ("Token y Claude"), but it needs a running server to talk to,
// so the first registration is done here.
import { configureClients } from "../dist/core/sonda-config.js";

const r = await configureClients();
console.log(`Claude Desktop: ${r.desktop.detail}`);
console.log(`Claude Code:    ${r.code.detail}`);
process.exit(r.desktop.configured && r.code.configured ? 0 : 1);
