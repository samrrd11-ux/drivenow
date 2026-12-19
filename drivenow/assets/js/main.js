// สคริปต์กลาง: สลับเมนูตามสถานะล็อกอิน + โหลดรถแนะนำหน้าแรก
import { db } from './firebase-config.js';
import { watchAuth, logout } from './auth.js';
import { collection, query, where, limit, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { demoMode } from './firebase-config.js';

watchAuth((u) => {
  document.getElementById('guest')?.classList.toggle('d-none', !!u);
  document.getElementById('member')?.classList.toggle('d-none', !u);
});
document.getElementById('logoutBtn')?.addEventListener('click', async (e) => { e.preventDefault(); await logout(); location.href = 'index.html'; });

const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const box = document.getElementById('featured');
if (box) {
  if (demoMode) {
    const { getCars } = await import('./store.js');
    const cars = (await getCars()).filter((c) => c.status === 'available').slice(0, 6);
    box.innerHTML = cars.length ? '' : '<p class="text-muted">ยังไม่มีรถในระบบ</p>';
    cars.forEach((c) => box.insertAdjacentHTML('beforeend', carCard(c)));
  } else {
    try {
      const snap = await getDocs(query(collection(db, 'cars'), where('status', '==', 'available'), limit(6)));
      box.innerHTML = snap.empty ? '<p class="text-muted">ยังไม่มีรถในระบบ</p>' : '';
      snap.forEach((d) => box.insertAdjacentHTML('beforeend', carCard({id:d.id,...d.data()})));
    } catch (err) { console.error(err); box.innerHTML = '<p class="text-danger">โหลดข้อมูลรถไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ Firebase</p>'; }
  }
}

function carCard(c) {
  return `<div class="col-md-4"><div class="card card-car h-100">
    <img src="${esc(c.imageUrl || 'assets/images/car.jpg')}" class="card-img-top car-image" alt="${esc(c.brand)} ${esc(c.model)}">
    <div class="card-body"><h5>${esc(c.brand)} ${esc(c.model)}</h5>
    <div class="price">฿${Number(c.pricePerDay).toLocaleString()} / วัน</div>
    <a href="car-details.html?id=${encodeURIComponent(c.id)}" class="btn btn-dn mt-2">ดูรายละเอียด</a></div></div></div>`;
}
