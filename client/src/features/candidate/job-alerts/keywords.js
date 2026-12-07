/** Stored keywords as the keywords field's value (2026-12-07): the trailing space shows every word as a pill. */
export const toKeywordsValue = (keywords) => (keywords?.trim() ? `${keywords.trim()} ` : '')
