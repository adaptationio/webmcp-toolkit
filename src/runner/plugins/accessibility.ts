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
      selector: v.nodes
        .map(n => n.target.map(t => (Array.isArray(t) ? t.join(' ') : t)).join(', '))
        .join('; '),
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

function mapImpact(impact: string | null | undefined): FindingSeverity {
  switch (impact) {
    case 'critical':
    case 'serious': return 'error';
    case 'moderate': return 'warning';
    default: return 'info';
  }
}
