import { describe, it, expect } from 'vitest';
import { validateInteractionMap, type InteractionMap } from '../interaction-map.js';

describe('InteractionMap schema', () => {
  it('validates a minimal valid Interaction Map', () => {
    const map: InteractionMap = {
      version: '1.0',
      scoutedAt: '2026-02-20T00:00:00Z',
      url: 'https://example.com',
      pages: [],
    };
    expect(validateInteractionMap(map)).toBe(true);
  });

  it('validates a map with a page containing a form', () => {
    const map: InteractionMap = {
      version: '1.0',
      scoutedAt: '2026-02-20T00:00:00Z',
      url: 'https://example.com',
      pages: [
        {
          url: 'https://example.com/signup',
          title: 'Sign Up',
          interactions: [
            {
              type: 'form',
              name: 'signupForm',
              description: 'User signup form',
              fields: [
                { name: 'email', type: 'email', required: true, label: 'Email Address' },
                { name: 'password', type: 'password', required: true, label: 'Password' },
              ],
              submitButton: { text: 'Sign Up', ref: 'e12' },
            },
          ],
          navigation: [{ text: 'Login', href: '/login', type: 'link' }],
        },
      ],
    };
    expect(validateInteractionMap(map)).toBe(true);
  });

  it('rejects a map missing required fields', () => {
    const bad = { url: 'https://example.com' } as unknown as InteractionMap;
    expect(validateInteractionMap(bad)).toBe(false);
  });
});
