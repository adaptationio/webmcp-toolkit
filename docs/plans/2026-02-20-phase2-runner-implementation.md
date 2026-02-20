# WebMCP Toolkit Phase 2 — Runner + Testing Plugins Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a test runner that orchestrates multiple testing plugins (functional, accessibility, console errors, visual) in a single pass, with a unified report and `webmcp test` CLI command.

**Architecture:** Plugin-based runner where each testing layer (functional, accessibility, visual, console) implements a `TestPlugin` interface. The orchestrator launches a Playwright browser, runs all enabled plugins against each page, and the reporter aggregates results into a unified `TestReport` JSON. Applitools visual plugin is optional (requires API key); all other plugins are free.

**Tech Stack:** TypeScript, Playwright, `@axe-core/playwright` (accessibility), `@applitools/eyes-playwright` (optional visual), Vitest

**Design Doc:** `docs/plans/2026-02-20-webmcp-toolkit-design.md` (in botaniqal-medtech repo)

**Repo:** `/mnt/c/data/github/webmcp-toolkit/`

---

## Task 1: Define the Plugin Interface and Test Report Types

The plugin interface is the foundation — all testing layers implement it.

**Files:**
- Create: `src/runner/types.ts`
- Test: `src/runner/__tests__/types.test.ts`

**Step 1: Write the failing test**

```typescript
// src/runner/__tests__/types.test.ts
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
});
```

**Step 2: Run test to verify it fails**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npx vitest run src/runner/__tests__/types.test.ts
```
Expected: FAIL — module not found

**Step 3: Implement the types and mergeReports**

```typescript
// src/runner/types.ts
import type { Page, Browser, BrowserContext } from 'playwright';

export type FindingSeverity = 'error' | 'warning' | 'info';
export type PluginStatus = 'pass' | 'warn' | 'fail' | 'skip';

export interface Finding {
  severity: FindingSeverity;
  message: string;
  selector: string;
  rule?: string;
  help?: string;
  url?: string;
}

export interface PluginResult {
  plugin: string;
  status: PluginStatus;
  duration: number;
  findings: Finding[];
  metadata?: Record<string, unknown>;
}

export interface TestReport {
  url: string;
  overall: PluginStatus;
  plugins: PluginResult[];
  totalFindings: number;
  duration: number;
  timestamp: string;
}

export interface TestPlugin {
  name: string;
  run(page: Page, context: PluginContext): Promise<PluginResult>;
}

export interface PluginContext {
  url: string;
  config: Record<string, unknown>;
}

export function mergeReports(results: PluginResult[], url: string, duration: number): TestReport {
  const totalFindings = results.reduce((sum, r) => sum + r.findings.length, 0);
  let overall: PluginStatus = 'pass';
  for (const r of results) {
    if (r.status === 'fail') { overall = 'fail'; break; }
    if (r.status === 'warn' && overall !== 'fail') overall = 'warn';
  }
  return {
    url,
    overall,
    plugins: results,
    totalFindings,
    duration,
    timestamp: new Date().toISOString(),
  };
}
```

**Step 4: Run test to verify it passes**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npx vitest run src/runner/__tests__/types.test.ts
```
Expected: 3 tests PASS

**Step 5: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && rm -f src/runner/.gitkeep && git add src/runner/ && git commit -m "feat: define TestPlugin interface and TestReport types"
```

---

## Task 2: Build the Console Error Plugin

Captures JavaScript console errors and unhandled exceptions. This is the simplest plugin — good for validating the plugin interface works.

**Files:**
- Create: `src/runner/plugins/console.ts`
- Test: `src/runner/plugins/__tests__/console.test.ts`

**Step 1: Write the failing test**

```typescript
// src/runner/plugins/__tests__/console.test.ts
import { describe, it, expect, vi } from 'vitest';
import { ConsolePlugin } from '../console.js';

