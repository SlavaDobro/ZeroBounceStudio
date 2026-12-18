/**
 * Screenshots of a work's first screen for its card: desktop 1440×900 and phone 390×844 (×2).
 * Real waiting (not virtual time), so load animations finish.
 *
 *   node art/shoot.mjs <slug> <url> [waitMs]
 *
 * Writes art/shots/<slug>-desktop.png and art/shots/<slug>-mobile.png.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [slug, url, waitArg] = process.argv.slice(2);
if (!slug || !url) throw new Error('usage: node art/shoot.mjs <slug> <url> [waitMs]');
const wait = Number(waitArg ?? 4000);
const out = join(dirname(fileURLToPath(import.meta.url)), 'shots');
mkdirSync(out, { recursive: true });

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, [
	'--headless=new',
	`--remote-debugging-port=${port}`,
	`--user-data-dir=${mkdtempSync(join(tmpdir(), 'zbs-shoot-'))}`,
	'--no-first-run',
	'--hide-scrollbars',
	'--lang=ru',
	'about:blank'
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
	for (let i = 0; i < 50; i++) {
		try {
			const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
			const page = list.find((t) => t.type === 'page');
			if (page) return page.webSocketDebuggerUrl;
		} catch {
			/* not up yet */
		}
		await sleep(200);
	}
	throw new Error('Chrome did not start');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
	const m = JSON.parse(e.data);
	if (m.id && pending.has(m.id)) {
		pending.get(m.id)(m);
		pending.delete(m.id);
	}
});
const send = (method, params = {}) =>
	new Promise((resolve, reject) => {
		const n = ++id;
		pending.set(n, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
		ws.send(JSON.stringify({ id: n, method, params }));
	});

const devices = [
	{ name: 'desktop', width: 1440, height: 900, scale: 1, mobile: false },
	{
		name: 'mobile',
		width: 390,
		height: 844,
		scale: 2,
		mobile: true,
		ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
	}
];

try {
	await send('Page.enable');
	for (const d of devices) {
		await send('Emulation.setDeviceMetricsOverride', {
			width: d.width,
			height: d.height,
			deviceScaleFactor: d.scale,
			mobile: d.mobile
		});
		await send('Emulation.setTouchEmulationEnabled', { enabled: d.mobile });
		await send('Network.setUserAgentOverride', {
			userAgent:
				d.ua ??
				'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
		});
		await send('Page.navigate', { url });
		await sleep(wait);
		const { data } = await send('Page.captureScreenshot', { format: 'png' });
		const file = join(out, `${slug}-${d.name}.png`);
		writeFileSync(file, Buffer.from(data, 'base64'));
		console.log(file);
	}
} finally {
	ws.close();
	proc.kill();
}
