# DriveNow – ระบบเช่ารถออนไลน์
## ตั้งค่า Firebase
1. ตั้งค่า Web App ใน Firebase Console แล้วตรวจว่า config ใน `assets/js/firebase-config.js` ชี้ไปยังโปรเจกต์ของคุณ เปิด Authentication (Email/Password) และ Firestore
2. ติดตั้ง Firebase CLI แล้วเลือกโปรเจกต์: `npm i -g firebase-tools`, `firebase login`, `firebase use <project-id>`
3. Cloud Functions ต้องใช้แพลน Blaze: `cd functions && npm install && cd ..`
4. Deploy Firestore Rules, indexes และ Cloud Functions: `firebase deploy --only firestore,functions`
5. เพิ่มโดเมนที่ใช้จริง (รวม `localhost`/`127.0.0.1` สำหรับทดสอบ) ใน Authentication → Settings → Authorized domains แล้ว deploy หน้าเว็บด้วย `firebase deploy --only hosting`
## นำเข้าข้อมูล / สร้าง Admin (ไม่ฝังรหัสผ่านในโค้ด)
- ดาวน์โหลด Service Account จาก Console เก็บไว้นอก Git/Hosting (`serviceAccount*.json` อยู่ใน ignore rules)
- PowerShell: `$env:GOOGLE_APPLICATION_CREDENTIALS="serviceAccount.json"; node scripts/seed-cars.js`
- สมัครบัญชีผ่านหน้า register.html ก่อน แล้วรัน `node scripts/set-admin.js อีเมล` จากนั้นล็อกอินใหม่
## รันบนเครื่อง / Deploy
- VS Code → คลิกขวา index.html → Open with Live Server
- `firebase deploy --only hosting`

## โหมดทดสอบ
- รัน static server แล้วเปิด `http://127.0.0.1:5500/index.html`
- ค่าเริ่มต้นเชื่อมต่อ Firebase; เปิดโหมดท้องถิ่นโดยตั้ง `demoMode` เป็น `true` ใน `assets/js/firebase-config.js`
- โหมดท้องถิ่นเก็บข้อมูลใน localStorage ของ Browser และไม่ใช่ฐานข้อมูลที่แชร์ระหว่างผู้ใช้
## Firestore: users, cars, bookings, payments, contacts (ตามสเปก; bookings/payments เขียนได้ผ่าน Cloud Functions เท่านั้น)
การรับชำระเงินในเว็บยังเป็น Demo ไม่ได้เชื่อมต่อ payment gateway
