// Prépare les photos du site : téléchargement des originaux (une seule fois),
// puis conversion en AVIF + WebP en 3 tailles dans public/img/.
// Usage : npm run images
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';

const photos = JSON.parse(await readFile(new URL('./photos.json', import.meta.url), 'utf8'));
const SOURCE = 'img-src';
const SORTIE = 'public/img';
const TAILLES = [400, 800, 1200];
const TAILLES_HERO = [800, 1280, 1920];

await mkdir(SOURCE, { recursive: true });
await mkdir(SORTIE, { recursive: true });

const existe = (f) => access(f).then(() => true, () => false);

for (const p of photos) {
  const original = `${SOURCE}/${p.nom}.jpg`;
  if (!(await existe(original))) {
    const res = await fetch(`https://images.unsplash.com/photo-${p.id}?w=2200&q=85&fm=jpg`);
    if (!res.ok) { console.error(`✗ ${p.nom} : HTTP ${res.status}`); continue; }
    await writeFile(original, Buffer.from(await res.arrayBuffer()));
  }
  // "grand" : tailles habituelles + 1920 px (photo utilisable en plein écran)
  const tailles = p.hero ? TAILLES_HERO : p.grand ? [...TAILLES, 1920] : TAILLES;
  for (const w of tailles) {
    const base = sharp(original).resize({ width: w, withoutEnlargement: true });
    await base.clone().avif({ quality: 50 }).toFile(`${SORTIE}/${p.nom}-${w}.avif`);
    await base.clone().webp({ quality: 72 }).toFile(`${SORTIE}/${p.nom}-${w}.webp`);
  }
  console.log(`✓ ${p.nom}`);
}

// Crédits
const lignes = photos.map((p) => `- \`${p.nom}\` : ${p.auteur}, https://unsplash.com/photos/${p.page}`);
await writeFile(`${SORTIE}/CREDITS.md`, `# Crédits photos\n\nToutes les photos proviennent d'Unsplash (licence Unsplash, usage gratuit).\n\n${lignes.join('\n')}\n`);
