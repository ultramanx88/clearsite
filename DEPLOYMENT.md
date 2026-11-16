# Deployment

เอกสารนี้เป็นแนวทาง deploy ขึ้น VPS โดยไม่แก้ไข OneFlow และไม่แตะ Cloudflare หรือ VPS จริงจากโปรเจกต์นี้

## Current production connection

- VPS: `root@srv1771159.hstgr.cloud` (`187.77.158.181`)
- Server directory: `/opt/clearsite`
- Compose project: `clearsite`
- Public domain: `https://รับรื้อถอน.site`
- Nginx domain: `xn--n3cgb9ab4db1a0duk.site`
- Local upstream: `127.0.0.1:18080` -> container port `8080`
- Public ports: Nginx owns `80` and `443`; do not publish the app on either port

Connect and verify without changing state:

```bash
ssh root@srv1771159.hstgr.cloud
cd /opt/clearsite
docker compose ps
curl -fsS http://127.0.0.1:18080/
curl -fsS https://xn--n3cgb9ab4db1a0duk.site/
```

## หลักการแยกจาก OneFlow

- ใช้ container name `clearsite-web`
- ใช้ network name `clearsite-network`
- ใช้ image name `clearsite-web`
- ไม่ mount source code เป็น volume ใน production
- ไม่ใช้ database
- ไม่เปิด port สู่ public หาก reverse proxy เดิมสามารถต่อผ่าน localhost หรือ Docker network ภายในได้
- หากต้อง map port สำหรับ reverse proxy ให้ bind เฉพาะ `127.0.0.1:${CLEARSITE_HOST_PORT}:8080` และตรวจไม่ให้ชนกับ OneFlow

## Build

```bash
npm ci
npm run check
npm run lint
npm run build
npm run docker:build
```

## Deploy แบบ Docker Compose

```bash
cd /opt/clearsite
cp .env.example .env
docker compose up -d --build
docker compose ps
```

Before starting the stack, confirm that `18080` is either unused or already
owned by `clearsite-web`:

```bash
ss -ltnp | grep -E ':18080\b' || true
docker ps --format 'table {{.Names}}\t{{.Ports}}'
```

ถ้า reverse proxy หลักอยู่ container อื่น ให้เชื่อม reverse proxy เข้ากับ `clearsite-network` แล้ว route เฉพาะ host:

- Unicode: `รับรื้อถอน.site`
- Punycode: `xn--n3cgb9ab4db1a0duk.site`
- ที่ตั้งธุรกิจ: `76 37 บางม่วง - บางคูลัด 15 บางใหญ่ อำเภอบางใหญ่ นนทบุรี 11140`
- เบอร์ CTA: `08 7681 3472`

## Rollback

เก็บ image tag ตาม release เช่น:

```bash
docker build -t clearsite-web:2026-07-21 .
```

ถ้าต้อง rollback ให้ปรับ image tag ของ `clearsite-web` กลับไปยังเวอร์ชันก่อนหน้า แล้วรัน:

```bash
docker compose up -d
```

## Reverse proxy cache

- HTML: cache สั้นหรือ `must-revalidate`
- hashed assets ใน `/_astro/`: cache 1 ปีพร้อม `immutable`
- `robots.txt` และ sitemap: cache สั้น

The shared VPS uses Nginx. All HTTPS virtual hosts on this server must use the
same socket protocol options to avoid `protocol options redefined` warnings:

```nginx
listen 443 ssl http2;
listen [::]:443 ssl http2;
```

Proxy only this hostname to `http://127.0.0.1:18080`. Always run `nginx -t`
before `systemctl reload nginx`.

## Security headers

`nginx-default.conf` ของ container ตั้งค่า header พื้นฐานแล้ว ได้แก่:

- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Content-Security-Policy`

เปิด `Strict-Transport-Security` ที่ reverse proxy ชั้นนอกเมื่อ HTTPS ผ่าน Cloudflare Full strict พร้อมแล้ว

## Checklist ก่อนชี้โดเมนจริง

- ยืนยันว่า OneFlow ยังใช้ container, network, port และ volume เดิม
- ยืนยันว่า clearsite route เฉพาะ `รับรื้อถอน.site`
- ใช้ hostname เป็น endpoint หลัก และอัปเดต IPv4 ในเอกสารนี้หาก VPS เปลี่ยน
- ยืนยันว่า `.env` ไม่ถูก commit
- ยืนยันว่า Cloudflare SSL/TLS เป็น Full strict
- ยืนยันว่า firewall ไม่ปิดช่องทาง SSH หรือ Tailscale ที่ใช้จัดการ VPS
