const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "confirmaciones.json");
const INVITED_FILE = path.join(__dirname, "invitados.json");

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return [];
  }
}

function saveToJson(filePath, entry) {
  const list = readJson(filePath);
  const idx = list.findIndex((item) => item.nombre.toLowerCase() === entry.nombre.toLowerCase());
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.unshift(entry);
  }
  fs.writeFileSync(filePath, JSON.stringify(list, null, 2), "utf8");
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("No encontrado");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split("?")[0];

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  if (urlPath === "/api/rsvp" && req.method === "GET") {
    sendJson(res, 200, readJson(DATA_FILE));
    return;
  }

  if (urlPath === "/api/rsvp" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data.nombre) return sendJson(res, 400, { error: "Falta el nombre" });
        saveToJson(DATA_FILE, {
          nombre: String(data.nombre).trim(),
          asiste: data.asiste === "No" ? "No" : "Sí",
          fecha: data.fecha || new Date().toLocaleString("es-CO")
        });
        sendJson(res, 200, { ok: true });
      } catch {
        sendJson(res, 400, { error: "JSON inválido" });
      }
    });
    return;
  }

  if (urlPath === "/api/invitados" && req.method === "GET") {
    sendJson(res, 200, readJson(INVITED_FILE));
    return;
  }

  if (urlPath === "/api/invitados" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data.nombre) return sendJson(res, 400, { error: "Falta el nombre" });
        saveToJson(INVITED_FILE, {
          nombre: String(data.nombre).trim(),
          inviteUrl: data.inviteUrl || "",
          waUrl: data.waUrl || "",
          fecha: data.fecha || new Date().toLocaleString("es-CO")
        });
        sendJson(res, 200, { ok: true });
      } catch {
        sendJson(res, 400, { error: "JSON inválido" });
      }
    });
    return;
  }

  if (urlPath === "/admin" || urlPath === "/admin/") {
    serveFile(res, path.join(__dirname, "admin", "index.html"));
    return;
  }

  if (urlPath === "/" || urlPath === "/index.html") {
    serveFile(res, path.join(__dirname, "index.html"));
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("No encontrado");
});

server.listen(PORT, () => {
  console.log(`Servidor de invitaciones corriendo en http://localhost:${PORT}`);
});
