import { NextResponse } from 'next/server';
import cardManifest from '@/lib/card-manifest.json';

export const dynamic = 'force-static';

export async function GET() {
  return NextResponse.json(cardManifest);
}
