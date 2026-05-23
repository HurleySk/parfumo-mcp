# parfumo-mcp

Claude Code MCP server for interactive Parfumo fragrance data access.

## Tools

| Tool | Description |
|------|-------------|
| `parfumo_search` | Search for perfumes by name |
| `parfumo_details` | Get full details (notes, accords, ratings, similar) |
| `parfumo_rankings` | Browse ranked fragrances with filters |
| `parfumo_similar` | Get similar fragrances with similarity scores |

## Setup

Install dependencies and Playwright's Chromium browser:

```bash
npm install
npx playwright install chromium
npm run build
```

## Usage

Install as a Claude Code plugin from the `hurleysk-marketplace`, or register manually in `.mcp.json`:

```json
{
  "mcpServers": {
    "parfumo": {
      "type": "stdio",
      "command": "node",
      "args": ["./dist/index.js"]
    }
  }
}
```

## Examples

**Search:** `parfumo_search({ query: "Aventus" })`

**Details:** `parfumo_details({ brand: "Creed", name: "Aventus" })`

**Rankings:** `parfumo_rankings({ gender: "mens", production: "in-production" })`

**Similar:** `parfumo_similar({ url: "https://www.parfumo.com/Perfumes/Creed/Aventus" })`
