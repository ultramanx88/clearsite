# สั่งตรวจ SEO และรับรายงานผ่าน LINE

เส้นทางการทำงานคือ LINE webhook → container `clearsite-line-bot` → GitHub Actions → Gemini API → รายงานกลับเข้า LINE แยกจาก container เว็บไซต์ จำกัดคำสั่งไว้ที่ `ตรวจ SEO`, `ช่วยเหลือ`, และ `ID`; ไม่รองรับคำสั่ง shell ทั่วไป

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
```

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

- `ID` — แสดง LINE user ID สำหรับตั้งค่าสิทธิ์
- `ช่วยเหลือ` — แสดงรายการคำสั่ง
- `ตรวจ SEO` — เริ่ม GitHub Actions workflow และส่งรายงานกลับเมื่อเสร็จ

คำสั่ง SEO จำกัดให้ LINE user ID ใน `LINE_ALLOWED_USER_ID` เท่านั้น ใช้ cooldown ห้านาทีต่อคำสั่ง รายงานส่งกลับเป็นข้อความ LINE และมีลิงก์ไปยัง run เพื่อดาวน์โหลด artifact ฉบับเต็ม
