import { describe, it, expect } from 'vitest';
import { formatReport } from '../reporter.js';
import type { TestReport } from '../types.js';

const sampleReport: TestReport = {
  url: 'https://example.com',
  overall: 'warn',
  plugins: [
    { plugin: 'console', status: 'pass', duration: 50, findings: [] },
    { plugin: 'accessibility', status: 'warn', duration: 200, findings: [
      { severity: 'warning', message: 'Missing alt text', selector: 'img.hero', rule: 'image-alt' },
    ] },
  ],
  totalFindings: 1,
  duration: 250,
  timestamp: '2026-02-20T00:00:00Z',
};

describe('formatReport', () => {
  it('formats a report as text with summary', () => {
    const text = formatReport(sampleReport, 'text');
    expect(text).toContain('example.com');
    expect(text).toContain('console');
    expect(text).toContain('accessibility');
    expect(text).toContain('Missing alt text');
  });

  it('formats a report as JSON', () => {
    const json = formatReport(sampleReport, 'json');
    const parsed = JSON.parse(json);
    expect(parsed.url).toBe('https://example.com');
    expect(parsed.plugins).toHaveLength(2);
  });
});
