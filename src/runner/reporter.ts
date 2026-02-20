import chalk from 'chalk';
import type { TestReport } from './types.js';

export function formatReport(report: TestReport, format: 'text' | 'json'): string {
  if (format === 'json') return JSON.stringify(report, null, 2);
  return formatText(report);
}

function statusIcon(status: string): string {
  switch (status) {
    case 'pass': return chalk.green('PASS');
    case 'warn': return chalk.yellow('WARN');
    case 'fail': return chalk.red('FAIL');
    case 'skip': return chalk.gray('SKIP');
    default: return status;
  }
}

function formatText(report: TestReport): string {
  const lines: string[] = [];
  lines.push('');
  lines.push(chalk.bold(`WebMCP Test Report — ${report.url}`));
  lines.push(chalk.gray(`  ${report.timestamp} | ${report.duration}ms`));
  lines.push('');

  for (const plugin of report.plugins) {
    lines.push(`  ${statusIcon(plugin.status)}  ${plugin.plugin} (${plugin.duration}ms)`);
    for (const finding of plugin.findings) {
      const icon = finding.severity === 'error' ? chalk.red('  ✘') : chalk.yellow('  ⚠');
      lines.push(`    ${icon} [${finding.rule ?? 'unknown'}] ${finding.message}`);
      if (finding.selector) lines.push(chalk.gray(`      → ${finding.selector}`));
    }
  }

  lines.push('');
  const overallIcon = statusIcon(report.overall);
  lines.push(`  Overall: ${overallIcon} | ${report.totalFindings} finding(s) | ${report.duration}ms`);
  lines.push('');
  return lines.join('\n');
}
