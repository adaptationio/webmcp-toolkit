import { describe, it, expect, vi } from 'vitest';
import { ConsolePlugin } from '../console.js';

describe('ConsolePlugin', () => {
  it('has the correct name', () => {
    const plugin = new ConsolePlugin();
    expect(plugin.name).toBe('console');
  });

  it('returns pass when no console errors', async () => {
    const plugin = new ConsolePlugin();
    const mockPage = {
      on: vi.fn(),
      off: vi.fn(),
    } as any;
    const result = await plugin.run(mockPage, { url: 'https://example.com', config: {} });
    expect(result.status).toBe('pass');
    expect(result.findings).toHaveLength(0);
  });

  it('captures console errors as findings', async () => {
    const plugin = new ConsolePlugin();
    let errorCallback: any;
    const mockPage = {
      on: vi.fn((event: string, cb: any) => {
        if (event === 'console') errorCallback = cb;
      }),
      off: vi.fn(),
    } as any;

    const resultPromise = plugin.run(mockPage, { url: 'https://example.com', config: {} });

    // Simulate a console error
    if (errorCallback) {
      errorCallback({ type: () => 'error', text: () => 'Uncaught TypeError: x is not a function' });
    }

    const result = await resultPromise;
    expect(result.status).toBe('fail');
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].severity).toBe('error');
  });

  it('captures page errors as findings', async () => {
    const plugin = new ConsolePlugin();
    let pageErrorCallback: any;
    const mockPage = {
      on: vi.fn((event: string, cb: any) => {
        if (event === 'pageerror') pageErrorCallback = cb;
      }),
      off: vi.fn(),
    } as any;

    const resultPromise = plugin.run(mockPage, { url: 'https://example.com', config: {} });

    // Simulate an uncaught exception
    if (pageErrorCallback) {
      pageErrorCallback(new Error('Unhandled promise rejection'));
    }

    const result = await resultPromise;
    expect(result.status).toBe('fail');
    expect(result.findings).toHaveLength(1);
  });

  it('setup attaches listeners and collect removes them', () => {
    const plugin = new ConsolePlugin();
    const mockPage = {
      on: vi.fn(),
      off: vi.fn(),
    } as any;

    plugin.setup(mockPage);
    expect(mockPage.on).toHaveBeenCalledWith('console', expect.any(Function));
    expect(mockPage.on).toHaveBeenCalledWith('pageerror', expect.any(Function));

    const result = plugin.collect(mockPage);
    expect(result.status).toBe('pass');
    expect(result.findings).toHaveLength(0);
    expect(mockPage.off).toHaveBeenCalledWith('console', expect.any(Function));
    expect(mockPage.off).toHaveBeenCalledWith('pageerror', expect.any(Function));
  });

  it('setup/collect lifecycle captures errors emitted between calls', () => {
    const plugin = new ConsolePlugin();
    let consoleCallback: any;
    let pageErrorCallback: any;
    const mockPage = {
      on: vi.fn((event: string, cb: any) => {
        if (event === 'console') consoleCallback = cb;
        if (event === 'pageerror') pageErrorCallback = cb;
      }),
      off: vi.fn(),
    } as any;

    plugin.setup(mockPage);

    // Simulate errors between setup and collect
    consoleCallback({ type: () => 'error', text: () => 'Test error' });
    pageErrorCallback(new Error('Uncaught test'));

    const result = plugin.collect(mockPage);
    expect(result.status).toBe('fail');
    expect(result.findings).toHaveLength(2);
  });
});
