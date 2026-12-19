// ใช้: GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json node scripts/set-admin.js admin@example.com
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp();
(async () => {
  const user = await admin.auth().getUserByEmail(process.argv[2]);
  await admin.auth().setCustomUserClaims(user.uid, { admin: true });
  await admin.firestore().doc(`users/${user.uid}`).set({ role: 'admin' }, { merge: true });
  console.log('ตั้งเป็น Admin แล้ว:', user.email, '(ให้ล็อกอินใหม่)');
})();
