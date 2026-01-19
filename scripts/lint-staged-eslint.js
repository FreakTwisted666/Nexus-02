#!/usr/bin/env node

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });

  return result.status ?? 1;
}

function resolveEslintJs(repoRoot) {
  return path.join(repoRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');
}

function assertBinExists(binPath, name) {
  if (fs.existsSync(binPath)) return;
  console.error(`[lint-staged] Missing ${name} binary at: ${binPath}`);
  console.error('[lint-staged] Install repo dev dependencies, then retry:');
  console.error('  npm install');
  process.exit(1);
}

function partitionFiles(files) {
  const groups = {
    root: [],
    manager: [],
    driver: [],
  };

  for (const file of files) {
    const normalized = file.replaceAll('\\', '/');

    if (normalized.startsWith('apps/manager/')) {
      groups.manager.push(normalized.slice('apps/manager/'.length));
      continue;
    }

    if (normalized.startsWith('apps/driver/')) {
      groups.driver.push(normalized.slice('apps/driver/'.length));
      continue;
    }

    groups.root.push(normalized);
  }

  return groups;
}

function main() {
  const files = process.argv.slice(2).filter(Boolean);
  if (files.length === 0) process.exit(0);

  const repoRoot = path.resolve(__dirname, '..');
  const eslintJs = resolveEslintJs(repoRoot);
  assertBinExists(eslintJs, 'eslint');
  const nodeBin = process.execPath;

  const { root, manager, driver } = partitionFiles(files);

  if (root.length > 0) {
    const status = run(nodeBin, [eslintJs, '--fix', ...root], repoRoot);
    if (status !== 0) process.exit(status);
  }

  if (manager.length > 0) {
    const status = run(nodeBin, [eslintJs, '--fix', ...manager], path.join(repoRoot, 'apps', 'manager'));
    if (status !== 0) process.exit(status);
  }

  if (driver.length > 0) {
    const status = run(nodeBin, [eslintJs, '--fix', ...driver], path.join(repoRoot, 'apps', 'driver'));
    if (status !== 0) process.exit(status);
  }
}

main();
