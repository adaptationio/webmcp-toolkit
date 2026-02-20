import { describe, it, expect } from 'vitest';
import { AccessibilityPlugin } from '../accessibility.js';

describe('AccessibilityPlugin', () => {
  it('has the correct name', () => {
    const plugin = new AccessibilityPlugin();
    expect(plugin.name).toBe('accessibility');
  });

  it('scans a page and returns accessibility findings', async () => {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Use setContent with known a11y issues (image without alt, empty button)
      await page.setContent(
        '<html><body><img src="test.png"><button></button></body></html>'
      );

      const plugin = new AccessibilityPlugin();
      const result = await plugin.run(page, { url: 'data:test', config: {} });

      expect(result.plugin).toBe('accessibility');
      expect(['pass', 'warn', 'fail']).toContain(result.status);
      // The empty button and image without alt should trigger violations
      expect(result.findings.length).toBeGreaterThan(0);

      // Each finding should have the expected shape
      for (const f of result.findings) {
        expect(f).toHaveProperty('severity');
        expect(f).toHaveProperty('message');
        expect(f).toHaveProperty('selector');
        expect(['error', 'warning', 'info']).toContain(f.severity);
      }

      // Metadata should contain axe summary counts
      expect(result.metadata).toBeDefined();
      expect(result.metadata).toHaveProperty('violations');
      expect(result.metadata).toHaveProperty('passes');
      expect(result.metadata).toHaveProperty('incomplete');
    } finally {
      await context.close();
      await browser.close();
    }
  }, 30000);

  it('returns pass status for accessible pages', async () => {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Fully accessible page with proper landmarks to avoid axe best-practice warnings
      await page.setContent(
        '<html lang="en"><head><title>Test</title></head><body><main><h1>Hello</h1><p>World</p></main></body></html>'
      );

      const plugin = new AccessibilityPlugin();
      const result = await plugin.run(page, { url: 'data:test', config: {} });

      expect(result.plugin).toBe('accessibility');
      expect(result.status).toBe('pass');
      expect(result.findings.length).toBe(0);
    } finally {
      await context.close();
      await browser.close();
    }
  }, 30000);
});
