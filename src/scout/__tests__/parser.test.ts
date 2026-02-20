import { describe, it, expect } from 'vitest';
import { parseSnapshot } from '../parser.js';

describe('parseSnapshot', () => {
  it('extracts textboxes + submit button as a form', () => {
    const snapshot = `- textbox "Email Address" [ref=e5]\n- textbox "Password" [ref=e6]\n- button "Sign Up" [ref=e7]`;
    const result = parseSnapshot(snapshot, 'https://example.com/signup');
    expect(result.interactions).toHaveLength(1);
    expect(result.interactions[0].type).toBe('form');
    if (result.interactions[0].type === 'form') {
      expect(result.interactions[0].fields).toHaveLength(2);
      expect(result.interactions[0].submitButton?.text).toBe('Sign Up');
    }
  });

  it('extracts standalone buttons', () => {
    const snapshot = `- button "Save" [ref=e10]\n- button "Cancel" [ref=e11]`;
    const result = parseSnapshot(snapshot, 'https://example.com');
    const buttons = result.interactions.filter(i => i.type === 'button');
    expect(buttons).toHaveLength(2);
  });

  it('extracts navigation links', () => {
    const snapshot = `- link "Home" [ref=e1]\n- link "About" [ref=e2]`;
    const result = parseSnapshot(snapshot, 'https://example.com');
    expect(result.navigation).toHaveLength(2);
  });

  it('extracts combobox as select', () => {
    const snapshot = `- combobox "Country" [ref=e8]`;
    const result = parseSnapshot(snapshot, 'https://example.com');
    expect(result.interactions.filter(i => i.type === 'select')).toHaveLength(1);
  });

  it('handles empty snapshot', () => {
    const result = parseSnapshot('', 'https://example.com');
    expect(result.interactions).toHaveLength(0);
    expect(result.navigation).toHaveLength(0);
  });
});
