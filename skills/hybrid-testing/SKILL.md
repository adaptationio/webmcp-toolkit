---
name: hybrid-testing
description: Run comprehensive multi-layer testing on a web application
triggers:
  - validate deployment
  - test the site
  - run E2E
  - check for errors
  - test everything
  - accessibility check
  - console errors
---

# Hybrid Testing

Automatically run multi-layer tests against a web application in a single pass.

## When This Triggers

This skill activates when you need to validate a deployment or test a site comprehensively. It combines:

1. **Console Error Capture** — Catches JavaScript errors and uncaught exceptions during page load
2. **Accessibility Scanning** — Runs axe-core WCAG compliance checks

## How To Use

1. Identify the target URL to test
2. Run the test command:

```bash
npx webmcp test <url>
```

3. Review the unified report — each plugin reports PASS/WARN/FAIL with specific findings
4. Fix any FAIL or WARN issues
5. Re-run to verify fixes

## For CI/CD Integration

```bash
npx webmcp test https://staging.example.com --json -o test-report.json
# Exit code 1 on failure — gates deployment
```

## Combining With Scout + Forge

For full agent-ready testing:

1. `npx webmcp scout <url>` — Discover all interactive elements
2. `npx webmcp forge <map.json>` — Generate WebMCP tool contracts
3. `npx webmcp test <url>` — Run multi-layer quality checks
