import type { Page } from 'playwright';
import type { TestPlugin, PluginResult, PluginContext, Finding } from '../types.js';

export class ConsolePlugin implements TestPlugin {
  name = 'console';
  private findings: Finding[] = [];
  private onConsole: ((msg: any) => void) | null = null;
  private onPageError: ((err: Error) => void) | null = null;

  /** Attach listeners to a page. Call before navigation. */
  setup(page: Page): void {
    this.findings = [];
    this.onConsole = (msg: any) => {
      if (msg.type() === 'error') {
        this.findings.push({
          severity: 'error',
          message: msg.text(),
          selector: '',
          rule: 'no-console-errors',
        });
      }
    };
    this.onPageError = (err: Error) => {
      this.findings.push({
        severity: 'error',
        message: err.message,
        selector: '',
        rule: 'no-uncaught-exceptions',
      });
    };
    page.on('console', this.onConsole);
    page.on('pageerror', this.onPageError);
  }

  /** Collect findings and remove listeners. Call after navigation + page load. */
  collect(page: Page): PluginResult {
    if (this.onConsole) page.off('console', this.onConsole);
    if (this.onPageError) page.off('pageerror', this.onPageError);
    this.onConsole = null;
    this.onPageError = null;

    const status = this.findings.length > 0 ? 'fail' : 'pass';
    return { plugin: this.name, status, duration: 0, findings: [...this.findings] };
  }

  /** Standard TestPlugin interface — attaches, waits one tick, collects. For unit tests. */
  async run(page: Page, _context: PluginContext): Promise<PluginResult> {
    const startTime = Date.now();
    this.setup(page);
    await Promise.resolve();
    const result = this.collect(page);
    result.duration = Date.now() - startTime;
    return result;
  }
}
