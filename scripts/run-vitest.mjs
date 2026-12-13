// Starts Vitest from a working directory with canonical casing.
//
// On Windows, a shell can start in `c:\...` instead of `C:\...`. Vitest 5.1.x
// then loads two copies of its own runtime and every test file fails with
// "Vitest failed to find the runner" (vitest-dev/vitest#11872, #10812).
// Resolving the real path first gives `C:\...`, which avoids the bug.
// On other platforms the working directory is used unchanged.
//
// Usage: node scripts/run-vitest.mjs [vitest arguments...]
import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const cwd =
  process.platform === 'win32'
    ? realpathSync.native(process.cwd())
    : process.cwd();

// Find Vitest's CLI file through its package.json "bin" field, resolved from
// the canonical directory so the CLI path gets the same drive-letter casing.
const require = createRequire(join(cwd, 'package.json'));
const vitestPackageJson = require.resolve('vitest/package.json');
const { bin } = JSON.parse(readFileSync(vitestPackageJson, 'utf8'));
const vitestCli = join(
  dirname(vitestPackageJson),
  typeof bin === 'string' ? bin : bin.vitest
);

const result = spawnSync(
  process.execPath,
  [vitestCli, ...process.argv.slice(2)],
  { cwd, stdio: 'inherit' }
);

if (result.error) {
  console.error(`Could not start Vitest: ${result.error.message}`);
  process.exitCode = 1;
} else {
  // `status` is null when Vitest was stopped by a signal; treat that as failure.
  process.exitCode = result.status ?? 1;
}
