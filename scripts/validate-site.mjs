import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const sourceFiles = [
  'src/pages/index.astro',
  'src/pages/privacy.astro',
  'src/config/site.ts',
  'public/robots.txt',
];

const failures = [];

const read = (path) => readFileSync(join(root, path), 'utf8');

for (const file of sourceFiles) {
  if (!existsSync(join(root, file))) failures.push(`Missing ${file}`);
}

const indexSource = read('src/pages/index.astro');
const headerSource = read('src/components/Header.astro');
const combinedSource = `${indexSource}\n${headerSource}`;
if ((indexSource.match(/<h1/g) || []).length !== 1) failures.push('Home page must contain exactly one h1.');
for (const id of ['services', 'process', 'areas', 'projects', 'faq', 'contact']) {
  if (!indexSource.includes(`id="${id}"`)) failures.push(`Missing section id "${id}".`);
  if (!combinedSource.includes(`#${id}`)) failures.push(`Missing navigation anchor "#${id}".`);
}
if (!indexSource.includes('application/ld+json')) failures.push('Missing JSON-LD structured data.');
if (indexSource.includes('aggregateRating')) failures.push('Do not include aggregateRating without real reviews.');

const config = read('src/config/site.ts');
for (const field of ['domainUnicode', 'domainAscii', 'phone', 'lineUrl', 'email', 'serviceArea']) {
  if (!config.includes(field)) failures.push(`Missing site config field "${field}".`);
}
if (/(\d{1,3}\.){3}\d{1,3}/.test(config)) failures.push('Source config must not contain an origin IP.');

const robots = read('public/robots.txt');
if (!robots.includes('Sitemap: https://รับรื้อถอน.site/sitemap-index.xml')) {
  failures.push('robots.txt sitemap URL is incorrect.');
}
if (!config.includes('kunchit.2511982@gmail.com')) failures.push('Real contact email is missing.');
if (!config.includes('/images/line-qr.jpeg')) failures.push('LINE QR image config is missing.');

if (existsSync(dist)) {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  if (!html.includes('<html lang="th">')) failures.push('Built HTML missing lang="th".');
  if (!html.includes('https://รับรื้อถอน.site/')) failures.push('Built HTML missing canonical domain.');
  if (!html.includes('application/ld+json')) failures.push('Built HTML missing JSON-LD.');
  for (const match of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) {
    const decoded = match[1].replace(/&quot;/g, '"');
    if (decoded.includes('[กรอก')) failures.push('JSON-LD must not include placeholder contact values.');
    JSON.parse(decoded);
  }
  if (!existsSync(join(dist, 'sitemap-index.xml'))) failures.push('Missing generated sitemap-index.xml.');
  if (!existsSync(join(dist, 'robots.txt'))) failures.push('Missing built robots.txt.');

  const files = [];
  const walk = (dir) => {
    for (const item of readdirSync(dir)) {
      const full = join(dir, item);
      if (statSync(full).isDirectory()) walk(full);
      else files.push(full);
    }
  };
  walk(dist);
  for (const file of files.filter((file) => file.endsWith('.html') && !/\/google[a-z0-9]+\.html$/.test(file))) {
    const page = readFileSync(file, 'utf8');
    if ((page.match(/<h1/g) || []).length !== 1) failures.push(`HTML page must contain exactly one h1: ${file}`);
    if (!page.includes('<html lang="th">')) failures.push(`HTML page missing lang th: ${file}`);
    const links = [...page.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    for (const href of links) {
      if (href.startsWith('/') && !href.startsWith('//')) {
        const target = href.split('#')[0];
        if (!target) continue;
        const targetPath = target.endsWith('/') ? join(dist, target, 'index.html') : join(dist, target);
        if (!existsSync(targetPath)) failures.push(`Broken internal link ${href} in ${file}`);
      }
    }
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log('Static site validation passed.');
