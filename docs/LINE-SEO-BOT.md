# สั่งตรวจ SEO และรับรายงานผ่าน LINE

เส้นทางการทำงานมีสองแบบ: คุยถามตอบเรื่อง SEO และเว็บไซต์ Clearsite ผ่าน Gemini API โดยตรง หรือสั่ง `ตรวจ SEO` เพื่อเริ่ม GitHub Actions ตรวจเว็บไซต์และส่งรายงานกลับ LINE แยกจาก container เว็บไซต์ บอทจำบริบทแชตล่าสุดไว้ในหน่วยความจำของ container และล้างได้ด้วย `ล้างแชต`; การรีสตาร์ต container จะล้างบริบทนี้

## 1. ตั้งค่า LINE Developers

1. ใช้ LINE Official Account ที่ผูกกับ Messaging API channel แล้ว
2. ใน LINE Developers Console เปิด **Use webhook** และตั้ง URL เป็น
   `https://xn--n3cgb9ab4db1a0duk.site/line/webhook`
3. เก็บค่า **Channel secret** และ **Channel access token** ไว้ในที่ปลอดภัย
4. เพิ่ม Official Account เป็นเพื่อน หลังเปิด webhook service แล้วส่ง `ID` เพื่อดู LINE user ID ของคุณ

LINE webhook ต้องผ่านการตรวจ `x-line-signature` ก่อนประมวลผล บริการนี้ตรวจลายเซ็นด้วย channel secret ทุกครั้ง

## 2. ตั้งค่า GitHub

สร้าง fine-grained personal access token จำกัดเฉพาะ repository `clearsite` และให้สิทธิ์ **Actions: Read and write** เพื่อให้ webhook เริ่ม workflow ได้ เก็บ token ไว้เฉพาะใน `.env` บน VPS

ใน **Settings → Secrets and variables → Actions → Secrets** เพิ่ม:

- `LINE_CHANNEL_ACCESS_TOKEN` — token ของ Messaging API channel
- `LINE_USER_ID` — LINE user ID ที่ได้จากคำสั่ง `ID`

คง `GEMINI_API_KEY` ที่ตั้งไว้เดิม เพื่อให้ workflow เรียก Gemini ได้

## 3. ตั้งค่า VPS

เพิ่มค่าต่อไปนี้ใน `/opt/clearsite/.env` โดยแก้ไฟล์บน VPS โดยตรง ไม่ commit ค่าจริงลง Git ค่า `LINE_ALLOWED_USER_ID` เว้นว่างไว้ชั่วคราวจนกว่าจะได้ user ID:

```dotenv
LINE_CHANNEL_SECRET=ใส่_channel_secret
LINE_CHANNEL_ACCESS_TOKEN=ใส่_channel_access_token
LINE_ALLOWED_USER_ID=
GITHUB_ACTIONS_TOKEN=ใส่_fine_grained_token
GEMINI_API_KEY=ใส่_Gemini_API_key
GEMINI_MODEL=gemini-3.1-flash-lite
```

`GEMINI_API_KEY` บน VPS ใช้สำหรับตอบแชตโดยตรง ส่วน secret ชื่อเดียวกันใน GitHub ใช้แค่ workflow ตรวจ SEO หากยังมี key เดิมอยู่ ให้นำ key เดิมมาใส่ใน `.env`; หากไม่มีแล้ว ให้สร้าง key ใหม่ใน Google AI Studio และเก็บไว้เป็นความลับ

หลัง push โค้ดใหม่ขึ้น GitHub แล้ว บน VPS รัน:

```bash
cd /opt/clearsite
git pull --ff-only
docker compose --profile line-bot up -d --build clearsite-line-bot
cp /opt/clearsite/deploy/nginx-clearsite.conf /etc/nginx/sites-available/clearsite
nginx -t && systemctl reload nginx
```

จาก LINE Developers Console กด **Verify** ที่ Webhook URL หลัง container ทำงานแล้ว จากนั้นเพิ่ม Official Account เป็นเพื่อน ส่ง `ID` แล้วนำ user ID ที่บอทตอบกลับไปใส่ใน `LINE_ALLOWED_USER_ID` บน VPS และ `LINE_USER_ID` ใน GitHub Secrets จากนั้นเริ่ม container ใหม่เพื่อโหลดค่า:

```bash
docker compose --profile line-bot up -d --force-recreate clearsite-line-bot
```

ก่อนสั่ง `ตรวจ SEO` ให้เพิ่ม `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_USER_ID` ใน GitHub repository secrets ตามหัวข้อ GitHub ด้านบนด้วย

## ใช้งาน

- พิมพ์คำถามทั่วไปเกี่ยวกับ SEO หรือเว็บไซต์ Clearsite — ให้ Gemini ตอบใน LINE (จำกัดเฉพาะ LINE user ID ที่อนุญาต)
- `ID` — แสดง LINE user ID สำหรับตั้งค่าสิทธิ์
- `ช่วยเหลือ` — แสดงรายการคำสั่ง
- `ล้างแชต` — ล้างบริบทการคุยที่เก็บไว้ในหน่วยความจำ
- `ตรวจ SEO` — เริ่ม GitHub Actions workflow และส่งรายงานกลับเมื่อเสร็จ

การคุยกับ AI และสั่งตรวจ SEO จำกัดให้ LINE user ID ใน `LINE_ALLOWED_USER_ID` เท่านั้น การแชตใช้ Gemini API key บน VPS ส่วนรายงานส่งกลับเป็นข้อความ LINE และมีลิงก์ไปยัง run เพื่อดาวน์โหลด artifact ฉบับเต็ม
