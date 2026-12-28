export interface CardImageFile {
  filename: string;
  baseName: string; // filename without extension
  url: string;
}

export interface FactionCardFolder {
  folderName: string;
  files: CardImageFile[];
}

export interface CardsApiResponse {
  folders: Record<string, FactionCardFolder>;
}

/**
 * Normalizes a faction/army name or card filename for flexible,
 * case-insensitive matching (ignores punctuation differences,
 * curly vs straight apostrophes, extra whitespace, and hyphens).
 */
export function normalizeCardKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function getFactionCardFolderKey(factionName: string, spearheadName: string): string {
  return normalizeCardKey(`${factionName} ${spearheadName}`);
}

export function findFactionCardFolder(
  folders: Record<string, FactionCardFolder>,
  factionName: string,
  spearheadName: string
): FactionCardFolder | null {
  const key = getFactionCardFolderKey(factionName, spearheadName);
  return folders[key] ?? null;
}

export function findCardImageForLabel(
  folder: FactionCardFolder | null,
  label: string
): CardImageFile | null {
  if (!folder) return null;
  const targetKey = normalizeCardKey(label);
  return (
    folder.files.find(f => normalizeCardKey(f.baseName) === targetKey) ??
    folder.files.find(f => normalizeCardKey(f.baseName).includes(targetKey)) ??
    null
  );
}
