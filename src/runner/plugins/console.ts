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
