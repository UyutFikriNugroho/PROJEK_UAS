const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '3000'
  ? 'http://localhost:3000'
  : (window.location.protocol === 'file:' ? 'http://localhost:3000' : '');
const API = `${API_BASE}/articles`;
const container = document.getElementById("article-container");
const animatedSections = document.querySelectorAll('.section-animate');

let map;
let mapInitialized = false;

function initMap() {
  if (mapInitialized) return;
  
  // Koordinat Nusawungu, Cilacap
  const latitude = -7.68336;
  const longitude = 109.36619;
  
  map = L.map('map').setView([latitude, longitude], 13);
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  
  const marker = L.marker([latitude, longitude]).addTo(map);
  marker.bindPopup("<b>Uyut Fikri Nugroho</b><br>Nusawungu, Cilacap, Jawa Tengah.").openPopup();
  
  mapInitialized = true;
}

async function getArticles() {
  try {
    const response = await fetch(API);
    const articles = await response.json();

    container.innerHTML = "";

    if (articles.length === 0) {
      container.innerHTML = `<p class="no-articles">Belum ada artikel. Kunjungi CMS untuk menambahkan.</p>`;
      return;
    }

    articles.forEach((article) => {
      container.innerHTML += `
        <div class="card">
            <h2>${article.title}</h2>
            <small>Ditulis oleh ${article.writer}</small>
            <p>${article.content}</p>
        </div>
      `;
    });
  } catch (error) {
    container.innerHTML = `<p class="no-articles">Tidak dapat memuat artikel. Pastikan backend berjalan.</p>`;
    console.error(error);
  }
}

function revealSections() {
  animatedSections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight - 100) {
      section.classList.add('visible');
      // If the map section is revealed and map is not initialized, do it now
      if (section.id === 'map-section' && !mapInitialized) {
        initMap();
      } else if (section.id === 'map-section' && mapInitialized) {
        // Invalidate size to ensure map tiles render correctly
        setTimeout(() => {
          map.invalidateSize();
        }, 300);
      }
    }
  });
}

// Service Worker & Notification Registration
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => {
        console.log('Service Worker registered successfully with scope:', reg.scope);
      })
      .catch((err) => {
        console.error('Service Worker registration failed:', err);
      });
  }
}

function setupNotifications() {
  const notifBtn = document.getElementById('notif-btn');
  if (!notifBtn) return;

  function updateNotifButton(active, text) {
    if (active) {
      notifBtn.classList.add('active');
      notifBtn.innerText = 'Notifikasi Aktif';
      notifBtn.disabled = true;
    } else {
      notifBtn.classList.remove('active');
      notifBtn.innerText = text || 'Aktifkan Notifikasi';
      notifBtn.disabled = false;
    }
  }

  // Initial state check
  if (!('Notification' in window)) {
    updateNotifButton(false, 'Notifikasi Tidak Didukung');
    notifBtn.disabled = true;
    return;
  }

  if (Notification.permission === 'granted') {
    updateNotifButton(true);
  } else if (Notification.permission === 'denied') {
    updateNotifButton(false, 'Notifikasi Ditolak');
  }

  notifBtn.addEventListener('click', async () => {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      updateNotifButton(true);
      
      // Trigger notification using service worker message or fallback
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          action: 'showNotification',
          title: 'Notifikasi Aktif! 🔔',
          body: 'Terima kasih! Anda akan menerima pembaruan artikel terbaru dari Uyut Fikri Nugroho.'
        });
      } else {
        new Notification('Notifikasi Aktif! 🔔', {
          body: 'Terima kasih! Anda akan menerima pembaruan artikel terbaru dari Uyut Fikri Nugroho.',
          icon: './WhatsApp Image 2026-05-30 at 12.44.28.jpeg'
        });
      }
    } else {
      updateNotifButton(false, 'Notifikasi Ditolak');
      alert('Izin notifikasi diblokir. Harap aktifkan kembali di pengaturan browser Anda jika ingin menerima pembaruan.');
    }
  });
}

function listenForNewArticles() {
  const eventSource = new EventSource(`${API_BASE}/events`);

  eventSource.onmessage = (event) => {
    try {
      const article = JSON.parse(event.data);
      console.log("Artikel baru diterima via SSE:", article);

      // Refresh artikel secara otomatis
      getArticles();

      // Kirim notifikasi jika diperbolehkan
      if ('Notification' in window && Notification.permission === 'granted') {
        const title = 'Artikel Baru Ditambahkan! 📝';
        const body = `"${article.title}" berhasil ditambahkan oleh ${article.writer}.`;
        
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            action: 'showNotification',
            title: title,
            body: body
          });
        } else {
          new Notification(title, {
            body: body,
            icon: './WhatsApp Image 2026-05-30 at 12.44.28.jpeg'
          });
        }
      }
    } catch (e) {
      console.error("Gagal mengurai data artikel baru:", e);
    }
  };

  eventSource.onerror = (err) => {
    console.error("Koneksi SSE terputus, mencoba menyambung kembali...", err);
  };
}

let deferredPrompt;

function setupPWAInstall() {
  const installBtn = document.getElementById('pwa-install-btn');
  if (!installBtn) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.style.display = 'inline-flex';
    console.log("'beforeinstallprompt' event fired, PWA install button shown.");
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to install prompt: ${outcome}`);
    deferredPrompt = null;
    installBtn.style.display = 'none';
  });

  window.addEventListener('appinstalled', (evt) => {
    console.log('PWA was successfully installed!');
    installBtn.style.display = 'none';
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Aplikasi Terpasang! 🎉', {
        body: 'Terima kasih telah memasang aplikasi Profil Uyut Fikri Nugroho.',
        icon: './WhatsApp Image 2026-05-30 at 12.44.28.jpeg'
      });
    }
  });
}

window.addEventListener('scroll', revealSections);
window.addEventListener('load', () => {
  revealSections();
  getArticles();
  registerServiceWorker();
  setupNotifications();
  listenForNewArticles();
  setupPWAInstall();
});
