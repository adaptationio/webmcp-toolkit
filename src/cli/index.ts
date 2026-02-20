#!/usr/bin/env node
// src/cli/index.ts — webmcp CLI entry point
import { Command } from 'commander';
import { registerInit } from './commands/init.js';
import { registerDoctor } from './commands/doctor.js';
import { registerScout } from './commands/scout.js';
import { registerForge } from './commands/forge.js';

const program = new Command();

program
  .name('webmcp')
  .description('AI-agent testing orchestrator — scout sites, forge tool contracts')
  .version('0.1.0');

registerInit(program);
registerDoctor(program);
registerScout(program);
registerForge(program);

program.parse();
