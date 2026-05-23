import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { BrowserManager } from './browser.js';
import { searchPerfumes } from './tools/search.js';
import { getDetails } from './tools/details.js';
import { getRankings } from './tools/rankings.js';
import { getSimilar } from './tools/similar.js';

const browser = new BrowserManager();

const server = new McpServer({
  name: 'parfumo',
  version: '1.0.0',
});

server.tool(
  'parfumo_search',
  'Search for perfumes on Parfumo by name',
  {
    query: z.string().describe('Search term'),
    limit: z.number().optional().default(20).describe('Max results'),
  },
  async ({ query, limit }) => {
    try {
      const results = await searchPerfumes(browser, { query, limit });
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
      };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        content: [{ type: 'text' as const, text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
);

server.tool(
  'parfumo_details',
  'Get full details for a specific perfume from Parfumo',
  {
    url: z.string().optional().describe('Full Parfumo URL'),
    brand: z.string().optional().describe('Brand name (used with name)'),
    name: z.string().optional().describe('Perfume name (used with brand)'),
  },
  async ({ url, brand, name }) => {
    try {
      const details = await getDetails(browser, { url, brand, name });
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(details, null, 2) }],
      };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        content: [{ type: 'text' as const, text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
);

server.tool(
  'parfumo_rankings',
  'Get ranked fragrances from Parfumo with filtering',
  {
    gender: z.enum(['mens', 'womens', 'unisex']).describe('Gender category'),
    page: z.number().optional().default(1).describe('Page number'),
    limit: z.number().optional().default(20).describe('Max results per page'),
    production: z
      .enum(['in-production', 'discontinued', 'all'])
      .optional()
      .default('all')
      .describe('Production status filter'),
    edition: z
      .enum(['regular', 'limited', 'collectors', 'all'])
      .optional()
      .default('all')
      .describe('Edition type filter'),
  },
  async ({ gender, page, limit, production, edition }) => {
    try {
      const results = await getRankings(browser, {
        gender,
        page,
        limit,
        production,
        edition,
      });
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
      };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        content: [{ type: 'text' as const, text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
);

server.tool(
  'parfumo_similar',
  'Get similar fragrances with similarity scores',
  {
    url: z.string().optional().describe('Full Parfumo URL'),
    brand: z.string().optional().describe('Brand name (used with name)'),
    name: z.string().optional().describe('Perfume name (used with brand)'),
  },
  async ({ url, brand, name }) => {
    try {
      const similar = await getSimilar(browser, { url, brand, name });
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(similar, null, 2) }],
      };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        content: [{ type: 'text' as const, text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
);

process.on('SIGINT', async () => {
  await browser.close();
  process.exit(0);
});

const transport = new StdioServerTransport();
await server.connect(transport);
