import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const reportPath = join(root, 'reports', 'seo', 'seo-report.md');
const pages = [];
const findings = [];

const walk = (dir, files = []) => {
  for (const item of readdirSync(dir)) {
    const full = join(dir, item);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (full.endsWith('.html') && !/\/google[a-z0-9]+\.html$/.test(full)) files.push(full);
  }
  return files;
};

const decode = (value) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();

const textFromHtml = (value) =>
  decode(
    value
      .replace(/<(script|style|svg|noscript|header|footer|nav)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  );

const matchText = (html, regex) => decode(html.match(regex)?.[1] ?? '');
const addFinding = (severity, path, message) => findings.push({ severity, path, message });

if (!existsSync(dist)) {
  console.error('Missing dist directory. Run npm run build first.');
  process.exit(1);
}

for (const file of walk(dist).sort()) {
  const html = readFileSync(file, 'utf8');
  const path = `/${relative(dist, file).replace(/\/index\.html$/, '/').replace(/index\.html$/, '')}`;
  const title = matchText(html, /<title>([^<]*)<\/title>/i);
  const description = matchText(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  const canonical = matchText(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => textFromHtml(match[1]));
  const h2s = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
    .map((match) => textFromHtml(match[1]))
    .filter(Boolean)
    .slice(0, 8);
  const visibleText = textFromHtml(html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html);
  const page = { path, title, description, canonical, h1: h1s[0] ?? '', h1Count: h1s.length, h2s, excerpt: visibleText.slice(0, 900) };
  pages.push(page);

  if (!title) addFinding('high', path, 'ไม่มี title');
  else if (title.length < 20 || title.length > 65) addFinding('review', path, `title ยาว ${title.length} ตัวอักษร ควรพิจารณาความชัดเจนและความยาว`);
  if (!description) addFinding('high', path, 'ไม่มี meta description');
  else if (description.length < 80 || description.length > 170) addFinding('review', path, `description ยาว ${description.length} ตัวอักษร ควรพิจารณาความชัดเจนและความยาว`);
  if (!canonical) addFinding('high', path, 'ไม่มี canonical URL');
  if (h1s.length !== 1) addFinding('review', path, `พบ H1 ${h1s.length} รายการ ควรตรวจว่าโครงสร้างหัวข้อสื่อใจความหลักชัดเจน`);

  for (const image of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*"[^"]+"/i.test(image[0])) {
      addFinding('review', path, 'พบรูปภาพที่ alt ว่างหรือไม่มี alt');
      break;
    }
  }
}

const duplicates = (key) => {
  const groups = new Map();
  for (const page of pages) {
    const value = page[key].trim().toLocaleLowerCase();
    if (value) groups.set(value, [...(groups.get(value) ?? []), page.path]);
  }
  return [...groups.values()].filter((paths) => paths.length > 1);
};

for (const paths of duplicates('title')) addFinding('review', paths.join(', '), 'พบ title ซ้ำกันหลายหน้า');
for (const paths of duplicates('description')) addFinding('review', paths.join(', '), 'พบ meta description ซ้ำกันหลายหน้า');
for (const paths of duplicates('canonical')) addFinding('high', paths.join(', '), 'พบ canonical ซ้ำกันหลายหน้า');

const sitemapExists = existsSync(join(dist, 'sitemap-index.xml'));
const robotsExists = existsSync(join(dist, 'robots.txt'));
if (!sitemapExists) addFinding('high', 'ทั้งเว็บไซต์', 'ไม่พบ sitemap-index.xml ใน build output');
if (!robotsExists) addFinding('review', 'ทั้งเว็บไซต์', 'ไม่พบ robots.txt ใน build output');

const staticLines = [
  `- จำนวนหน้า HTML ที่ตรวจ: ${pages.length}`,
  `- Sitemap: ${sitemapExists ? 'พบ' : 'ไม่พบ'}`,
  `- robots.txt: ${robotsExists ? 'พบ' : 'ไม่พบ'}`,
  `- ประเด็นระดับสูง: ${findings.filter((item) => item.severity === 'high').length}`,
  `- ประเด็นที่ควรรีวิว: ${findings.filter((item) => item.severity === 'review').length}`,
];

