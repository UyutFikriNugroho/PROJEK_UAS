const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '3000'
  ? 'http://localhost:3000'
  : (window.location.protocol === 'file:' ? 'http://localhost:3000' : '');
const API = `${API_BASE}/articles`;

const form = document.getElementById("articleForm");
const titleInput = document.getElementById("judul");
const contentInput = document.getElementById("content");
const writerInput = document.getElementById("writer");

const articleList = document.getElementById("list");

// READ
async function displayArticles() {
  const response = await fetch(API);
  const articles = await response.json();

  articleList.innerHTML = "";

  articles.forEach((article) => {
    articleList.innerHTML += `
      <div class="card">

        <h3>${article.title}</h3>

        <small>
          Ditulis oleh: ${article.writer}
        </small>

        <p>${article.content}</p>

        <div class="actions">

          <button onclick="editArticle(${article.id}, '${article.title}', '${article.content}', '${article.writer}')">
            Edit
          </button>

          <button onclick="deleteArticle(${article.id})">
            Hapus
          </button>

        </div>

      </div>
    `;
  });
}

// CREATE
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const articleData = {
    title: titleInput.value,
    content: contentInput.value,
    writer: writerInput.value,
  };

  const response = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(articleData),
  });

  if (response.ok) {
    // Trigger notification
    if ('Notification' in window && Notification.permission === 'granted') {
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          action: 'showNotification',
          title: 'Artikel Baru Ditambahkan! 📝',
          body: `"${articleData.title}" berhasil ditambahkan oleh ${articleData.writer}.`
        });
      } else {
        new Notification('Artikel Baru Ditambahkan! 📝', {
          body: `"${articleData.title}" berhasil ditambahkan oleh ${articleData.writer}.`,
          icon: '../profile/WhatsApp Image 2026-05-30 at 12.44.28.jpeg'
        });
      }
    }
  }

  form.reset();

  displayArticles();
});

// UPDATE
async function editArticle(id, oldTitle, oldContent, oldWriter) {
  const title = prompt("Edit Judul Artikel", oldTitle);

  if (title === null) return;

  const content = prompt("Edit Isi Artikel", oldContent);

  if (content === null) return;

  const writer = prompt("Edit Nama Penulis", oldWriter);

  if (writer === null) return;

  await fetch(`${API}/${id}`, {
    method: "PUT",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      title,
      content,
      writer,
    }),
  });

  displayArticles();
}

// DELETE
async function deleteArticle(id) {
  const confirmDelete = confirm("Yakin ingin menghapus artikel ini?");

  if (!confirmDelete) return;

  await fetch(`${API}/${id}`, {
    method: "DELETE",
  });

  displayArticles();
}

displayArticles();

// Register Service Worker in CMS
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => console.log('CMS Service Worker registered successfully:', reg.scope))
      .catch((err) => console.error('CMS Service Worker registration failed:', err));
  });
}
