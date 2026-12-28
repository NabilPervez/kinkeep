const NAME = '{NAME}';

/** Puts the name placeholder at the cursor (or over the selection), with sensible spaces. */
export const insertName = (text: string, start: number, end: number): { text: string; cursor: number } => {
    const before = text.slice(0, start);
    const after = text.slice(end);
    const left = before && !/\s$/.test(before) ? `${before} ${NAME}` : before + NAME;
    return { text: left + (/^[\p{L}\p{N}]/u.test(after) ? ' ' : '') + after, cursor: left.length };
};