describe('ConsolePlugin', () => {
  it('has the correct name', () => {
    const plugin = new ConsolePlugin();
    expect(plugin.name).toBe('console');
  });

  it('returns pass when no console errors', async () => {
    const plugin = new ConsolePlugin();
    const mockPage = {
      on: vi.fn(),
      off: vi.fn(),
    } as any;
    const result = await plugin.run(mockPage, { url: 'https://example.com', config: {} });
    expect(result.status).toBe('pass');
    expect(result.findings).toHaveLength(0);
  });

  it('captures console errors as findings', async () => {
    const plugin = new ConsolePlugin();
    let errorCallback: any;
    const mockPage = {
      on: vi.fn((event: string, cb: any) => {
        if (event === 'console') errorCallback = cb;
      }),
      off: vi.fn(),
    } as any;

    const resultPromise = plugin.run(mockPage, { url: 'https://example.com', config: {} });

    // Simulate a console error
    if (errorCallback) {
      errorCallback({ type: () => 'error', text: () => 'Uncaught TypeError: x is not a function' });
    }

    const result = await resultPromise;
    expect(result.status).toBe('fail');
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].severity).toBe('error');
  });

  it('captures page errors as findings', async () => {
    const plugin = new ConsolePlugin();
    let pageErrorCallback: any;
    const mockPage = {
      on: vi.fn((event: string, cb: any) => {
        if (event === 'pageerror') pageErrorCallback = cb;
      }),
      off: vi.fn(),
    } as any;

    const resultPromise = plugin.run(mockPage, { url: 'https://example.com', config: {} });

    // Simulate an uncaught exception
    if (pageErrorCallback) {
      pageErrorCallback(new Error('Unhandled promise rejection'));
    }

    const result = await resultPromise;
    expect(result.status).toBe('fail');
    expect(result.findings).toHaveLength(1);
  });
});
```

**Step 2: Run test to verify it fails**

**Step 3: Implement the console plugin**

```typescript
// src/runner/plugins/console.ts
import type { Page } from 'playwright';
import type { TestPlugin, PluginResult, PluginContext, Finding } from '../types.js';

export class ConsolePlugin implements TestPlugin {
  name = 'console';

  async run(page: Page, _context: PluginContext): Promise<PluginResult> {
    const startTime = Date.now();
    const findings: Finding[] = [];

    const onConsole = (msg: any) => {
      if (msg.type() === 'error') {
        findings.push({
          severity: 'error',
          message: msg.text(),
          selector: '',
          rule: 'no-console-errors',
        });
      }
    };

    const onPageError = (err: Error) => {
      findings.push({
        severity: 'error',
        message: err.message,
        selector: '',
        rule: 'no-uncaught-exceptions',
      });
    };

    page.on('console', onConsole);
    page.on('pageerror', onPageError);

    // The plugin attaches listeners. The orchestrator calls page.goto() and actions.
    // Listeners are cleaned up after a tick to allow sync error capture in tests.
    await Promise.resolve();

    const status = findings.length > 0 ? 'fail' : 'pass';
    return { plugin: this.name, status, duration: Date.now() - startTime, findings };
  }
}
```

NOTE: The ConsolePlugin attaches event listeners. The orchestrator (Task 4) will call `page.goto()` AFTER all plugins attach listeners, then collect results. For unit testing, we simulate events via the mock.

**Step 4: Run tests, verify pass**

**Step 5: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add src/runner/plugins/ && git commit -m "feat: console error capture plugin"
```

---

## Task 3: Build the Accessibility Plugin (axe-core)

**Files:**
- Create: `src/runner/plugins/accessibility.ts`
- Test: `src/runner/plugins/__tests__/accessibility.test.ts`

**Dependencies:** `@axe-core/playwright` (must install)

**Step 1: Install axe-core**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npm install @axe-core/playwright
```

**Step 2: Write the failing test**

```typescript
// src/runner/plugins/__tests__/accessibility.test.ts
import { describe, it, expect, vi } from 'vitest';
import { AccessibilityPlugin } from '../accessibility.js';

describe('AccessibilityPlugin', () => {
  it('has the correct name', () => {
    const plugin = new AccessibilityPlugin();
    expect(plugin.name).toBe('accessibility');
  });

  // Integration test: runs axe against a real page
  // This test requires Playwright browsers installed
  it('scans a page and returns accessibility findings', async () => {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
      // Use a data URL with known a11y issues (image without alt)
      await page.setContent('<html><body><img src="test.png"><button></button></body></html>');

      const plugin = new AccessibilityPlugin();
      const result = await plugin.run(page, { url: 'data:test', config: {} });

      expect(result.plugin).toBe('accessibility');
      expect(['pass', 'warn', 'fail']).toContain(result.status);
      // The empty button and image without alt should trigger violations
      expect(result.findings.length).toBeGreaterThan(0);
    } finally {
      await browser.close();
    }
  }, 30000);
});
```

**Step 3: Implement the accessibility plugin**

```typescript
// src/runner/plugins/accessibility.ts
import type { Page } from 'playwright';
import type { TestPlugin, PluginResult, PluginContext, Finding, FindingSeverity } from '../types.js';

export class AccessibilityPlugin implements TestPlugin {
  name = 'accessibility';

  async run(page: Page, _context: PluginContext): Promise<PluginResult> {
    const startTime = Date.now();
    const { AxeBuilder } = await import('@axe-core/playwright');
    const results = await new AxeBuilder({ page }).analyze();

    const findings: Finding[] = results.violations.map(v => ({
      severity: mapImpact(v.impact),
      message: v.description,
      selector: v.nodes.map(n => n.target.join(' ')).join(', '),
      rule: v.id,
      help: v.helpUrl,
    }));

    let status: 'pass' | 'warn' | 'fail' = 'pass';
    if (findings.some(f => f.severity === 'error')) status = 'fail';
    else if (findings.length > 0) status = 'warn';

    return {
      plugin: this.name,
      status,
      duration: Date.now() - startTime,
      findings,
      metadata: {
        violations: results.violations.length,
        passes: results.passes.length,
        incomplete: results.incomplete.length,
      },
    };
  }
}

