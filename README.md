# รับรื้อถอน.site

Landing page ภาษาไทยสำหรับธุรกิจรับรื้อถอนบ้าน อาคาร ร้านค้า โกดัง โรงงาน และสิ่งปลูกสร้าง สร้างเป็น static site ด้วย Astro เพื่อให้โหลดเร็ว ดูแลง่าย และ deploy แยกจาก service อื่นบน VPS ได้

## Tech stack

- Astro static site generation
- TypeScript strict
- Tailwind CSS ผ่าน Vite plugin
- ไม่มี React, backend, database หรือ Node.js runtime ใน production
- nginx-unprivileged สำหรับเสิร์ฟ static files ใน Docker

## ติดตั้งและรัน local

```bash
npm install
npm run dev
```

## แก้ข้อมูลธุรกิจ

แก้ข้อมูลหลักทั้งหมดที่ `src/config/site.ts`

- `businessName`
- `phone`
- `lineUrl`
- `lineId`
- `email`
- `serviceArea`
- `address`
- `openingHours`
- analytics verification IDs

ข้อมูลที่ยังเป็นรูปแบบ `[กรอก...]` เช่น LINE, อีเมล และเวลาติดต่อ ต้องเปลี่ยนเป็นข้อมูลจริงก่อน production

## เพิ่มหรือแก้บริการและพื้นที่ให้บริการ

แก้ไฟล์ `src/data/services.ts`

- `services` สำหรับรายการบริการ
- `strengths` สำหรับจุดเด่น
- `workSteps` สำหรับขั้นตอนการทำงาน
- `serviceAreas` สำหรับจังหวัดหรืออำเภอที่ให้บริการจริง
- `faqs` สำหรับคำถามที่พบบ่อยและ FAQPage JSON-LD

## เพิ่มรูปผลงาน

วางรูปที่มีสิทธิ์ใช้งานจริงไว้ใน `public/images/` โดยแนะนำให้ใช้ WebP หรือ AVIF และระบุขนาดภาพจริงใน `src/data/projects.ts`

ห้ามใช้ภาพของบริษัทอื่นหรือภาพที่ไม่มีสิทธิ์ใช้งาน

## ตรวจสอบและ build

```bash
npm run check
npm run lint
npm run build
npm run test
```

## Docker

```bash
npm run docker:build
docker compose up -d
```

ค่า port local สำหรับทดสอบอยู่ใน `.env.example` ค่าเริ่มต้นคือ `127.0.0.1:18080:8080` เพื่อหลีกเลี่ยงการชนกับ service อื่นและไม่เปิด port นี้สู่ public โดยตรง

## SEO review

รันรายงาน SEO จาก GitHub Actions ได้ตามขั้นตอนใน [docs/SEO-AGENT.md](docs/SEO-AGENT.md) รายงานจะตรวจหน้าเว็บที่ build แล้วและเสนอคำแนะนำ โดยไม่แก้ไขหรือเผยแพร่เนื้อหาอัตโนมัติ

## LINE SEO bot

วิธีเชื่อม LINE Official Account กับคำสั่งตรวจ SEO อยู่ใน [docs/LINE-SEO-BOT.md](docs/LINE-SEO-BOT.md)
หลังตั้งค่า Gemini API key บน VPS แล้ว สามารถแชตถาม AI Agent เรื่อง SEO และเว็บไซต์ Clearsite ผ่าน LINE ได้ด้วย

## Domain

โดเมนผู้ใช้: `รับรื้อถอน.site`

Punycode สำหรับ config ที่ต้องใช้ ASCII: `xn--n3cgb9ab4db1a0duk.site`

ตรวจซ้ำได้ด้วย:

```bash
node -e "console.log(new URL('https://รับรื้อถอน.site').hostname)"
```

## สิ่งที่ต้องกรอกก่อน production

- LINE URL และ LINE ID จริง
- อีเมลจริง
- เวลาติดต่อจริง
- Search Console, Bing, GA4 หรือ Cloudflare Analytics IDs หากต้องการเปิดใช้
- ตรวจ Privacy Policy ให้ตรงกับการเก็บข้อมูลจริง
