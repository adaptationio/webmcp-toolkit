// src/forge/__tests__/generator.test.ts
import { describe, it, expect } from 'vitest';
import { generateContracts } from '../generator.js';
import type { InteractionMap } from '../../types/interaction-map.js';

const baseMap: InteractionMap = {
  version: '1.0', scoutedAt: '2026-02-20T00:00:00Z', url: 'https://example.com', pages: [],
};

describe('generateContracts', () => {
  it('generates a contract for a form', () => {
    const map: InteractionMap = { ...baseMap, pages: [{
      url: 'https://example.com/signup', title: 'Signup',
      interactions: [{ type: 'form', name: 'signup_form', description: 'Signup', fields: [
        { name: 'email', type: 'email', required: true, label: 'Email' },
      ], submitButton: { text: 'Submit', ref: 'e7' } }],
      navigation: [],
    }] };
    const contracts = generateContracts(map);
    expect(contracts).toHaveLength(1);
    expect(contracts[0].code).toContain('navigator.modelContext.registerTool');
    expect(contracts[0].inputSchema.properties).toHaveProperty('email');
  });

  it('generates a contract for a button', () => {
    const map: InteractionMap = { ...baseMap, pages: [{
      url: 'https://example.com', title: 'Page',
      interactions: [{ type: 'button', name: 'save', description: 'Save', text: 'Save', ref: 'e10' }],
      navigation: [],
    }] };
    const contracts = generateContracts(map);
    expect(contracts).toHaveLength(1);
    expect(contracts[0].code).toContain('registerTool');
  });

  it('generates a contract for a select', () => {
    const map: InteractionMap = { ...baseMap, pages: [{
      url: 'https://example.com', title: 'Page',
      interactions: [{ type: 'select', name: 'country', description: 'Country', label: 'Country', options: ['AU', 'US'], ref: 'e8' }],
      navigation: [],
    }] };
    const contracts = generateContracts(map);
    expect(contracts).toHaveLength(1);
    expect(contracts[0].toolName).toBe('select_country');
  });

  it('returns empty for map with no interactions', () => {
    expect(generateContracts(baseMap)).toHaveLength(0);
  });
});
