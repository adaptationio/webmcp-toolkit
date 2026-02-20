import type { InteractionMap, PageMap } from '../types/interaction-map.js';
import { parseSnapshot } from './parser.js';

export interface ScoutOptions {
  url: string;
  // Multi-page crawling (depth) is planned for Phase 2.
  viewport?: { width: number; height: number };
  screenshots?: boolean;
  timeout?: number;
}

export async function scoutSite(options: ScoutOptions): Promise<InteractionMap> {
  const { chromium } = await import('playwright');
  const startTime = Date.now();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 1280, height: 720 },
  });
  const page = await context.newPage();
  const pages: PageMap[] = [];

  try {
    await page.goto(options.url, { waitUntil: 'networkidle', timeout: options.timeout ?? 30000 });

    // Use Playwright's ariaSnapshot() API to get the accessibility tree as text.
    // The output is YAML-like: "- role \"name\"" lines that our parser understands.
    const snapshotText = await page.locator('body').ariaSnapshot();
    const title = await page.title();
    const parsed = parseSnapshot(snapshotText, options.url);

    const pageMap: PageMap = {
      url: options.url,
      title,
      interactions: parsed.interactions,
      navigation: parsed.navigation,
      accessibilityTree: snapshotText,
    };
    if (options.screenshots) {
      const buffer = await page.screenshot({ fullPage: true });
      pageMap.screenshot = buffer.toString('base64');
    }
    pages.push(pageMap);
  } finally {
    await browser.close();
  }

  return {
    version: '1.0',
    scoutedAt: new Date().toISOString(),
    url: options.url,
    pages,
    metadata: {
      browser: 'chromium',
      viewport: options.viewport ?? { width: 1280, height: 720 },
      duration: Date.now() - startTime,
    },
  };
}
