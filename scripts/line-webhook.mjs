import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

const port = Number(process.env.PORT || 3000);
const lineSecret = process.env.LINE_CHANNEL_SECRET || '';
const lineAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN || '';
const allowedUserId = process.env.LINE_ALLOWED_USER_ID || '';
const githubToken = process.env.GITHUB_ACTIONS_TOKEN || '';
const githubOwner = process.env.GITHUB_OWNER || 'ultramanx88';
const githubRepo = process.env.GITHUB_REPO || 'clearsite';
const githubWorkflow = process.env.GITHUB_WORKFLOW_FILE || 'seo-review.yml';
const githubRef = process.env.GITHUB_REF || 'main';
const cooldownMs = Number(process.env.SEO_COMMAND_COOLDOWN_MS || 300000);
const lastRuns = new Map();
const handledEvents = new Map();
const maxBodyBytes = 1024 * 1024;

function validSignature(body, receivedSignature) {
  if (!lineSecret || !receivedSignature) return false;
  const expected = createHmac('sha256', lineSecret).update(body).digest();
  let received;
  try {
    received = Buffer.from(receivedSignature, 'base64');
  } catch {
    return false;
  }
  return received.length === expected.length && timingSafeEqual(received, expected);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) throw Object.assign(new Error('Request body too large'), { statusCode: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function sendReply(replyToken, text) {
  if (!lineAccessToken || !replyToken) return;
  const response = await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${lineAccessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: 'text', text: [...text].slice(0, 4500).join('') }],
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`LINE reply failed (${response.status}): ${detail.slice(0, 300)}`);
  }
}

async function startSeoReview() {
  if (!githubToken) throw new Error('GITHUB_ACTIONS_TOKEN is not configured');
  const url = `https://api.github.com/repos/${encodeURIComponent(githubOwner)}/${encodeURIComponent(githubRepo)}/actions/workflows/${encodeURIComponent(githubWorkflow)}/dispatches`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${githubToken}`,
      'x-github-api-version': '2022-11-28',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ ref: githubRef, inputs: { notify_line: 'true' } }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`GitHub dispatch failed (${response.status}): ${detail.slice(0, 300)}`);
  }
}

async function processEvent(event) {
  if (event.type !== 'message' || event.message?.type !== 'text') return;
  const replyToken = event.replyToken;
  const userId = event.source?.userId;
  const command = event.message.text.trim().toLocaleLowerCase();

  if (command === 'id' || command === 'รหัส') {
    await sendReply(replyToken, userId
      ? `LINE user ID ของคุณคือ:\n${userId}\n\nนำค่านี้ไปใส่ใน LINE_ALLOWED_USER_ID บน VPS และ LINE_USER_ID ใน GitHub Secrets`
      : 'ไม่พบ LINE user ID ในข้อความนี้ ลองส่งข้อความส่วนตัวถึง Official Account ครับ');
    return;
  }

  if (command === 'ช่วยเหลือ' || command === 'help') {
    await sendReply(replyToken, 'คำสั่งที่ใช้ได้:\n• ตรวจ SEO — เริ่มตรวจเว็บไซต์และส่งรายงานกลับเมื่อเสร็จ\n• ID — แสดง LINE user ID สำหรับตั้งค่าสิทธิ์');
    return;
  }

  if (!['ตรวจ seo', 'seo', 'ตรวจสอบ seo'].includes(command)) {
    await sendReply(replyToken, 'พิมพ์ “ตรวจ SEO” เพื่อเริ่มตรวจ หรือ “ช่วยเหลือ” เพื่อดูคำสั่ง');
    return;
  }

  if (!userId || !allowedUserId || userId !== allowedUserId) {
    await sendReply(replyToken, 'บัญชีนี้ยังไม่ได้รับอนุญาตให้สั่งงาน พิมพ์ “ID” เพื่อดู LINE user ID สำหรับตั้งค่าสิทธิ์');
    return;
  }

  const lastRun = lastRuns.get(userId) || 0;
  const waitMs = cooldownMs - (Date.now() - lastRun);
  if (waitMs > 0) {
    const waitMinutes = Math.ceil(waitMs / 60000);
    await sendReply(replyToken, `เพิ่งเริ่มตรวจไป รออีกประมาณ ${waitMinutes} นาทีแล้วค่อยสั่งใหม่ครับ`);
    return;
  }

  lastRuns.set(userId, Date.now());
  try {
    await startSeoReview();
    await sendReply(replyToken, 'รับคำสั่งแล้วครับ เริ่มตรวจ SEO ให้แล้ว รายงานจะส่งกลับใน LINE เมื่อเสร็จ');
  } catch (error) {
    lastRuns.delete(userId);
    console.error(error.message);
    await sendReply(replyToken, 'เริ่มงานไม่สำเร็จ ตรวจการตั้งค่า GitHub Actions แล้วลองใหม่ครับ');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }

  if (req.method !== 'POST' || url.pathname !== '/webhook') {
    res.writeHead(404);
    res.end();
    return;
  }

  let rawBody;
  try {
    rawBody = await readBody(req);
  } catch (error) {
    res.writeHead(error.statusCode || 400);
    res.end();
    return;
  }

  if (!validSignature(rawBody, req.headers['x-line-signature'])) {
    res.writeHead(lineSecret ? 401 : 503);
    res.end();
    return;
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }

  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('OK');

  for (const event of payload.events || []) {
    const eventId = event.webhookEventId;
    if (eventId && handledEvents.has(eventId)) continue;
    if (eventId) {
      handledEvents.set(eventId, Date.now());
      setTimeout(() => handledEvents.delete(eventId), 10 * 60 * 1000).unref();
    }
    void processEvent(event).catch((error) => console.error(`LINE event failed: ${error.message}`));
  }
});

server.listen(port, '0.0.0.0', () => console.log(`LINE webhook listening on ${port}`));
