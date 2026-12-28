export const WORDS_PER_MINUTE = 150;

export function clipSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return words ? Math.round((words / WORDS_PER_MINUTE) * 60 * 10) / 10 : 0;
}
