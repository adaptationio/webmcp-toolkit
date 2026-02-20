import { Command } from 'commander';
import chalk from 'chalk';
import { runTests } from '../../runner/orchestrator.js';
import { formatReport } from '../../runner/reporter.js';

export const testCommand = new Command('test')
  .description('Run multi-layer tests against a URL')
  .argument('<url>', 'Target URL to test')
  .option('--plugins <list>', 'Comma-separated plugins to run', 'console,accessibility')
  .option('--json', 'Output as JSON instead of text')
  .option('--timeout <ms>', 'Navigation timeout in ms', '30000')
  .option('-o, --output <file>', 'Write report to file')
  .action(async (url: string, opts: any) => {
    try {
      new URL(url);
    } catch {
      console.error(chalk.red(`Invalid URL: ${url} — include the protocol (e.g., https://)`));
      process.exitCode = 1;
      return;
    }

    const timeout = parseInt(opts.timeout, 10);
    if (isNaN(timeout) || timeout <= 0) {
      console.error(chalk.red(`Invalid timeout: ${opts.timeout} — must be a positive number`));
      process.exitCode = 1;
      return;
    }

    console.log(chalk.blue(`Testing ${url}...`));
    const plugins = opts.plugins.split(',').map((p: string) => p.trim());

    try {
      const report = await runTests({
        url,
        plugins,
        timeout,
      });

      const format = opts.json ? 'json' : 'text';
      const output = formatReport(report, format);
      console.log(output);

      if (opts.output) {
        const { writeFileSync } = await import('node:fs');
        writeFileSync(opts.output, formatReport(report, 'json'), 'utf-8');
        console.log(chalk.green(`Report saved to ${opts.output}`));
      }

      if (report.overall === 'fail') process.exitCode = 1;
    } catch (err) {
      console.error(chalk.red(`Test failed: ${(err as Error).message}`));
      process.exitCode = 1;
    }
  });
