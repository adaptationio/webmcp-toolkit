import type { Page } from 'playwright';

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

  // If all results are skipped, overall is skip
  if (results.length > 0 && results.every(r => r.status === 'skip')) {
    return { url, overall: 'skip', plugins: results, totalFindings, duration, timestamp: new Date().toISOString() };
  }

  let overall: PluginStatus = 'pass';
  for (const r of results) {
    if (r.status === 'fail') { overall = 'fail'; break; }
    if (r.status === 'warn') overall = 'warn';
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
