/* ============================================================
   rfqyy food — script.js (FIXED)
   Perubahan dari versi asli:
   1. Tambah auth redirect check di DOMContentLoaded untuk login page
   2. applyDark() lebih robust — handle darkBtn yang ada di home saja
   3. Tidak ada perubahan logika, semua fitur tetap sama
============================================================ */

'use strict';

/* ============================================================
   STATE
============================================================ */
const state = {
  cart: [],
  selectedPayment: 'DANA',
  countdownTimer: null,
  currentTab: 'makanan',
};

/* ============================================================
   1. AUTH
============================================================ */
function checkAuth() {
  if (localStorage.getItem('rfqyy_login') !== 'true') {
    window.location.href = 'login.html';
  }
}

// FIX: Fungsi login() sebelumnya ada sebagai inline di login.html dalam tag
// <script src="script.js">...</script> — konten itu diabaikan browser!
// Sekarang login() ada di sini saja, dan login.html hanya punya <script src="script.js">.
function login() {
  const userEl = document.getElementById('user');
  const passEl = document.getElementById('pass');
  const errEl  = document.getElementById('errMsg');

  if (!userEl || !passEl) return; // Bukan halaman login

  const user = userEl.value.trim();
  const pass = passEl.value.trim();

  if (!user || !pass) {
    if (errEl) {
      errEl.classList.add('show');
      userEl.focus();
      setTimeout(() => errEl.classList.remove('show'), 3200);
    }
    return;
  }

  const btn = document.querySelector('.btn-login');
  if (btn) {
    btn.textContent = 'Masuk...';
    btn.style.opacity = '0.8';
    btn.disabled = true;
  }

  setTimeout(() => {
    localStorage.setItem('rfqyy_login', 'true');
    localStorage.setItem('rfqyy_user', user);
    window.location.href = 'home.html';
  }, 600);
}

function logout() {
  localStorage.removeItem('rfqyy_login');
  window.location.href = 'login.html';
}

/* ============================================================
   2. DARK MODE
============================================================ */
function initDarkMode() {
  const isDark = localStorage.getItem('rfqyy_dark') === 'true';
  applyDark(isDark);
}

function applyDark(isDark) {
  document.body.classList.toggle('dark', isDark);
  // FIX: darkBtn hanya ada di home.html — pakai optional chaining agar login.html tidak error
  const btn = document.getElementById('darkBtn');
  if (btn) btn.innerHTML = isDark ? '☀️ <span class="label">Mode</span>' : '🌙 <span class="label">Mode</span>';
}

function toggleDark() {
  const isDark = !document.body.classList.contains('dark');
  localStorage.setItem('rfqyy_dark', isDark);
  applyDark(isDark);
  showToast(isDark ? '🌙 Dark mode aktif' : '☀️ Light mode aktif', 'info');
}

/* ============================================================
   3. SIDEBAR (Mobile)
============================================================ */
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  if (!sb) return;
  const isOpen = sb.classList.contains('mobile-open');
  sb.classList.toggle('mobile-open', !isOpen);
  if (ov) ov.classList.toggle('active', !isOpen);
  document.body.style.overflow = !isOpen ? 'hidden' : '';
}

function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('mobile-open');
  document.getElementById('sidebarOverlay')?.classList.remove('active');
  document.body.style.overflow = '';
}

/* ============================================================
   4. TABS
============================================================ */
function showTab(tabId, btn) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));

  const pane = document.getElementById(tabId);
  if (pane) {
    pane.classList.remove('hidden');
    pane.style.animation = 'none';
    requestAnimationFrame(() => { pane.style.animation = ''; });
  }
  if (btn) btn.classList.add('active');

  state.currentTab = tabId;

  const searchEl = document.getElementById('search');
  if (searchEl) {
    searchEl.value = '';
    clearSearchDisplay();
  }

  closeSidebar();
}

/* ============================================================
   5. SEARCH
============================================================ */
function searchMenu() {
  const q = document.getElementById('search').value.toLowerCase().trim();
  const allCards = document.querySelectorAll('.card');

  if (!q) {
    clearSearchDisplay();
    return;
  }

  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('hidden'));
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));

  allCards.forEach(card => {
    const name  = (card.dataset.name || '').toLowerCase();
    const match = name.includes(q);
    card.style.display = match ? '' : 'none';
  });
}

function clearSearchDisplay() {
  document.querySelectorAll('.card').forEach(c => c.style.display = '');
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
  const activePaneEl = document.getElementById(state.currentTab);
  if (activePaneEl) activePaneEl.classList.remove('hidden');
}

