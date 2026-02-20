import { describe, it, expect } from 'vitest';
import { runTests } from '../orchestrator.js';

describe('runTests orchestrator', () => {
  it('runs console plugin against a page and returns a report', async () => {
    const report = await runTests({
      url: 'https://example.com',
      plugins: ['console'],
      timeout: 15000,
    });
    expect(report.url).toBe('https://example.com');
    expect(report.overall).toBe('pass'); // example.com has no JS errors
    expect(report.plugins).toHaveLength(1);
    expect(report.plugins[0].plugin).toBe('console');
  }, 30000);

  it('runs multiple plugins and merges results', async () => {
    const report = await runTests({
      url: 'https://example.com',
      plugins: ['console', 'accessibility'],
      timeout: 15000,
    });
    expect(report.plugins).toHaveLength(2);
    expect(report.plugins.map(p => p.plugin).sort()).toEqual(['accessibility', 'console']);
    expect(report.duration).toBeGreaterThan(0);
  }, 30000);

  it('returns skip for unknown plugins', async () => {
    const report = await runTests({
      url: 'https://example.com',
      plugins: ['nonexistent'],
      timeout: 15000,
    });
    expect(report.plugins).toHaveLength(1);
    expect(report.plugins[0].status).toBe('skip');
    expect(report.overall).toBe('skip');
  }, 30000);
});
