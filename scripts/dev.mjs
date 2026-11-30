#!/usr/bin/env node
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const noDemo = args.includes('--no-demo');
const nextArgs = args.filter((arg) => arg !== '--no-demo');

const env = { ...process.env };
if (noDemo) {
  // El proceso gana sobre apps/web/.env.local: Next no pisa una variable ya definida.
  env.NEXT_PUBLIC_AKARI_DEMO_MODE = '0';
}

const child = spawn('npm', ['run', 'dev', '-w', '@akari/web', '--', ...nextArgs], {
  stdio: 'inherit',
  env,
});

child.on('error', (error) => {
  console.error(`No se pudo arrancar Next: ${error.message}`);
  process.exitCode = 1;
});

child.on('exit', (code) => {
  process.exitCode = code ?? 0;
});
