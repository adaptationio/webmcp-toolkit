---
description: Scout a website and generate an Interaction Map of all forms, buttons, inputs, and navigation
argument-hint: <url>
allowed-tools: Bash, Read, Write
---

# WebMCP Scout

Scout the given URL using Playwright to discover all interactive elements.

## Instructions

1. Run the webmcp scout CLI command:
   ```bash
   cd {project_root} && npx webmcp scout {url} -o interaction-maps/{domain}.json --screenshots
   ```
   Replace `{url}` with the user's provided URL and `{domain}` with the domain name.

2. Read the generated interaction map JSON file and summarize what was found:
   - Number of pages scouted
   - Forms discovered (with field counts)
   - Buttons and navigation links
   - Any notable UI patterns

3. Suggest next steps: run `/webmcp-forge` to generate WebMCP contracts from the map.
