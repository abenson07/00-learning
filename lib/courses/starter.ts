const GITHUB = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/([A-Za-z0-9_.-]+?)(\.git)?\/?$/;

/** The two commands for the starter project, or null when the address is empty or not a plain GitHub one. */
export function cloneCommands(url: string | null): string | null {
  const match = url?.trim().match(GITHUB);
  if (!match || match[1] === "." || match[1] === "..") return null;
  return `git clone ${url!.trim().replace(/\/$/, "")}\ncd ${match[1]}`;
}
