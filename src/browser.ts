import { chromium, Browser, Page } from 'playwright';

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const NAV_TIMEOUT_MS = 30_000;
const SELECTOR_TIMEOUT_MS = 10_000;

export class BrowserManager {
  private browser: Browser | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  private resetIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.close(), IDLE_TIMEOUT_MS);
  }

  private async ensureBrowser(): Promise<Browser> {
    if (!this.browser || !this.browser.isConnected()) {
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }
    this.resetIdleTimer();
    return this.browser;
  }

  async getPageContent(
    url: string,
    waitForSelector?: string,
    additionalSelectors?: string[],
  ): Promise<string> {
    const browser = await this.ensureBrowser();
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });

    try {
      await page.goto(url, {
        waitUntil: 'networkidle',
        timeout: NAV_TIMEOUT_MS,
      });

      if (waitForSelector) {
        await page
          .waitForSelector(waitForSelector, { timeout: SELECTOR_TIMEOUT_MS })
          .catch(() => {});
      }

      if (additionalSelectors) {
        for (const sel of additionalSelectors) {
          await page
            .waitForSelector(sel, { timeout: SELECTOR_TIMEOUT_MS })
            .catch(() => {});
        }
      }

      return await page.content();
    } finally {
      await page.close();
    }
  }

  async close(): Promise<void> {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.browser) {
      await this.browser.close().catch(() => {});
      this.browser = null;
    }
  }
}
