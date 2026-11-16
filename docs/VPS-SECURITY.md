# VPS Security

เอกสารนี้เป็นคู่มือ ไม่ได้รันคำสั่งบน VPS จริง

## ระบบปฏิบัติการ

- เปิด security updates ของ Ubuntu
- อัปเดตแพ็กเกจสม่ำเสมอ
- สำรอง config สำคัญก่อนปรับ firewall หรือ reverse proxy

## SSH

- ใช้ SSH key เท่านั้น
- ปิด password login หลังยืนยันว่า key เข้าเครื่องได้จริง
- ใช้ Tailscale สำหรับ SSH หากมี
- ใช้ Fail2ban เฉพาะกรณีที่ยังเปิด SSH สู่ public

## Firewall

- เปิดเฉพาะ port ที่จำเป็น
- ไม่เปิด database ports สู่ public
- ถ้าจะจำกัด 80/443 เฉพาะ Cloudflare IP ranges ต้องแน่ใจว่ายังมีช่องทางเข้าจัดการ VPS
- ตรวจ Docker firewall behavior เพราะ container port mapping อาจ bypass rule บางรูปแบบได้หากตั้งค่าไม่รอบคอบ

## Docker isolation

- ให้ clearsite ใช้ container, network และ image แยกจาก OneFlow
- หลีกเลี่ยง shared volume ระหว่าง clearsite กับ OneFlow
- ตั้ง CPU และ memory limits สำหรับ static site เช่น `0.25 CPU` และ `128m`
- ใช้ `read_only`, `no-new-privileges` และ `cap_drop` เมื่อทำได้

## Logs และ monitoring

- ตั้ง log rotation ให้ Docker
- ตรวจ reverse proxy logs และ container healthcheck
- เก็บสำรองไฟล์ config ที่ใช้ deploy
- ตรวจ resource usage เพื่อให้ clearsite ไม่แย่ง CPU หรือ memory จาก OneFlow
