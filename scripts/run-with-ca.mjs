import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [, , cmd, ...args] = process.argv;
if (!cmd) {
  console.error('Uso: node scripts/run-with-ca.mjs <comando> [args...]');
  process.exit(1);
}

const env = { ...process.env };
const localCaPath = path.resolve(process.cwd(), 'certs', 'avast-root.pem');
if (!env.NODE_EXTRA_CA_CERTS && fs.existsSync(localCaPath)) {
  env.NODE_EXTRA_CA_CERTS = localCaPath;
}

const isWin = process.platform === 'win32';
const resolvedCmd = isWin && cmd === 'npx' ? 'npx.cmd' : cmd;

const child = spawn(resolvedCmd, args, {
  stdio: 'inherit',
  env,
  shell: isWin,
});

child.on('exit', (code) => process.exit(code ?? 0));
