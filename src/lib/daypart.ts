export type Part = 'morning' | 'afternoon' | 'evening' | 'night';
export const partOf = (h = new Date().getHours()): Part => h >= 4 && h < 12 ? 'morning' : h >= 12 && h < 16 ? 'afternoon' : h >= 16 && h < 20 ? 'evening' : 'night';
/** Top colour of the header for each part of the day; the phone's status bar uses the same one. */
export const HEADER_TOP: Record<Part, string> = { morning: '#3f7022', afternoon: '#355e1d', evening: '#2c5119', night: '#1d3a12' };
