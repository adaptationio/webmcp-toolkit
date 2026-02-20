---
description: Generate WebMCP tool contracts from an Interaction Map
argument-hint: [map-file]
allowed-tools: Bash, Read, Write, Glob
---

# WebMCP Forge

Generate WebMCP `registerTool()` contracts from a previously scouted Interaction Map.

## Instructions

1. If no map file argument provided, look for the most recent `.json` file in `interaction-maps/` directory.

2. Run the forge command:
   ```bash
   cd {project_root} && npx webmcp forge {map_file} -o webmcp-contracts/
   ```

3. Read and summarize the generated contracts:
   - List each tool name and what it does
   - Note any forms that were converted to fill-and-submit tools
   - Note any buttons that were converted to click tools

4. Suggest testing the contracts with `/webmcp-test`.