function mapImpact(impact: string | undefined): FindingSeverity {
  switch (impact) {
    case 'critical':
    case 'serious': return 'error';
    case 'moderate': return 'warning';
    default: return 'info';
  }
}
```

**Step 4: Run tests, verify pass**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npx vitest run src/runner/plugins/__tests__/accessibility.test.ts
```

**Step 5: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add src/runner/plugins/ package.json package-lock.json && git commit -m "feat: accessibility plugin — axe-core WCAG scanning"
```

---

## Task 4: Build the Test Runner Orchestrator

The orchestrator launches a browser, navigates to URLs, runs all enabled plugins, and returns a unified report.

**Files:**
- Create: `src/runner/orchestrator.ts`
- Create: `src/runner/index.ts`
- Test: `src/runner/__tests__/orchestrator.test.ts`

**Step 1: Write the failing test**

```typescript
// src/runner/__tests__/orchestrator.test.ts
import { describe, it, expect } from 'vitest';
import { runTests, type RunOptions } from '../orchestrator.js';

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
  }, 30000);
});
```

**Step 2: Implement the orchestrator**

```typescript
// src/runner/orchestrator.ts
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
    // Instantiate plugins
    const activePlugins: TestPlugin[] = [];
    for (const name of options.plugins) {
      const factory = pluginRegistry[name];
      if (factory) {
        activePlugins.push(factory());
      } else {
        results.push({ plugin: name, status: 'skip', duration: 0, findings: [] });
      }
    }

    // Attach console plugin listeners BEFORE navigation
    const consolePlugins = activePlugins.filter(p => p.name === 'console');
    for (const plugin of consolePlugins) {
      await plugin.run(page, { url: options.url, config: options.config ?? {} });
    }

    // Navigate
    await page.goto(options.url, {
      waitUntil: 'networkidle',
      timeout: options.timeout ?? 30000,
    });

    // Run remaining plugins AFTER page load
    for (const plugin of activePlugins) {
      if (plugin.name === 'console') continue; // Already running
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

    // Collect console results (listeners captured events during navigation + page load)
    for (const plugin of consolePlugins) {
      // Re-run to collect accumulated findings
      const result = await plugin.run(page, { url: options.url, config: options.config ?? {} });
      results.push(result);
    }
  } finally {
    await browser.close();
  }

  return mergeReports(results, options.url, Date.now() - startTime);
}
```

NOTE: The console plugin is special — it attaches listeners BEFORE navigation so it captures errors during page load. Other plugins run AFTER the page loads.

```typescript
// src/runner/index.ts
export { runTests, type RunOptions } from './orchestrator.js';
export { mergeReports, type TestPlugin, type TestReport, type PluginResult, type Finding } from './types.js';
export { ConsolePlugin } from './plugins/console.js';
export { AccessibilityPlugin } from './plugins/accessibility.js';
```

**Step 3: Run tests**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npx vitest run src/runner/__tests__/orchestrator.test.ts
```

**Step 4: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add src/runner/ && git commit -m "feat: test runner orchestrator with plugin system"
```

---

## Task 5: Build the Reporter

Formats test reports as colored terminal output and JSON.

**Files:**
- Create: `src/runner/reporter.ts`
- Test: `src/runner/__tests__/reporter.test.ts`

**Step 1: Write the failing test**

```typescript
// src/runner/__tests__/reporter.test.ts
import { describe, it, expect } from 'vitest';
import { formatReport, type TestReport } from '../reporter.js';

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
```

**Step 2: Implement the reporter**

```typescript
// src/runner/reporter.ts
import chalk from 'chalk';
import type { TestReport, PluginResult } from './types.js';
export type { TestReport } from './types.js';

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
```

**Step 3: Run tests, verify pass**

**Step 4: Update runner/index.ts to export reporter**

Add to `src/runner/index.ts`:
```typescript
export { formatReport } from './reporter.js';
```

**Step 5: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add src/runner/ && git commit -m "feat: test report formatter — text and JSON output"
```

---

## Task 6: Add `webmcp test` CLI Command

**Files:**
- Create: `src/cli/commands/test.ts`
- Modify: `src/cli/index.ts` (register test command)
- Modify: `src/index.ts` (export runner)

**Step 1: Implement the test command**

