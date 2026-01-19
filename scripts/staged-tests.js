#!/usr/bin/env node

/**
 * Staged test runner (lint-staged)
 *
 * Runs Manager + Driver tests with the same CLI args.
 * lint-staged may append staged filenames; those are ignored.
 */

const { spawnSync } = require('child_process');
const path = require('path');

const repoRoot = path.join(__dirname, '..');
const isWindows = process.platform === 'win32';

function quoteCmdArg(arg) {
  if (/^[a-zA-Z0-9_./:-]+$/.test(arg)) return arg;
  return `"${String(arg).replaceAll('"', '\\"')}"`;
}

function spawnNpm(args) {
  if (!isWindows) {
    return spawnSync('npm', args, { cwd: repoRoot, stdio: 'inherit' });
  }

  const cmdExe = process.env.ComSpec || 'cmd.exe';
  const commandLine = ['npm', ...args].map(quoteCmdArg).join(' ');
  return spawnSync(cmdExe, ['/d', '/s', '/c', commandLine], { cwd: repoRoot, stdio: 'inherit' });
}

const rawArgs = process.argv.slice(2);
const vitestArgs = rawArgs.filter((arg) => arg !== '--' && arg.startsWith('-'));

if (process.env.SKIP_STAGED_TESTS === '1') {
  process.exit(0);
}

function runWorkspaceTests(workspacePath) {
  const result = spawnNpm(['--workspace', workspacePath, 'run', 'test', '--', ...vitestArgs]);

  if (result.error) throw result.error;
  if (typeof result.status === 'number' && result.status !== 0) process.exit(result.status);
  if (result.status == null) process.exit(1);
}

runWorkspaceTests('apps/manager');
runWorkspaceTests('apps/driver');
