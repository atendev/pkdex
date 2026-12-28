/** The games wrap text to their own text box. A soft hyphen or a hyphen at a line end joins the word; every other break is a space. */
export const unwrap = (text: string) => text.replace(/\u200B/g, '').replace(/\u00AD\s*/g, '').replace(/(\p{L})-[\n\f]/gu, '$1-').replace(/\s+/g, ' ').trim();
