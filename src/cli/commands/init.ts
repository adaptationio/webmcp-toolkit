// src/cli/commands/init.ts
import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';

const DEFAULT_CONFIG = {
  version: '1.0',
  outputDir: 'webmcp-contracts',
  polyfill: true,
  screenshots: false,
};

export function registerInit(program: import('commander').Command): void {
  program
    .command('init')
    .description('Create a default .webmcprc config file in the current directory')
    .action(() => {
      const configPath = path.resolve(process.cwd(), '.webmcprc');

      if (fs.existsSync(configPath)) {
        console.log(chalk.yellow('⚠ .webmcprc already exists — skipping.'));
        return;
      }

      fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf-8');
      console.log(chalk.green('✔ Created .webmcprc'));
    });
}
