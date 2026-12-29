// Writes public/pt.html, the page search engines and link previews get in Portuguese: index.html with another head.
// Run after changing index.html: node tools/pt.mjs (test/pt.test.mjs fails if you forget)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TITLE = 'Metro de Lisboa em direto, num mapa 3D · Metropolitano';
const SHARE = 'Vê o metro de Lisboa a andar, em direto';
const TEXT = 'Todos os comboios num mapa 3D, em direto, com as próximas chegadas e os avisos da tua linha. Toca num e segue viagem com ele.';
const SWAPS = [
  [/<html lang="en">/, '<html lang="pt-PT">'],
  [/<title>.*?<\/title>/, `<title>${TITLE}</title>`],
  [/(<meta name="description" content=").*?"/, `$1${TEXT}"`],
  [/(<link rel="canonical" href=".*?)"/, '$1pt"'],
  [/(<meta property="og:locale" content=").*?"/, '$1pt_PT"'],
  [/(<meta property="og:locale:alternate" content=").*?"/, '$1en_GB"'],
  [/(<meta property="og:title" content=").*?"/, `$1${SHARE}"`],
  [/(<meta property="og:description" content=").*?"/, `$1${TEXT}"`],
  [/(<meta property="og:url" content=".*?)"/, '$1pt"'],
  [/(<meta property="og:image" content=".*?)share\.jpg"/, '$1share-pt.jpg"'],
  [/(<meta property="og:image:alt" content=").*?"/, '$1O mapa de Lisboa à noite com um comboio amarelo do metro em 3D, e um telemóvel com as próximas paragens"'],
  [/("description":").*?"/, `$1${TEXT}"`],
  [/(<p id="intro">).*?</, `$1${TEXT}<`],
  [/<a id="other".*?<\/a>/, '<a id="other" href="/" hreflang="en" lang="en">English</a>']
];

export function toPortuguese(html) {
  for (const [from, to] of SWAPS) {
    if (!from.test(html)) throw new Error(`not in index.html: ${from}`);
    html = html.replace(from, to);
  }
  return html;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeFileSync('public/pt.html', toPortuguese(readFileSync('public/index.html', 'utf8')));
}
