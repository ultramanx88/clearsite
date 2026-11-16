# Cloudflare Setup

เอกสารนี้เป็นคู่มือ ไม่ได้เรียก Cloudflare API และไม่ได้เปลี่ยนค่าบัญชีจริง

## Domain

- Unicode domain: `รับรื้อถอน.site`
- Punycode: `xn--n3cgb9ab4db1a0duk.site`

ตรวจ punycode ซ้ำก่อนใช้งาน:

```bash
node -e "console.log(new URL('https://รับรื้อถอน.site').hostname)"
```

## ขั้นตอน DNS และ SSL

1. เพิ่มโดเมน IDN เข้า Cloudflare
2. เปลี่ยน nameserver ที่ registrar ไปยัง nameserver ของ Cloudflare
3. เพิ่ม DNS record ชี้ไปยัง VPS ตามโครงสร้างจริง
4. เปิด Proxy สีส้มสำหรับ record ที่รับ traffic เว็บ
5. ตั้ง SSL/TLS เป็น Full strict เมื่อ origin มี certificate ถูกต้อง
6. เปิด Always Use HTTPS
7. เปิด HTTP/3 และ Brotli

## WAF และ Bot protection

ตั้ง WAF rule เพื่อ block path ที่เว็บนี้ไม่ใช้ เช่น:

- `/wp-login.php`
- `/wp-admin`
- `/xmlrpc.php`
- `/.env`
- `/.git`
- `/phpmyadmin`

เปิด Bot protection และพิจารณา Rate limiting สำหรับ path ที่ถูกยิงซ้ำผิดปกติ แม้เว็บไซต์นี้ไม่มี backend ก็ตาม

## Cache Rules

- `/_astro/*`, `/images/*`, `/favicon.svg`, `/og.svg`: cache ยาว
- `/`, `/privacy/`: cache สั้นหรือ revalidate
- `/robots.txt`, `/sitemap-index.xml`, `/sitemap-*.xml`: cache สั้น

## ป้องกันการยิงตรงเข้า origin

ถ้าโครงสร้าง VPS รองรับ ให้จำกัด port 80/443 ให้รับจาก Cloudflare IP ranges เท่านั้น แต่ต้องมีช่องทางจัดการ VPS ที่ปลอดภัยก่อน เช่น Tailscale หรือ SSH key ที่ทดสอบแล้ว

ห้าม hardcode Cloudflare IP ranges ใน repository เพราะอาจเปลี่ยนได้ ให้ดึงรายการล่าสุดจากเอกสาร Cloudflare:

https://www.cloudflare.com/ips/

## Analytics

Cloudflare Web Analytics ถูกปิดไว้เป็นค่าเริ่มต้น ให้เปิดเมื่อมี token จริงและ Privacy Policy ครอบคลุมแล้วเท่านั้น
