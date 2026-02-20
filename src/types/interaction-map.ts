export interface FormField {
  name: string;
  type: 'text' | 'email' | 'password' | 'number' | 'date' | 'tel' | 'url' | 'radio' | 'checkbox' | 'select' | 'textarea' | 'file' | 'hidden';
  required: boolean;
  label?: string;
  placeholder?: string;
  options?: string[];
  pattern?: string;
  ref?: string;
}

export interface FormInteraction {
  type: 'form';
  name: string;
  description: string;
  fields: FormField[];
  submitButton?: { text: string; ref?: string };
}

export interface ButtonInteraction {
  type: 'button';
  name: string;
  description: string;
  text: string;
  ref?: string;
}

export interface SelectInteraction {
  type: 'select';
  name: string;
  description: string;
  label?: string;
  options: string[];
  ref?: string;
}

export interface InputInteraction {
  type: 'input';
  name: string;
  description: string;
  inputType: string;
  label?: string;
  ref?: string;
}

export type Interaction = FormInteraction | ButtonInteraction | SelectInteraction | InputInteraction;

export interface NavigationLink {
  text: string;
  href: string;
  type: 'link' | 'button' | 'tab';
}

export interface PageMap {
  url: string;
  title: string;
  interactions: Interaction[];
  navigation: NavigationLink[];
  screenshot?: string;
  accessibilityTree?: string;
}

export interface InteractionMap {
  version: string;
  scoutedAt: string;
  url: string;
  pages: PageMap[];
  metadata?: {
    browser?: string;
    userAgent?: string;
    viewport?: { width: number; height: number };
    duration?: number;
  };
}

export function validateInteractionMap(map: unknown): map is InteractionMap {
  if (!map || typeof map !== 'object') return false;
  const m = map as Record<string, unknown>;
  if (typeof m.version !== 'string') return false;
  if (typeof m.scoutedAt !== 'string') return false;
  if (typeof m.url !== 'string') return false;
  if (!Array.isArray(m.pages)) return false;
  return true;
}
