import { describe, it, expect } from 'vitest';
import { mergeReports, type TestReport, type PluginResult } from '../types.js';

describe('TestReport types', () => {
  it('merges multiple plugin results into a report', () => {
    const results: PluginResult[] = [
      { plugin: 'functional', status: 'pass', duration: 100, findings: [] },
      { plugin: 'accessibility', status: 'warn', duration: 200, findings: [
        { severity: 'warning', message: 'Missing alt text', selector: 'img.hero', rule: 'image-alt' },
      ] },
    ];
    const report = mergeReports(results, 'https://example.com', 300);
    expect(report.url).toBe('https://example.com');
    expect(report.overall).toBe('warn');
    expect(report.plugins).toHaveLength(2);
    expect(report.totalFindings).toBe(1);
    expect(report.duration).toBe(300);
  });

  it('overall status is fail if any plugin fails', () => {
    const results: PluginResult[] = [
      { plugin: 'functional', status: 'pass', duration: 100, findings: [] },
      { plugin: 'console', status: 'fail', duration: 50, findings: [
        { severity: 'error', message: 'Uncaught TypeError', selector: '', rule: 'no-console-errors' },
      ] },
    ];
    const report = mergeReports(results, 'https://example.com', 150);
    expect(report.overall).toBe('fail');
  });

  it('overall status is pass when all pass', () => {
    const results: PluginResult[] = [
      { plugin: 'functional', status: 'pass', duration: 100, findings: [] },
    ];
    const report = mergeReports(results, 'https://example.com', 100);
    expect(report.overall).toBe('pass');
  });

  it('overall status is skip when all plugins skip', () => {
    const results: PluginResult[] = [
      { plugin: 'nonexistent', status: 'skip', duration: 0, findings: [] },
    ];
    const report = mergeReports(results, 'https://example.com', 0);
    expect(report.overall).toBe('skip');
  });
});
