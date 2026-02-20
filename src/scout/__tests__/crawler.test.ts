import { describe, it, expect } from 'vitest';
import { scoutSite } from '../crawler.js';

describe('scoutSite (integration)', () => {
  it('scouts example.com and returns a valid InteractionMap', async () => {
    const map = await scoutSite({ url: 'https://example.com', timeout: 15000 });
    expect(map.version).toBe('1.0');
    expect(map.url).toBe('https://example.com');
    expect(map.pages).toHaveLength(1);
    expect(map.pages[0].title).toBeTruthy();
    expect(map.metadata?.browser).toBe('chromium');
  }, 30000);
});
