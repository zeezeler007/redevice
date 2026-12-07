// Shared look for text inputs, selects and textareas.
export const fieldBase =
  'w-full rounded-[var(--radius-field)] border bg-bg text-fg placeholder:text-muted/80 transition ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand ' +
  'disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted'

export const fieldState = (error) => (error ? 'border-danger' : 'border-line hover:border-muted/50')

export const describedBy = (id, { error, helper }) =>
  error ? `${id}-error` : helper ? `${id}-helper` : undefined
