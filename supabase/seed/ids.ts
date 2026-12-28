/** Stable, readable-from-code ids so the seed gives the same data every time. */
export function uid(name: string): string {
  const part = (salt: number) => {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return ((h ^ (h >>> 13)) >>> 0).toString(16).padStart(8, "0");
  };
  const x = part(1) + part(2) + part(3) + part(4);
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-4${x.slice(13, 16)}-8${x.slice(17, 20)}-${x.slice(20, 32)}`;
}

export const STAND_IN = "Stand-in text";
