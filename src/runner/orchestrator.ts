import type { TestPlugin, TestReport, PluginResult } from './types.js';
import { mergeReports } from './types.js';
import { ConsolePlugin } from './plugins/console.js';
import { AccessibilityPlugin } from './plugins/accessibility.js';

export interface RunOptions {
  url: string;
  plugins: string[];
  timeout?: number;
  viewport?: { width: number; height: number };
  config?: Record<string, unknown>;
}

const pluginRegistry: Record<string, () => TestPlugin> = {
  console: () => new ConsolePlugin(),
  accessibility: () => new AccessibilityPlugin(),
};

export async function runTests(options: RunOptions): Promise<TestReport> {
  const { chromium } = await import('playwright');
  const startTime = Date.now();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 1280, height: 720 },
  });
  const page = await context.newPage();
  const results: PluginResult[] = [];

  try {
    // Separate known from unknown plugins
    const activePlugins: TestPlugin[] = [];
    for (const name of options.plugins) {
      const factory = pluginRegistry[name];
      if (factory) {
        activePlugins.push(factory());
      } else {
        results.push({ plugin: name, status: 'skip', duration: 0, findings: [] });
      }
    }

    // Navigate to the target URL
    await page.goto(options.url, {
      waitUntil: 'networkidle',
      timeout: options.timeout ?? 30000,
    });

    // Run all plugins after page load
    for (const plugin of activePlugins) {
      try {
        const result = await plugin.run(page, { url: options.url, config: options.config ?? {} });
        results.push(result);
      } catch (err) {
        results.push({
          plugin: plugin.name,
          status: 'fail',
          duration: 0,
          findings: [{
            severity: 'error',
            message: `Plugin error: ${(err as Error).message}`,
            selector: '',
            rule: 'plugin-error',
          }],
        });
      }
    }
  } finally {
    await browser.close();
  }

  return mergeReports(results, options.url, Date.now() - startTime);
}
