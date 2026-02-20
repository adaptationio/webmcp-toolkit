---
name: webmcp-test
description: Run multi-layer tests (functional, accessibility, console errors) against a URL
allowed-tools: Bash, Read, Write
user-invocable: true
---

# WebMCP Test

Run comprehensive multi-layer testing against a web application URL.

## Usage

```bash
npx webmcp test <url> [options]
```

## Options

| Flag | Default | Description |
|------|---------|-------------|
| `--plugins <list>` | `console,accessibility` | Comma-separated list of plugins to run |
| `--json` | off | Output as JSON instead of colored text |
| `--timeout <ms>` | `30000` | Navigation timeout |
| `-o, --output <file>` | — | Write JSON report to file |

## Available Plugins

| Plugin | What It Tests |
|--------|--------------|
| `console` | JavaScript console errors and uncaught exceptions |
| `accessibility` | WCAG violations via axe-core |

## Examples

```bash
# Run all default plugins
npx webmcp test https://example.com

# Run only accessibility checks
npx webmcp test https://example.com --plugins accessibility

# Save JSON report to file
npx webmcp test https://example.com -o report.json

# Quick console error check with shorter timeout
npx webmcp test https://example.com --plugins console --timeout 10000
```

## Interpreting Results

- **PASS** — No issues found
- **WARN** — Non-critical issues (moderate a11y violations)
- **FAIL** — Critical issues (JS errors, serious a11y violations)
- **SKIP** — Plugin not found or not applicable

Exit code is 1 if overall status is FAIL.
