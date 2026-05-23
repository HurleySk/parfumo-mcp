import { describe, it, expect, afterEach } from 'vitest';
import { BrowserManager } from '../src/browser.js';

describe('BrowserManager', () => {
  let manager: BrowserManager;

  afterEach(async () => {
    if (manager) await manager.close();
  });

  it('should create a page and return HTML content', async () => {
    manager = new BrowserManager();
    const html = await manager.getPageContent('data:text/html,<h1>Hello</h1>');
    expect(html).toContain('<h1>Hello</h1>');
  }, 30000);

  it('should reuse the same browser instance', async () => {
    manager = new BrowserManager();
    const html1 = await manager.getPageContent('data:text/html,<p>First</p>');
    const html2 = await manager.getPageContent('data:text/html,<p>Second</p>');
    expect(html1).toContain('First');
    expect(html2).toContain('Second');
  }, 30000);

  it('should close cleanly', async () => {
    manager = new BrowserManager();
    await manager.getPageContent('data:text/html,<p>Test</p>');
    await manager.close();
    await manager.close();
  }, 30000);
});
