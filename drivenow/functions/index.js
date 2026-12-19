// Cloud Functions: ยืนยันการจอง/คำนวณราคา/อนุมัติ ทำฝั่งเซิร์ฟเวอร์ทั้งหมด
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const ACTIVE = ['Pending', 'Approved']; // สถานะที่ "กินช่วงเวลา" ของรถ
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const days = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 86400000));

// สร้างการจอง: ตรวจวันที่ + ตรวจจองซ้ำใน Transaction + คิดราคาจากราคาในฐานข้อมูล
exports.createBooking = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'กรุณาเข้าสู่ระบบ');
  const { carId, pickupDate, returnDate, pickupLocation, returnLocation } = req.data || {};
  if (!carId || !isDate(pickupDate) || !isDate(returnDate) || !pickupLocation || !returnLocation)
    throw new HttpsError('invalid-argument', 'ข้อมูลไม่ครบถ้วน');
  const today = new Date().toISOString().slice(0, 10);
  if (pickupDate < today || returnDate <= pickupDate)
    throw new HttpsError('invalid-argument', 'ช่วงวันที่ไม่ถูกต้อง');

  const bookingRef = db.collection('bookings').doc();
  const bookingCode = 'DN' + Date.now().toString(36).toUpperCase();
  return db.runTransaction(async (tx) => {
    const car = await tx.get(db.doc(`cars/${carId}`));
    if (!car.exists || car.data().status !== 'available')
      throw new HttpsError('failed-precondition', 'รถคันนี้ไม่พร้อมให้เช่า');
    const q = await tx.get(db.collection('bookings').where('carId', '==', carId)
      .where('bookingStatus', 'in', ACTIVE));
    // ช่วงเวลาซ้อนทับ: เริ่มก่อนที่อีกฝ่ายคืน และคืนหลังที่อีกฝ่ายรับ
    const clash = q.docs.some((d) => pickupDate < d.data().returnDate && returnDate > d.data().pickupDate);
    if (clash) throw new HttpsError('already-exists', 'รถไม่ว่างในช่วงวันที่เลือก');

    const totalDays = days(pickupDate, returnDate);
    const totalPrice = totalDays * car.data().pricePerDay;
    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.set(bookingRef, {
      bookingCode,
      userId: req.auth.uid, carId, pickupDate, returnDate, pickupLocation, returnLocation,
      totalDays, totalPrice, bookingStatus: 'Pending', paymentStatus: 'DemoUnpaid', createdAt: now });
    // บันทึกการชำระเงินแบบ DEMO เท่านั้น (ไม่ใช่เงินจริง)
    tx.set(db.collection('payments').doc(), {
      bookingId: bookingRef.id, userId: req.auth.uid, amount: totalPrice,
      paymentMethod: 'DEMO', paymentStatus: 'DemoUnpaid', createdAt: now });
    return { bookingId: bookingRef.id, bookingCode, totalDays, totalPrice };
  });
});

// Admin: อนุมัติ/ปฏิเสธ/เสร็จสิ้น (ตรวจสิทธิ์จาก Custom Claim)
exports.setBookingStatus = onCall(async (req) => {
  if (req.auth?.token?.admin !== true) throw new HttpsError('permission-denied', 'เฉพาะผู้ดูแลระบบ');
  const { bookingId, status } = req.data || {};
  if (!['Approved', 'Rejected', 'Completed'].includes(status)) throw new HttpsError('invalid-argument', 'สถานะไม่ถูกต้อง');
  await db.doc(`bookings/${bookingId}`).update({ bookingStatus: status });
  return { ok: true };
});

// ผู้ใช้ยกเลิกการจองของตัวเอง (เฉพาะที่ยัง Pending/Approved)
exports.cancelBooking = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'กรุณาเข้าสู่ระบบ');
  const ref = db.doc(`bookings/${req.data?.bookingId}`);
  const s = await ref.get();
  if (!s.exists || s.data().userId !== req.auth.uid) throw new HttpsError('permission-denied', 'ไม่มีสิทธิ์');
  if (!ACTIVE.includes(s.data().bookingStatus)) throw new HttpsError('failed-precondition', 'ยกเลิกไม่ได้');
  await ref.update({ bookingStatus: 'Cancelled' });
  return { ok: true };
});
