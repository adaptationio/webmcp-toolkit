---
description: Run WebMCP contracts against a live site to verify they work
argument-hint: [url]
allowed-tools: Bash, Read, Write
---

# WebMCP Test

Validate generated WebMCP contracts against a live site.

## Instructions

1. Find contracts in `webmcp-contracts/` directory.
2. For each contract, use Playwright MCP tools to:
   - Navigate to the contract's target page
   - Execute the interaction described by the contract
   - Verify the interaction succeeded
3. Report results: which contracts passed, which failed, and why.

Note: This is a Phase 2 feature. For now, report that full contract testing is coming in Phase 2 and suggest manual verification using Playwright MCP browser tools.
