const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../Frontend")));

let clients = [];

// SSE Endpoint untuk Notifikasi Real-time
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  clients.push(res);
  console.log(`Client terhubung ke event stream. Total client: ${clients.length}`);

  req.on("close", () => {
    clients = clients.filter((client) => client !== res);
    console.log(`Client terputus dari event stream. Total client: ${clients.length}`);
  });
});

// READ
app.get("/articles", (req, res) => {
  db.query("SELECT * FROM articles", (err, result) => {
    if (err) {
      console.error("Error GET /articles:", err);
      res.status(500).json(err);
    } else {
      res.json(result);
    }
  });
});

// CREATE
app.post("/articles", (req, res) => {
  const { title, content, writer } = req.body;

  db.query("INSERT INTO articles(title, content, writer) VALUES (?, ?, ?)", [title, content, writer], (err, result) => {
    if (err) {
      console.error("Error POST /articles:", err);
      res.status(500).json(err);
    } else {
      res.json({
        message: "Artikel berhasil ditambah",
      });

      // Broadcast notifikasi ke semua client SSE
      const newArticle = { title, content, writer };
      clients.forEach((client) => {
        client.write(`data: ${JSON.stringify(newArticle)}\n\n`);
      });
    }
  });
});

// UPDATE
app.put("/articles/:id", (req, res) => {
  const id = req.params.id;

  const { title, content, writer } = req.body;

  db.query("UPDATE articles SET title=?, content=?, writer=? WHERE id=?", [title, content, writer, id], (err, result) => {
    if (err) {
      console.error("Error PUT /articles:", err);
      res.status(500).json(err);
    } else {
      res.json({
        message: "Artikel berhasil diupdate",
      });
    }
  });
});

// DELETE
app.delete("/articles/:id", (req, res) => {
  const id = req.params.id;

  db.query("DELETE FROM articles WHERE id=?", [id], (err, result) => {
    if (err) {
      console.error("Error DELETE /articles:", err);
      res.status(500).json(err);
    } else {
      res.json({
        message: "Artikel berhasil dihapus",
      });
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