/* ============================================================
   6. CART
============================================================ */
function addToCart(name, price, img) {
  const existing = state.cart.find(i => i.name === name);
  if (existing) {
    existing.qty++;
  } else {
    state.cart.push({ name, price, img, qty: 1 });
  }
  renderCart();
  openCart();
  bumpBadge();
  showToast(`✅ ${name} ditambahkan ke keranjang`, 'success');
}

function changeQty(index, delta) {
  if (!state.cart[index]) return;
  state.cart[index].qty += delta;
  if (state.cart[index].qty <= 0) {
    const removed = state.cart.splice(index, 1)[0];
    showToast(`🗑 ${removed.name} dihapus`, 'info');
  }
  renderCart();
  bumpBadge();
}

function clearCart() {
  if (state.cart.length === 0) return;
  state.cart = [];
  renderCart();
  closeCart();
  showToast('🛒 Keranjang dikosongkan', 'info');
}

function clearCartSilent() {
  state.cart = [];
  renderCart();
}

function bumpBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  badge.classList.remove('bump');
  requestAnimationFrame(() => badge.classList.add('bump'));
}

function renderCart() {
  const itemsEl  = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  const badgeEl  = document.getElementById('cartBadge');

  if (!itemsEl) return;

  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  const count = state.cart.reduce((s, i) => s + i.qty, 0);

  if (badgeEl) badgeEl.textContent = count;

  if (state.cart.length === 0) {
    if (footerEl) footerEl.style.display = 'none';
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <div class="emoji">🛒</div>
        <p>Keranjangmu masih kosong.<br>Yuk pilih menu favoritmu!</p>
      </div>`;
    return;
  }

  if (footerEl) footerEl.style.display = '';

  itemsEl.innerHTML = state.cart.map((item, i) => `
    <div class="cart-item">
      <img class="cart-item-img" src="${escHtml(item.img)}" alt="${escHtml(item.name)}" loading="lazy">
      <div class="cart-item-info">
        <div class="cart-item-name">${escHtml(item.name)}</div>
        <div class="cart-item-unit">Rp ${item.price.toLocaleString('id-ID')} / pcs</div>
        <div class="cart-item-price">Rp ${(item.price * item.qty).toLocaleString('id-ID')}</div>
      </div>
      <div class="qty-ctrl">
        <button class="qty-btn" onclick="changeQty(${i}, -1)" aria-label="Kurangi">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${i}, 1)" aria-label="Tambah">+</button>
      </div>
    </div>
  `).join('');

  const subEl   = document.getElementById('cartSubtotal');
  const totalEl = document.getElementById('cartTotal');
  if (subEl)   subEl.textContent   = `Rp ${total.toLocaleString('id-ID')}`;
  if (totalEl) totalEl.textContent = `Rp ${total.toLocaleString('id-ID')}`;
}

function openCart() {
  document.getElementById('cartPanel')?.classList.add('open');
}

function closeCart() {
  document.getElementById('cartPanel')?.classList.remove('open');
}

/* ============================================================
   7. CHECKOUT — ORDER MODAL
============================================================ */
function openCheckout() {
  if (state.cart.length === 0) {
    showToast('⚠️ Keranjang masih kosong!', 'error');
    return;
  }

  closeCart();

  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);

  const summaryEl = document.getElementById('orderSummaryList');
  if (summaryEl) {
    summaryEl.innerHTML = state.cart.map(item => `
      <div class="summary-item">
        <span>${escHtml(item.name)} x${item.qty}</span>
        <span>Rp ${(item.price * item.qty).toLocaleString('id-ID')}</span>
      </div>
    `).join('');
  }

  const modalTotalEl = document.getElementById('modalTotal');
  if (modalTotalEl) modalTotalEl.textContent = `Rp ${total.toLocaleString('id-ID')}`;

  openModal('orderModal');
}

function selectPayment(el, method) {
  document.querySelectorAll('.payment-opt').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  state.selectedPayment = method;
}

function payNow() {
  const nameEl = document.getElementById('buyerName');
  const name   = nameEl?.value.trim();

  if (!name) {
    showToast('⚠️ Masukkan nama pemesan terlebih dahulu!', 'error');
    nameEl?.focus();
    return;
  }

  closeModal('orderModal');

  if (state.selectedPayment === 'QRIS') {
    const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const qrImgEl = document.getElementById('qrImg');
    if (qrImgEl) {
      qrImgEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=rfqyyfood|${encodeURIComponent(name)}|${total}`;
    }
    openModal('qrModal');
    startCountdown(120);
  } else {
    showToast(`🎉 Pesanan ${name} berhasil! Silakan transfer via DANA.`, 'success');
    clearCartSilent();
  }
}