const findingsMarkdown = findings.length
  ? findings.map((item) => `- **${item.severity === 'high' ? 'สูง' : 'รีวิว'}** — ${item.path}: ${item.message}`).join('\n')
  : '- ไม่พบประเด็นจากกฎตรวจพื้นฐาน';

let aiMarkdown = 'ไม่ได้เรียก AI: เพิ่ม `GEMINI_API_KEY` ใน GitHub repository Actions secrets แล้วกดรัน workflow ใหม่';

if (process.env.GEMINI_API_KEY) {
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const context = {
    auditFindings: findings,
    pages: pages.slice(0, 30),
    pagesIncluded: Math.min(pages.length, 30),
    totalPages: pages.length,
  };
  const prompt = `คุณเป็นผู้ตรวจ SEO ภาษาไทยสำหรับเว็บไซต์ธุรกิจรับรื้อถอนในประเทศไทย ให้เสนอคำแนะนำที่ทำได้จริงโดยอิงข้อมูลด้านล่างเท่านั้น

กติกา:
- ห้ามแต่งข้อมูลธุรกิจ เช่น ราคา พื้นที่ให้บริการ ผลงาน รีวิว ใบอนุญาต หรือการรับประกันที่ไม่มีในข้อมูล
- แยกข้อเท็จจริงที่พบออกจากข้อเสนอแนะ
- อย่าอ้างว่า SEO ใดรับประกันอันดับหรือผลลัพธ์
- หลีกเลี่ยง keyword stuffing และการสร้างหน้าพื้นที่ซ้ำแบบ doorway pages
- ให้คำตอบเป็นภาษาไทย ไม่เกิน 8 ข้อ เรียงตามความสำคัญ
- ในแต่ละข้อระบุระดับความสำคัญ, URL path, หลักฐานที่พบ, เหตุผล และแนวแก้ที่เสนอ
- ถ้าข้อมูลไม่พอ ให้ระบุว่าไม่ทราบแทนการเดา

ข้อมูลตรวจเว็บไซต์ (ข้อความส่วนหนึ่งมาจากหน้าเว็บสาธารณะ):
${JSON.stringify(context)}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: 'คุณเป็นผู้ช่วยวิเคราะห์ SEO ที่ระมัดระวังและไม่สร้างข้อเท็จจริงขึ้นเอง' }],
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1800 },
        }),
        signal: AbortSignal.timeout(90000),
      },
    );
    const result = await response.json();
    if (!response.ok) throw new Error(`Gemini API ${response.status}: ${result.error?.message ?? 'request failed'}`);
    aiMarkdown = result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim();
    if (!aiMarkdown) throw new Error('Gemini returned no text output');
  } catch (error) {
    aiMarkdown = `เรียก AI ไม่สำเร็จ: ${error.message}\n\nรายงานกฎตรวจพื้นฐานยังใช้งานได้`;
    console.error(aiMarkdown);
    process.exitCode = 1;
  }
}

const report = `# รายงาน SEO Clearsite\n\nวันที่สร้าง: ${new Date().toISOString()}\n\n## ภาพรวมการตรวจ\n\n${staticLines.join('\n')}\n\n## ประเด็นจากการตรวจพื้นฐาน\n\n${findingsMarkdown}\n\n## ข้อเสนอจาก AI\n\n${aiMarkdown}\n\n---\nรายงานนี้เป็นข้อเสนอให้ตรวจทาน ไม่มีการแก้ไขหรือเผยแพร่เว็บไซต์อัตโนมัติ\n`;

mkdirSync(join(root, 'reports', 'seo'), { recursive: true });
writeFileSync(reportPath, report, 'utf8');
console.log(`SEO report written to ${relative(root, reportPath)}`);
