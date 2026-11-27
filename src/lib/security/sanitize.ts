export const stripTags = (s: string) => s.replace(/<[^>]*>/g, "");
export const jsonLd = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");
