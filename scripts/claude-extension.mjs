// Starts a Claude Desktop extension's local MCP server the way Claude Desktop does, so the desk can read
// through it (README, "Connecting real accounts").
//
//   node scripts/claude-extension.mjs <extension id> [--base <Claude application-support folder>]
//
// It reads the extension's manifest (command, arguments, environment) and the extension's own settings
// as Claude Desktop stored them, fills in ${__dirname}, ${HOME} and ${user_config.*}, and starts the server
// with its standard input and output passed through unchanged. It writes nothing of its own to either:
// the values (account numbers, file paths) go only to the server's environment, never to the screen or a file.
//
// Read-only hardening, whatever the settings say: Tag Manager editing is switched off (no editable
// containers) and a forced new sign-in is never asked for. Variables of the same names in the caller's own
// environment are not passed on, as under Claude Desktop.
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const FORCED = { GTM_EDITABLE_CONTAINERS: '', GOOGLE_MARKETING_FORCE_SIGN_IN: 'false' };
const argv = process.argv.slice(2), at = argv.indexOf('--base');
const base = at >= 0 ? argv[at + 1] : join(homedir(), 'Library/Application Support/Claude');
const id = argv.find((x, i) => at < 0 || (i !== at && i !== at + 1));
const fail = (why) => { process.stderr.write(`claude-extension: ${why}\n`); process.exit(2); };
if (!id || !/^[A-Za-z0-9_.-]{1,120}$/.test(id) || !base) fail('usage: node scripts/claude-extension.mjs <extension id> [--base <folder>]');

const dir = join(base, 'Claude Extensions', id);
let manifest, settings;
try { manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')); } catch { fail('the extension\'s manifest could not be read'); }
try { settings = JSON.parse(readFileSync(join(base, 'Claude Extensions Settings', id + '.json'), 'utf8')); } catch { fail('the extension\'s settings could not be read'); }
const cfg = manifest?.server?.mcp_config, user = settings?.userConfig ?? {};
if (!cfg || typeof cfg.command !== 'string') fail('the manifest names no server command');
const fill = (v) => String(v).replace(/\$\{([A-Za-z_.]+)\}/g, (_, k) => k === '__dirname' ? dir : k === 'HOME' ? homedir()
  : k.startsWith('user_config.') ? (user[k.slice(12)] === undefined || user[k.slice(12)] === null ? '' : String(user[k.slice(12)])) : '');
const own = Object.keys(cfg.env ?? {});
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !own.includes(k) && !(k in FORCED)));
for (const [k, v] of Object.entries(cfg.env ?? {})) env[k] = fill(v);
Object.assign(env, FORCED);

const child = spawn(fill(cfg.command), (cfg.args ?? []).map(fill), { stdio: 'inherit', env, shell: false });
child.on('error', () => fail('the extension\'s server could not be started'));
child.on('exit', (code) => process.exit(code ?? 1));
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => child.kill(s));
