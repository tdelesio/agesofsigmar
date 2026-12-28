import fs from 'fs';
import path from 'path';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function normalizeCardKey(value) {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const cardsRoot = path.join(process.cwd(), 'public', 'cards');
const outPath = path.join(process.cwd(), 'lib', 'card-manifest.json');
const folders = {};

if (fs.existsSync(cardsRoot)) {
  const entries = fs.readdirSync(cardsRoot, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const folderName = entry.name;
    const folderPath = path.join(cardsRoot, folderName);
    const fileEntries = fs.readdirSync(folderPath, { withFileTypes: true });

    const files = fileEntries
      .filter(file => {
        if (!file.isFile()) return false;
        const ext = path.extname(file.name).toLowerCase();
        return ALLOWED_EXTENSIONS.has(ext);
      })
      .map(file => {
        const ext = path.extname(file.name);
        const baseName = path.basename(file.name, ext);
        const url = `/cards/${encodeURIComponent(folderName)}/${encodeURIComponent(file.name)}`;
        return { filename: file.name, baseName, url };
      })
      .sort((a, b) => a.filename.localeCompare(b.filename));

    const normalizedKey = normalizeCardKey(folderName);
    if (normalizedKey) {
      folders[normalizedKey] = { folderName, files };
    }
  }
}

fs.writeFileSync(outPath, JSON.stringify({ folders }, null, 2) + '\n');
console.log(`Generated ${outPath} with ${Object.keys(folders).length} faction card folder(s).`);
