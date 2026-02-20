// src/forge/generator.ts
import type { InteractionMap } from '../types/interaction-map.js';
import { formTemplate, buttonTemplate, selectTemplate, type ToolContract } from './templates.js';

export type { ToolContract } from './templates.js';

export function generateContracts(map: InteractionMap): ToolContract[] {
  const contracts: ToolContract[] = [];

  for (const page of map.pages) {
    for (const interaction of page.interactions) {
      switch (interaction.type) {
        case 'form':
          contracts.push(formTemplate(interaction, page.url));
          break;
        case 'button':
          contracts.push(buttonTemplate(interaction, page.url));
          break;
        case 'select':
          contracts.push(selectTemplate(interaction, page.url));
          break;
        // 'input' type doesn't get a standalone contract (usually part of a form)
      }
    }
  }

  return contracts;
}
