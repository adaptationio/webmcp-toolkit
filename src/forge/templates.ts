// src/forge/templates.ts
import type { FormInteraction, ButtonInteraction, SelectInteraction } from '../types/interaction-map.js';

export interface ToolContract {
  toolName: string;
  description: string;
  code: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description?: string }>;
    required: string[];
  };
}

/** Escape a string for safe interpolation inside a JS single-quoted string literal. */
function escapeJS(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

export function formTemplate(form: FormInteraction, pageUrl: string): ToolContract {
  const properties: Record<string, { type: string; description?: string }> = {};
  const required: string[] = [];

  for (const field of form.fields) {
    properties[field.name] = {
      type: 'string',
      description: field.label ?? field.name,
    };
    if (field.required) required.push(field.name);
  }

  const fieldSetters = form.fields.map(f => {
    const selector = f.ref ? `[data-ref="${escapeJS(f.ref)}"]` : `[name="${escapeJS(f.name)}"]`;
    return `  document.querySelector('${selector}').value = args.${escapeJS(f.name)};`;
  }).join('\n');

  const submitLine = form.submitButton?.ref
    ? `  document.querySelector('[data-ref="${escapeJS(form.submitButton.ref)}"]')?.click();`
    : `  // No submit button ref available`;

  const code = `navigator.modelContext.registerTool('${escapeJS(form.name)}', {
  description: '${escapeJS(form.description)}',
  inputSchema: ${JSON.stringify({ type: 'object', properties, required }, null, 2)},
  handler: async (args) => {
${fieldSetters}
${submitLine}
    return { success: true, page: '${escapeJS(pageUrl)}' };
  }
});`;

  return { toolName: form.name, description: form.description, code, inputSchema: { type: 'object', properties, required } };
}

export function buttonTemplate(button: ButtonInteraction, pageUrl: string): ToolContract {
  const code = `navigator.modelContext.registerTool('click_${escapeJS(button.name)}', {
  description: 'Click: ${escapeJS(button.text)}',
  inputSchema: { type: 'object', properties: {}, required: [] },
  handler: async () => {
    document.querySelector('[data-ref="${escapeJS(button.ref ?? '')}"]')?.click();
    return { success: true, page: '${escapeJS(pageUrl)}' };
  }
});`;

  return {
    toolName: `click_${button.name}`,
    description: `Click: ${button.text}`,
    code,
    inputSchema: { type: 'object', properties: {}, required: [] },
  };
}

export function selectTemplate(select: SelectInteraction, pageUrl: string): ToolContract {
  const code = `navigator.modelContext.registerTool('select_${escapeJS(select.name)}', {
  description: 'Select: ${escapeJS(select.label ?? select.name)}',
  inputSchema: { type: 'object', properties: { value: { type: 'string', description: 'Value to select' } }, required: ['value'] },
  handler: async (args) => {
    const el = document.querySelector('[data-ref="${escapeJS(select.ref ?? '')}"]');
    if (el) el.value = args.value;
    return { success: true, page: '${escapeJS(pageUrl)}' };
  }
});`;

  return {
    toolName: `select_${select.name}`,
    description: `Select: ${select.label ?? select.name}`,
    code,
    inputSchema: { type: 'object', properties: { value: { type: 'string', description: 'Value to select' } }, required: ['value'] },
  };
}
