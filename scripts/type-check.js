const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

function findTscScript(preferredCwds) {
  for (const cwd of preferredCwds) {
    try {
      // eslint-disable-next-line import/no-dynamic-require, global-require
      const resolved = require.resolve('typescript/bin/tsc', { paths: [cwd] });
      if (resolved) return resolved;
    } catch {
      // continue
    }

    const candidate = path.join(cwd, 'node_modules', 'typescript', 'bin', 'tsc');
    if (fs.existsSync(candidate)) return candidate;
  }

  return null;
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });

  return result.status ?? 1;
}

function main() {
  if (process.env.SKIP_TYPECHECK === '1') {
    process.exit(0);
  }

  const repoRoot = path.resolve(__dirname, '..');

  const checks = [
    { label: 'root', cwd: repoRoot },
    { label: 'apps/manager', cwd: path.join(repoRoot, 'apps', 'manager') },
    { label: 'apps/driver', cwd: path.join(repoRoot, 'apps', 'driver') },
    { label: 'ai', cwd: path.join(repoRoot, 'ai') },
  ];

  const tscScript = findTscScript(checks.map((check) => check.cwd));
  if (!tscScript) {
    // eslint-disable-next-line no-console
    console.error(
      'TypeScript is not installed in any workspace. Run `npm install` in a workspace that depends on TypeScript.'
    );
    process.exit(1);
  }

  for (const check of checks) {
    const status = run(process.execPath, [tscScript, '--noEmit'], check.cwd);
    if (status !== 0) {
      process.exit(status);
    }
  }
}

main();
