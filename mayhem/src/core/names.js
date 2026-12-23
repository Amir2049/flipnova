/** what somebody typed or sent as a name, safe to put on a card */
export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 10);
