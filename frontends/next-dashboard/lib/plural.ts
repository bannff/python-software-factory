/** The noun for a count: singular for exactly one, plural otherwise. */
export const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  count === 1 ? singular : pluralForm;
