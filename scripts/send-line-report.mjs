import { readFileSync } from 'node:fs';

const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const userId = process.env.LINE_USER_ID;
const owner = process.env.GITHUB_REPOSITORY_OWNER || 'ultramanx88';
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'clearsite';
const runUrl = `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${owner}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;

if (!token || !userId) throw new Error('LINE_CHANNEL_ACCESS_TOKEN and LINE_USER_ID are required');

const report = readFileSync('reports/seo/seo-report.md', 'utf8').trim();
const text = `${report}\n\nดูรายงานฉบับเต็มใน GitHub Actions:\n${runUrl}`;
const characters = [...text];
const maxPerMessage = 4500;
const maxMessages = 5;
const chunks = [];
for (let i = 0; i < characters.length && chunks.length < maxMessages; i += maxPerMessage) {
  chunks.push(characters.slice(i, i + maxPerMessage).join(''));
}
if (characters.length > maxPerMessage * maxMessages) {
  const last = [...chunks.at(-1)];
  const suffix = '\n\nรายงานถูกตัดให้พอดีกับข้อจำกัดข้อความ ดูฉบับเต็มจากลิงก์ด้านบน';
  chunks[chunks.length - 1] = [...last.slice(0, maxPerMessage - [...suffix].length), ...suffix].join('');
}

const response = await fetch('https://api.line.me/v2/bot/message/push', {
  method: 'POST',
  headers: {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    to: userId,
    messages: chunks.map((chunk) => ({ type: 'text', text: chunk })),
  }),
  signal: AbortSignal.timeout(20000),
});

if (!response.ok) {
  const detail = await response.text();
  throw new Error(`LINE report delivery failed (${response.status}): ${detail.slice(0, 500)}`);
}

console.log(`SEO report sent to LINE in ${chunks.length} message(s)`);
