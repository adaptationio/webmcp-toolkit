import type {
  Interaction,
  FormField,
  ButtonInteraction,
  SelectInteraction,
  NavigationLink,
  FormInteraction,
} from '../types/interaction-map.js';

export interface ParseResult {
  interactions: Interaction[];
  navigation: NavigationLink[];
}

interface SnapshotElement {
  role: string;
  name: string;
  ref?: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function parseElements(snapshot: string): SnapshotElement[] {
  const elements: SnapshotElement[] = [];
  for (const line of snapshot.split('\n').map(l => l.trim()).filter(Boolean)) {
    const match = line.match(/^-\s+(\w+)\s+"([^"]*)"(?:\s+\[ref=(\w+)\])?/);
    if (match) {
      elements.push({ role: match[1], name: match[2], ref: match[3] });
    }
  }
  return elements;
}

function inferFieldType(label: string): FormField['type'] {
  const lower = label.toLowerCase();
  if (lower.includes('email')) return 'email';
  if (lower.includes('password')) return 'password';
  if (lower.includes('phone') || lower.includes('tel')) return 'tel';
  if (lower.includes('date') || lower.includes('dob') || lower.includes('birth')) return 'date';
  if (lower.includes('url') || lower.includes('website')) return 'url';
  if (lower.includes('number') || lower.includes('age') || lower.includes('amount')) return 'number';
  return 'text';
}

export function parseSnapshot(snapshot: string, _url: string): ParseResult {
  const elements = parseElements(snapshot);
  const interactions: Interaction[] = [];
  const navigation: NavigationLink[] = [];
  const textboxes: SnapshotElement[] = [];

  function flushTextboxesAsForm(submitBtn?: SnapshotElement): void {
    if (textboxes.length === 0) return;

    const fields: FormField[] = textboxes.map(tb => ({
      name: slugify(tb.name),
      type: inferFieldType(tb.name),
      required: true,
      label: tb.name,
      ref: tb.ref,
    }));

    const form: FormInteraction = {
      type: 'form',
      name: slugify(textboxes[0].name + '_form'),
      description: `Form: ${textboxes.map(t => t.name).join(', ')}`,
      fields,
      submitButton: submitBtn
        ? { text: submitBtn.name, ref: submitBtn.ref }
        : undefined,
    };

    interactions.push(form);
    textboxes.length = 0;
  }

  for (const el of elements) {
    if (el.role === 'textbox') {
      textboxes.push(el);
    } else if (el.role === 'button' && textboxes.length > 0) {
      // Button immediately after textboxes -> treat as form submit
      flushTextboxesAsForm(el);
    } else {
      // Flush any pending textboxes as a form without a submit button
      flushTextboxesAsForm();

      if (el.role === 'button') {
        const btn: ButtonInteraction = {
          type: 'button',
          name: slugify(el.name),
          description: `Button: ${el.name}`,
          text: el.name,
          ref: el.ref,
        };
        interactions.push(btn);
      } else if (el.role === 'link') {
        navigation.push({ text: el.name, href: '', type: 'link' });
      } else if (el.role === 'combobox') {
        const sel: SelectInteraction = {
          type: 'select',
          name: slugify(el.name),
          description: `Select: ${el.name}`,
          label: el.name,
          options: [],
          ref: el.ref,
        };
        interactions.push(sel);
      }
    }
  }

  // Flush any trailing textboxes
  flushTextboxesAsForm();

  return { interactions, navigation };
}
