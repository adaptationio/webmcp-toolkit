#!/usr/bin/env node
// src/cli/index.ts — webmcp CLI entry point
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Command } from 'commander';
import { registerInit } from './commands/init.js';
import { registerDoctor } from './commands/doctor.js';
import { registerScout } from './commands/scout.js';
import { registerForge } from './commands/forge.js';
import { testCommand } from './commands/test.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf-8'));

const program = new Command();

program
  .name('webmcp')
  .description('AI-agent testing orchestrator — scout sites, forge tool contracts')
  .version(pkg.version);

registerInit(program);
registerDoctor(program);
registerScout(program);
registerForge(program);
program.addCommand(testCommand);

program.parse();
