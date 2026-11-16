import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const failures = [];
const warnings = [];
const pages = [];

const text = (html, regex) => html.match(regex)?.[1]?.trim() ?? '';
const count = (html, regex) => html.match(regex)?.length ?? 0;

const decode = (value) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const walk = (dir, files = []) => {
  for (const item of readdirSync(dir)) {
    const full = join(dir, item);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (full.endsWith('.html') && !/\/google[a-z0-9]+\.html$/.test(full)) files.push(full);
  }
  return files;
};

if (!existsSync(dist)) {
  console.error('Missing dist directory. Run npm run build first.');
  process.exit(1);
}

for (const file of walk(dist)) {
  const html = readFileSync(file, 'utf8');
  const path = `/${relative(dist, file).replace(/\/index\.html$/, '/').replace(/index\.html$/, '')}`;
  const title = decode(text(html, /<title>([^<]*)<\/title>/));
  const description = decode(text(html, /<meta name="description" content="([^"]*)"/));
  const canonical = decode(text(html, /<link rel="canonical" href="([^"]*)"/));
  const ogTitle = decode(text(html, /<meta property="og:title" content="([^"]*)"/));
  const ogDescription = decode(text(html, /<meta property="og:description" content="([^"]*)"/));
  const ogUrl = decode(text(html, /<meta property="og:url" content="([^"]*)"/));
  const ogImage = decode(text(html, /<meta property="og:image" content="([^"]*)"/));
  const twitterTitle = decode(text(html, /<meta name="twitter:title" content="([^"]*)"/));
  const twitterDescription = decode(text(html, /<meta name="twitter:description" content="([^"]*)"/));
  const h1 = decode(text(html, /<h1[^>]*>(.*?)<\/h1>/));

  const page = {
    path,
    title,
    description,
    canonical,
    ogTitle,
    ogDescription,
    ogUrl,
    ogImage,
    twitterTitle,
    twitterDescription,
    h1: h1.replace(/<[^>]+>/g, ''),
  };
  pages.push(page);

  if (count(html, /<title>/g) !== 1) failures.push(`${path}: must have exactly one <title>`);
  if (count(html, /<meta name="description"/g) !== 1) failures.push(`${path}: must have exactly one meta description`);
  if (count(html, /<link rel="canonical"/g) !== 1) failures.push(`${path}: must have exactly one canonical`);
  if (!title) failures.push(`${path}: missing title`);
  if (!description) failures.push(`${path}: missing description`);
  if (!canonical) failures.push(`${path}: missing canonical`);
  if (!canonical.startsWith('https://xn--n3cgb9ab4db1a0duk.site/')) failures.push(`${path}: canonical is not punycode production URL`);
  if (canonical.includes('/index.html')) failures.push(`${path}: canonical includes index.html`);
  if (ogTitle !== title) failures.push(`${path}: og:title does not match title`);
  if (twitterTitle !== title) failures.push(`${path}: twitter:title does not match title`);
  if (ogDescription !== description) failures.push(`${path}: og:description does not match description`);
  if (twitterDescription !== description) failures.push(`${path}: twitter:description does not match description`);
  if (ogUrl !== canonical) failures.push(`${path}: og:url does not match canonical`);
  if (!ogImage.startsWith('https://xn--n3cgb9ab4db1a0duk.site/')) failures.push(`${path}: og:image is missing or not absolute`);
  if (title.length < 20) warnings.push(`${path}: title is short (${title.length})`);
  if (title.length > 65) warnings.push(`${path}: title is long (${title.length})`);
  if (description.length < 80) warnings.push(`${path}: description is short (${description.length})`);
  if (description.length > 170) warnings.push(`${path}: description is long (${description.length})`);
  if (title.includes('[กรอก') || description.includes('[กรอก')) failures.push(`${path}: placeholder text in meta`);
}

const groupBy = (key) => {
  const map = new Map();
  for (const page of pages) map.set(page[key], [...(map.get(page[key]) ?? []), page.path]);
  return [...map.entries()].filter(([value, paths]) => value && paths.length > 1);
};

const duplicateTitles = groupBy('title');
const duplicateDescriptions = groupBy('description');
const duplicateCanonicals = groupBy('canonical');

for (const [canonical, paths] of duplicateCanonicals) {
  failures.push(`duplicate canonical ${canonical}: ${paths.join(', ')}`);
}

for (const [title, paths] of duplicateTitles) {
  warnings.push(`duplicate title "${title}": ${paths.slice(0, 8).join(', ')}${paths.length > 8 ? ` +${paths.length - 8}` : ''}`);
}

for (const [description, paths] of duplicateDescriptions) {
  warnings.push(`duplicate description "${description}": ${paths.slice(0, 8).join(', ')}${paths.length > 8 ? ` +${paths.length - 8}` : ''}`);
}

const summary = {
  pages: pages.length,
  failures: failures.length,
  warnings: warnings.length,
  duplicateTitles: duplicateTitles.length,
  duplicateDescriptions: duplicateDescriptions.length,
  duplicateCanonicals: duplicateCanonicals.length,
  titleLength: {
    min: Math.min(...pages.map((page) => page.title.length)),
    max: Math.max(...pages.map((page) => page.title.length)),
  },
  descriptionLength: {
    min: Math.min(...pages.map((page) => page.description.length)),
    max: Math.max(...pages.map((page) => page.description.length)),
  },
};

console.log(JSON.stringify(summary, null, 2));

if (warnings.length) {
  console.log('\nWarnings:');
  for (const warning of warnings.slice(0, 120)) console.log(`- ${warning}`);
  if (warnings.length > 120) console.log(`- ... ${warnings.length - 120} more`);
}

if (failures.length) {
  console.error('\nFailures:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
