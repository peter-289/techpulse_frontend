export type CategoryFormValues = { name: string; description: string };

export function normalizeCategoryName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

function containsControlCharacter(value: string) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

export function validateCategory(values: CategoryFormValues, existing: Array<{ id: string; name: string }>, editingId?: string) {
  const errors: Partial<Record<keyof CategoryFormValues, string>> = {};
  const name = normalizeCategoryName(values.name);
  const description = values.description.trim();
  if (!name) errors.name = 'Name is required.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';
  else if (/[<>]/.test(name) || containsControlCharacter(name)) errors.name = 'Name contains unsupported characters.';
  else if (!/^[\p{L}\p{N} &_.,'\\/()-]+$/u.test(name)) errors.name = 'Use letters, numbers, spaces, and & - _ , . \' / ( ).';
  else if (existing.some((item) => item.id !== editingId && item.name.trim().toLowerCase() === name.toLowerCase())) errors.name = 'A category with this name already exists.';
  if (description.length > 500) errors.description = 'Description must be 500 characters or fewer.';
  else if (/[<>]/.test(description) || containsControlCharacter(description)) errors.description = 'Description contains unsupported characters.';
  return { errors, values: { name, description } };
}
