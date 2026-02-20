---
name: contract-generation
description: Generate WebMCP tool contracts from scouted interaction data
triggers:
  - generate contracts
  - create WebMCP tools
  - make tools for site
  - webmcp contracts
---

# Contract Generation

When the user wants to create WebMCP tool contracts from previously scouted data, use the forge module.

## Process

1. Check for existing Interaction Maps in `interaction-maps/`
2. If none exist, suggest running `/webmcp-scout` first
3. Run `/webmcp-forge <map-file>` to generate contracts
4. Review generated contracts and suggest improvements
