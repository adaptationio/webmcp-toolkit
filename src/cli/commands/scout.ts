// src/cli/commands/scout.ts
import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { scoutSite } from '../../scout/index.js';

export function registerScout(program: import('commander').Command): void {
  program
    .command('scout <url>')
    .description('Crawl a URL and produce an InteractionMap JSON file')
    .option('-o, --output <file>', 'output file path', 'interaction-map.json')
    .option('--screenshots', 'capture full-page screenshots', false)
    .option('--timeout <ms>', 'navigation timeout in milliseconds', '30000')
    .action(async (url: string, opts: { output: string; screenshots: boolean; timeout: string }) => {
      try {
        new URL(url);
      } catch {
        console.error(chalk.red(`Invalid URL: ${url} — include the protocol (e.g., https://)`));
        process.exitCode = 1;
        return;
      }

      const outputPath = path.resolve(process.cwd(), opts.output);
      const timeout = parseInt(opts.timeout, 10);

      console.log(chalk.bold(`\nScouting: ${url}\n`));

      try {
        const map = await scoutSite({
          url,
          screenshots: opts.screenshots,
          timeout,
        });

        fs.writeFileSync(outputPath, JSON.stringify(map, null, 2) + '\n', 'utf-8');
        console.log(chalk.green(`✔ Wrote interaction map → ${opts.output}`));
        console.log(`  Pages: ${map.pages.length}`);

        const totalInteractions = map.pages.reduce((sum, p) => sum + p.interactions.length, 0);
        console.log(`  Interactions: ${totalInteractions}`);
      } catch (err) {
        console.error(chalk.red(`✘ Scout failed: ${err instanceof Error ? err.message : err}`));
        process.exitCode = 1;
      }
    });
}
