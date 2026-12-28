import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { CardImageFile, FactionCardFolder, normalizeCardKey } from '@/lib/card-images';

export const dynamic = 'force-dynamic';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export async function GET() {
  const cardsRoot = path.join(process.cwd(), 'public', 'cards');
  const folders: Record<string, FactionCardFolder> = {};

  try {
    if (!fs.existsSync(cardsRoot)) {
      return NextResponse.json({ folders });
    }

    const entries = fs.readdirSync(cardsRoot, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

      const folderName = entry.name;
      const folderPath = path.join(cardsRoot, folderName);
      const fileEntries = fs.readdirSync(folderPath, { withFileTypes: true });

      const files: CardImageFile[] = fileEntries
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
  } catch (err) {
    console.error('Failed to scan public/cards directory:', err);
  }

  return NextResponse.json({ folders });
}
