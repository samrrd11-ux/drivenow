// ใช้: GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json node scripts/seed-cars.js
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp(); const db = admin.firestore();
const cars = [
 ['Toyota','Camry','Sedan',2023,'Auto','Hybrid',5,1800],['Honda','Civic','Sedan',2023,'Auto','Petrol',5,1500],
 ['Toyota','Corolla Cross','SUV',2023,'Auto','Hybrid',5,1600],['Honda','City','Sedan',2023,'Auto','Petrol',5,1100],
 ['Mazda','3','Hatchback',2022,'Auto','Petrol',5,1300],['BMW','3 Series','Sedan',2023,'Auto','Petrol',5,3200],
 ['Mercedes-Benz','C-Class','Sedan',2023,'Auto','Petrol',5,3500],['Toyota','Fortuner','SUV',2023,'Auto','Diesel',7,2400],
 ['Honda','HR-V','SUV',2023,'Auto','Hybrid',5,1700],['Tesla','Model 3','Sedan',2023,'Auto','Electric',5,3000]];
(async () => { for (const [brand,model,carType,year,transmission,fuelType,seats,pricePerDay] of cars)
  await db.collection('cars').add({ brand,model,carType,year,transmission,fuelType,seats,pricePerDay,
    imageUrl:'', description:`${brand} ${model} สภาพดี พร้อมใช้งาน`, status:'available' });
  console.log('นำเข้ารถ 10 คันแล้ว'); })();
