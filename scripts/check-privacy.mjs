// Privacy gate: apps may not phone home, load remote code, or use eval.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { listApps, APPS_DIR } from './lib.mjs';

export const RULES = [
  [/\beval\s*\(/, 'eval() is not allowed'],
  [/new\s+Function\s*\(/, 'new Function() is not allowed'],
  [/<script[^>]+src\s*=\s*["']https?:/i, 'remote <script src> is not allowed'],
  [/<link[^>]+href\s*=\s*["']https?:/i, 'remote <link href> is not allowed'],
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b[^;\n]*https?:\/\//, 'network call to a remote URL'],
  [/googletagmanager|google-analytics|gtag\(|plausible\.io|segment\.com|mixpanel|sentry\.io|hotjar|doubleclick/i, 'analytics/tracker reference'],
];

export function scanText(text, file = '') {
  const out = [];
  text.split('\n').forEach((line, i) => {
    for (const [re, msg] of RULES) if (re.test(line)) out.push(`${file}:${i + 1}: ${msg}`);
  });
  return out;
}

function walk(dir, acc = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (n !== 'vendor') walk(p, acc); } // vendored libraries are covered by checksum (see validate-apps)
    else if (/\.(html|js|mjs|css|webmanifest)$/.test(n) && !n.endsWith('.test.mjs')) acc.push(p);
  }
  return acc;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = [];
  for (const slug of listApps()) for (const f of walk(join(APPS_DIR, slug))) problems.push(...scanText(readFileSync(f, 'utf8'), f.replace(APPS_DIR + '/', '')));
  problems.forEach(p => console.error('✗ ' + p));
  console.log(problems.length ? `${problems.length} privacy problem(s)` : 'privacy check passed');
  process.exit(problems.length ? 1 : 0);
}