function confirmQR() {
  const name = document.getElementById('buyerName')?.value.trim() || 'Kamu';
  stopCountdown();
  closeModal('qrModal');
  showToast(`🎉 Pembayaran ${name} berhasil dikonfirmasi! Terima kasih 🙏`, 'success');
  clearCartSilent();
}

/* ============================================================
   8. QR COUNTDOWN
============================================================ */
function startCountdown(seconds) {
  const el = document.getElementById('countdown');
  if (!el) return;

  let remaining = seconds;
  el.textContent = remaining;
  el.closest('.qr-countdown')?.classList.remove('urgent');

  stopCountdown();

  state.countdownTimer = setInterval(() => {
    remaining--;
    el.textContent = remaining;

    if (remaining <= 20) {
      el.closest('.qr-countdown')?.classList.add('urgent');
    }

    if (remaining <= 0) {
      stopCountdown();
      closeModal('qrModal');
      showToast('⏰ QR kedaluwarsa. Silakan checkout kembali.', 'error');
    }
  }, 1000);
}

function stopCountdown() {
  if (state.countdownTimer) {
    clearInterval(state.countdownTimer);
    state.countdownTimer = null;
  }
}

/* ============================================================
   9. MODAL HELPERS
============================================================ */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('open');
  document.body.style.overflow = '';
}

// Tutup modal saat klik overlay
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
  if (e.target.classList.contains('qr-modal-overlay')) {
    stopCountdown();
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
});

// Tutup cart saat klik di luar
document.addEventListener('click', (e) => {
  const panel = document.getElementById('cartPanel');
  const btn   = document.querySelector('[onclick="openCart()"]');
  if (panel?.classList.contains('open') &&
      !panel.contains(e.target) &&
      e.target !== btn && !btn?.contains(e.target)) {
    closeCart();
  }
});

/* ============================================================
   10. TOAST NOTIFICATIONS
============================================================ */
function showToast(message, type = 'info') {
  const wrap = document.getElementById('toastWrap');
  if (!wrap) return;

  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  wrap.appendChild(el);

  setTimeout(() => {
    el.style.transition = 'opacity 0.3s, transform 0.3s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

/* ============================================================
   11. RIPPLE EFFECT
============================================================ */
function addRipple(e) {
  const btn    = e.currentTarget;
  const ripple = document.createElement('span');
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top  - size / 2;

  Object.assign(ripple.style, {
    position: 'absolute',
    width: size + 'px',
    height: size + 'px',
    left: x + 'px',
    top: y + 'px',
    background: 'rgba(255,255,255,0.35)',
    borderRadius: '50%',
    transform: 'scale(0)',
    animation: 'rippleAnim 0.55s ease-out',
    pointerEvents: 'none',
  });

  btn.style.position = 'relative';
  btn.style.overflow = 'hidden';
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

(function injectRippleCSS() {
  if (document.getElementById('rippleStyle')) return;
  const s = document.createElement('style');
  s.id = 'rippleStyle';
  s.textContent = `@keyframes rippleAnim { to { transform: scale(3.5); opacity: 0; } }`;
  document.head.appendChild(s);
})();

/* ============================================================
   12. UTILITY
============================================================ */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   13. KEYBOARD SHORTCUTS
============================================================ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal('orderModal');
    closeModal('qrModal');
    closeCart();
    closeSidebar();
    stopCountdown();
  }
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault();
    document.getElementById('search')?.focus();
  }
});

// Enter di input password → login
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const passEl = document.getElementById('pass');
    if (document.activeElement === passEl) login();
  }
});

/* ============================================================
   14. INIT
============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // ── HOME PAGE ──
  if (document.getElementById('cartPanel')) {
    checkAuth();
    initDarkMode();
    renderCart();

    document.querySelectorAll('.add-btn').forEach(btn => {
      btn.addEventListener('click', addRipple);
    });

    const username = localStorage.getItem('rfqyy_user') || 'Pelanggan';
    showToast(`👋 Selamat datang, ${username}!`, 'info');
  }

  // ── LOGIN PAGE ──
  // FIX: Dulu auth redirect ada sebagai inline script di dalam <script src="script.js">
  // yang diabaikan browser. Sekarang dipindahkan ke sini agar berjalan dengan benar.
  if (document.getElementById('user')) {
    // Jika sudah login, langsung ke home
    if (localStorage.getItem('rfqyy_login') === 'true') {
      window.location.href = 'home.html';
    }
    initDarkMode();
  }
});