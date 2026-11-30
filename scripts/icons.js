// Assemble un sprite SVG avec les seules icônes Lucide utilisées sur le site.
// Usage : node scripts/icons.js  →  public/img/icons.svg
import { readFile, writeFile } from 'node:fs/promises';

const ICONES = [
  'phone', 'arrow-right', 'arrow-up-right', 'arrow-left', 'sun', 'moon', 'menu', 'x',
  'chevron-down', 'shield-check', 'star', 'map-pin', 'mail', 'clock', 'triangle-alert',
  'move-horizontal', 'check', 'navigation',
];

const symboles = await Promise.all(ICONES.map(async (nom) => {
  const svg = await readFile(`node_modules/lucide-static/icons/${nom}.svg`, 'utf8');
  const contenu = svg.replace(/<!--.*?-->/s, '').replace(/^[\s\S]*?>/m, '').replace(/<svg[\s\S]*?>/, '').replace('</svg>', '').trim();
  return `  <symbol id="i-${nom}" viewBox="0 0 24 24">${contenu.replace(/\s*\n\s*/g, '')}</symbol>`;
}));

await writeFile('public/img/icons.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n${symboles.join('\n')}\n</svg>\n`);
console.log(`✓ ${ICONES.length} icônes`);
