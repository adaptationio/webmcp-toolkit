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
    // Instantiate plugins, separate known from unknown
    const activePlugins: TestPlugin[] = [];
    const consolePlugins: ConsolePlugin[] = [];
    for (const name of options.plugins) {
      const factory = pluginRegistry[name];
      if (factory) {
        const plugin = factory();
        activePlugins.push(plugin);
        if (plugin instanceof ConsolePlugin) {
          consolePlugins.push(plugin);
        }
      } else {
        results.push({ plugin: name, status: 'skip', duration: 0, findings: [] });
      }
    }

    // Attach console listeners BEFORE navigation
    const consoleStartTime = Date.now();
    for (const plugin of consolePlugins) {
      plugin.setup(page);
    }

    // Navigate
    await page.goto(options.url, {
      waitUntil: 'networkidle',
      timeout: options.timeout ?? 30000,
    });

    // Run post-navigation plugins (NOT console — those are already listening)
    for (const plugin of activePlugins) {
      if (plugin instanceof ConsolePlugin) continue;
      try {
        const result = await plugin.run(page, { url: options.url, config: options.config ?? {} });
        results.push(result);
      } catch (err) {
        results.push({
          plugin: plugin.name,
          status: 'fail',
          duration: 0,
          findings: [{ severity: 'error', message: `Plugin error: ${(err as Error).message}`, selector: '', rule: 'plugin-error' }],
        });
      }
    }

    // Collect console results (listeners captured errors during navigation + page load)
    for (const plugin of consolePlugins) {
      const result = plugin.collect(page);
      result.duration = Date.now() - consoleStartTime;
      results.push(result);
    }
  } finally {
    await browser.close();
  }

  return mergeReports(results, options.url, Date.now() - startTime);
}
