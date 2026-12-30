export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'url'
  | 'image'
  | 'icon'
  | 'number'
  | 'boolean'
  | 'select'
  | 'tags'
  | 'date';

export interface FieldSpec<T> {
  name: Extract<keyof T, string>;
  label: string;
  type: FieldType;
  options?: readonly { value: string; label: string }[];
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  required?: boolean;
  /** Tucked into a collapsed section, for settings rarely worth touching. */
  advanced?: boolean;
  /**
   * Fills a new entry's field from the rest of the draft, until the person
   * types something of their own into it.
   */
  derive?: (draft: Partial<T>) => string;
  /** Show this field's value in the list. */
  column?: boolean;
}

export function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Coerces a form input value back to the type the API expects. */
export function parseFieldValue(type: FieldType, raw: string): unknown {
  // An emptied number box is "no answer yet", not zero.
  if (type === 'number') return raw === '' ? null : Number(raw);
  return raw;
}

/** Renders a stored value into something an input can display. */
export function formatFieldValue(type: FieldType, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (type === 'tags' && Array.isArray(value)) return value.join(', ');
  return String(value);
}

/** Renders a stored value for reading, using a select's label over its key. */
export function displayFieldValue<T>(field: FieldSpec<T>, value: unknown) {
  const text = formatFieldValue(field.type, value);
  return field.options?.find((option) => option.value === text)?.label ?? text;
}

/** "Anime Watchlist!" → "anime-watchlist" */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
