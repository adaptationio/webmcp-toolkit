// src/cli/commands/forge.ts
import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { generateContracts } from '../../forge/index.js';
import { validateInteractionMap } from '../../types/interaction-map.js';

export function registerForge(program: import('commander').Command): void {
  program
    .command('forge <mapFile>')
    .description('Generate WebMCP tool contracts from an InteractionMap JSON file')
    .option('-o, --output <dir>', 'output directory for contract files', 'webmcp-contracts')
    .option('--dry-run', 'print contracts to stdout instead of writing files', false)
    .action((mapFile: string, opts: { output: string; dryRun: boolean }) => {
      const mapPath = path.resolve(process.cwd(), mapFile);

      if (!fs.existsSync(mapPath)) {
        console.error(chalk.red(`✘ File not found: ${mapFile}`));
        process.exitCode = 1;
        return;
      }

      let raw: unknown;
      try {
        raw = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
      } catch {
        console.error(chalk.red(`✘ Invalid JSON: ${mapFile}`));
        process.exitCode = 1;
        return;
      }

      if (!validateInteractionMap(raw)) {
        console.error(chalk.red(`✘ Invalid InteractionMap schema in: ${mapFile}`));
        process.exitCode = 1;
        return;
      }

      const contracts = generateContracts(raw);

      if (contracts.length === 0) {
        console.log(chalk.yellow('⚠ No contracts generated — the map has no actionable interactions.'));
        return;
      }

      if (opts.dryRun) {
        console.log(chalk.bold(`\n${contracts.length} contract(s) — dry run:\n`));
        for (const c of contracts) {
          console.log(chalk.cyan(`── ${c.toolName} ──`));
          console.log(c.code);
          console.log('');
        }
        return;
      }

      const outDir = path.resolve(process.cwd(), opts.output);
      fs.mkdirSync(outDir, { recursive: true });

      for (const contract of contracts) {
        const filePath = path.join(outDir, `${contract.toolName}.js`);
        fs.writeFileSync(filePath, contract.code + '\n', 'utf-8');
      }

      console.log(chalk.green(`✔ Wrote ${contracts.length} contract(s) → ${opts.output}/`));
    });
}
