import { db, demoMode, functions } from './firebase-config.js';
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js';

const KEYS = {
  cars: 'drivenow_cars',
  bookings: 'drivenow_bookings',
  contacts: 'drivenow_contacts'
};

const seedCars = [
  ['Toyota','Camry','Sedan',2023,'Auto','Hybrid',5,1800],
  ['Honda','Civic','Sedan',2023,'Auto','Petrol',5,1500],
  ['Toyota','Corolla Cross','SUV',2023,'Auto','Hybrid',5,1600],
  ['Honda','City','Sedan',2023,'Auto','Petrol',5,1100],
  ['Mazda','3','Hatchback',2022,'Auto','Petrol',5,1300],
  ['BMW','3 Series','Sedan',2023,'Auto','Petrol',5,3200],
  ['Mercedes-Benz','C-Class','Sedan',2023,'Auto','Petrol',5,3500],
  ['Toyota','Fortuner','SUV',2023,'Auto','Diesel',7,2400],
  ['Honda','HR-V','SUV',2023,'Auto','Hybrid',5,1700],
  ['Tesla','Model 3','Sedan',2023,'Auto','Electric',5,3000]
];

export function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function getDemoCars() {
  let cars = read(KEYS.cars, null);
  if (!Array.isArray(cars)) {
    cars = seedCars.map((v, i) => ({
      id: 'car-' + (i + 1), brand:v[0], model:v[1], carType:v[2], year:v[3],
      transmission:v[4], fuelType:v[5], seats:v[6], pricePerDay:v[7],
      description:`${v[0]} ${v[1]} สภาพดี พร้อมใช้งาน`, imageUrl:'', status:'available'
    }));
    write(KEYS.cars, cars);
  }
  return cars;
}

export async function getCars() {
  if (demoMode) return getDemoCars();
  const snapshot = await getDocs(collection(db, 'cars'));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function getCar(id) {
  if (demoMode) return getDemoCars().find((car) => car.id === id);
  const snapshot = await getDoc(doc(db, 'cars', id));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : undefined;
}

export async function saveCar(id, data) {
  if (demoMode) {
    const cars = getDemoCars();
    const index = cars.findIndex((car) => car.id === id);
    if (index < 0) cars.push({ id: id || 'car-' + Date.now(), ...data });
    else cars[index] = { ...cars[index], ...data };
    write(KEYS.cars, cars);
    return;
  }
  if (id) await updateDoc(doc(db, 'cars', id), data);
  else await addDoc(collection(db, 'cars'), data);
}

export async function deleteCar(id) {
  if (demoMode) {
    write(KEYS.cars, getDemoCars().filter((car) => car.id !== id));
    return;
  }
  await deleteDoc(doc(db, 'cars', id));
}

export async function getBookings(userId) {
  if (demoMode) {
    const bookings = read(KEYS.bookings, []);
    return userId ? bookings.filter((booking) => booking.userId === userId) : bookings;
  }
  const bookingsRef = collection(db, 'bookings');
  const snapshot = await getDocs(userId ? query(bookingsRef, where('userId', '==', userId)) : bookingsRef);
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function createBooking(booking) {
  if (demoMode) {
    const bookings = read(KEYS.bookings, []);
    bookings.push(booking);
    write(KEYS.bookings, bookings);
    return booking;
  }
  return httpsCallable(functions, 'createBooking')({
    carId: booking.carId,
    pickupDate: booking.pickupDate,
    returnDate: booking.returnDate,
    pickupLocation: booking.pickupLocation,
    returnLocation: booking.returnLocation
  }).then((result) => result.data);
}

export async function cancelBooking(bookingId) {
  if (demoMode) {
    const bookings = read(KEYS.bookings, []);
    const booking = bookings.find((item) => item.id === bookingId);
    if (booking) booking.bookingStatus = 'Cancelled';
    write(KEYS.bookings, bookings);
    return;
  }
  await httpsCallable(functions, 'cancelBooking')({ bookingId });
}

export async function setBookingStatus(bookingId, status) {
  if (demoMode) {
    const bookings = read(KEYS.bookings, []);
    const booking = bookings.find((item) => item.id === bookingId);
    if (booking) booking.bookingStatus = status;
    write(KEYS.bookings, bookings);
    return;
  }
  await httpsCallable(functions, 'setBookingStatus')({ bookingId, status });
}

export async function getContacts() {
  if (demoMode) return read(KEYS.contacts, []);
  const snapshot = await getDocs(collection(db, 'contacts'));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function addContact(contact) {
  if (demoMode) {
    const contacts = read(KEYS.contacts, []);
    contacts.push(contact);
    write(KEYS.contacts, contacts);
    return;
  }
  await addDoc(collection(db, 'contacts'), { ...contact, createdAt: serverTimestamp() });
}