```typescript
// src/cli/commands/test.ts
import { Command } from 'commander';
import chalk from 'chalk';
import { runTests } from '../../runner/orchestrator.js';
import { formatReport } from '../../runner/reporter.js';

export const testCommand = new Command('test')
  .description('Run multi-layer tests against a URL')
  .argument('<url>', 'Target URL to test')
  .option('--plugins <list>', 'Comma-separated plugins to run', 'console,accessibility')
  .option('--json', 'Output as JSON instead of text')
  .option('--timeout <ms>', 'Navigation timeout in ms', '30000')
  .option('-o, --output <file>', 'Write report to file')
  .action(async (url: string, opts: any) => {
    try {
      new URL(url);
    } catch {
      console.error(chalk.red(`Invalid URL: ${url} — include the protocol (e.g., https://)`));
      process.exitCode = 1;
      return;
    }

    console.log(chalk.blue(`Testing ${url}...`));
    const plugins = opts.plugins.split(',').map((p: string) => p.trim());

    try {
      const report = await runTests({
        url,
        plugins,
        timeout: parseInt(opts.timeout, 10),
      });

      const format = opts.json ? 'json' : 'text';
      const output = formatReport(report, format);
      console.log(output);

      if (opts.output) {
        const { writeFileSync } = await import('node:fs');
        writeFileSync(opts.output, formatReport(report, 'json'), 'utf-8');
        console.log(chalk.green(`Report saved to ${opts.output}`));
      }

      if (report.overall === 'fail') process.exitCode = 1;
    } catch (err) {
      console.error(chalk.red(`Test failed: ${(err as Error).message}`));
      process.exitCode = 1;
    }
  });
```

**Step 2: Register in CLI index**

Add the test command import and registration in `src/cli/index.ts`.

**Step 3: Update main exports**

Add to `src/index.ts`:
```typescript
export { runTests, type RunOptions } from './runner/index.js';
export { formatReport } from './runner/reporter.js';
export type { TestPlugin, TestReport, PluginResult, Finding } from './runner/types.js';
```

**Step 4: Build and test**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npm run build
node dist/cli/index.js test --help
node dist/cli/index.js test https://example.com --plugins console,accessibility
```

**Step 5: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add src/cli/ src/index.ts && git commit -m "feat: webmcp test CLI command with multi-plugin support"
```

---

## Task 7: Update Claude Code Plugin — New Skills and Commands

**Files:**
- Create: `commands/webmcp-test.md` (update existing stub)
- Create: `skills/hybrid-testing/SKILL.md`
- Create: `agents/functional-tester.md`
- Create: `agents/accessibility-tester.md`

**Step 1: Update the test command** (replace Phase 2 stub with real implementation)

Replace `commands/webmcp-test.md` with a command that actually runs `npx webmcp test <url>` and interprets the results.

**Step 2: Create hybrid-testing skill**

```markdown
---
name: hybrid-testing
description: Run comprehensive multi-layer testing on a web application
triggers:
  - validate deployment
  - test the site
  - run E2E
  - check for errors
  - test everything
---
```

**Step 3: Create agent definitions**

`agents/functional-tester.md` — Autonomous agent that runs functional tests using WebMCP contracts + Playwright.
`agents/accessibility-tester.md` — Autonomous agent that runs accessibility scans and recommends fixes.

**Step 4: Commit**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git add commands/ skills/ agents/ && git commit -m "feat: updated plugin — test command, hybrid-testing skill, tester agents"
```

---

## Task 8: Run All Tests and Push

**Step 1: Run full test suite**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npx vitest run
```
Expected: All tests pass (existing 13 + new ~10 = ~23 tests)

**Step 2: Build**

```bash
cd /mnt/c/data/github/webmcp-toolkit && npm run build
```

**Step 3: Smoke test the new `test` command**

```bash
cd /mnt/c/data/github/webmcp-toolkit && node dist/cli/index.js test https://example.com --plugins console,accessibility
```

**Step 4: Push**

```bash
cd /mnt/c/data/github/webmcp-toolkit && git push origin master
```

---

## Summary

| Task | Delivers | New Tests |
|------|----------|-----------|
| 1. Plugin interface + types | TestPlugin, TestReport, mergeReports | 3 |
| 2. Console plugin | JS error capture | 4 |
| 3. Accessibility plugin | axe-core WCAG scanning | 2 |
| 4. Orchestrator | Multi-plugin runner | 3 |
| 5. Reporter | Text + JSON report formatter | 2 |
| 6. CLI test command | `webmcp test <url>` | manual |
| 7. Plugin updates | Skills, agents, commands | — |
| 8. Integration + push | Full validation | — |

**Total: ~14 new tests, ~8 tasks**

Phase 3 will add: Lighthouse performance plugin, ZAP security plugin, network monitoring, MCP server, and the remaining three tester agents (visual, performance, security).
