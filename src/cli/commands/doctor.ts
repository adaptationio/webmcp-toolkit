// src/cli/commands/doctor.ts
import { execFileSync } from 'node:child_process';
import chalk from 'chalk';

function checkNodeVersion(): { ok: boolean; detail: string } {
  const version = process.versions.node;
  const major = parseInt(version.split('.')[0], 10);
  return {
    ok: major >= 22,
    detail: `Node.js ${version}${major >= 22 ? '' : ' (need >= 22)'}`,
  };
}

function checkPlaywright(): { ok: boolean; detail: string } {
  try {
    const output = execFileSync('npx', ['playwright', '--version'], {
      encoding: 'utf-8',
      timeout: 15000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    return { ok: true, detail: `Playwright ${output}` };
  } catch {
    return { ok: false, detail: 'Playwright not found — run: npm i playwright' };
  }
}

function checkChromeCanary(): { ok: boolean; detail: string; optional: true } {
  const candidates = [
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    'google-chrome-canary',
    'chrome-canary',
  ];

  for (const bin of candidates) {
    try {
      const output = execFileSync(bin, ['--version'], {
        encoding: 'utf-8',
        timeout: 5000,
        stdio: ['pipe', 'pipe', 'pipe'],
      }).trim();
      return { ok: true, detail: output, optional: true };
    } catch {
      // try next candidate
    }
  }

  return { ok: false, detail: 'Chrome Canary not found (optional)', optional: true };
}

export function registerDoctor(program: import('commander').Command): void {
  program
    .command('doctor')
    .description('Check system prerequisites (Node.js, Playwright, Chrome Canary)')
    .action(() => {
      console.log(chalk.bold('\nwebmcp doctor\n'));

      const checks = [
        checkNodeVersion(),
        checkPlaywright(),
        checkChromeCanary(),
      ];

      let allRequired = true;

      for (const check of checks) {
        const isOptional = 'optional' in check && check.optional;
        if (check.ok) {
          console.log(`  ${chalk.green('✔')} ${check.detail}`);
        } else if (isOptional) {
          console.log(`  ${chalk.yellow('–')} ${check.detail}`);
        } else {
          console.log(`  ${chalk.red('✘')} ${check.detail}`);
          allRequired = false;
        }
      }

      console.log('');
      if (allRequired) {
        console.log(chalk.green('All required checks passed.'));
      } else {
        console.log(chalk.red('Some required checks failed.'));
        process.exitCode = 1;
      }
    });
}
