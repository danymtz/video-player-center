const http = require("http");
const fs = require("fs");

const PORT = 3000;

http.createServer((req, res) => {

  // GET progreso
  if (req.method === "GET" && req.url === "/progress") {
    const data = fs.readFileSync("progress.json", "utf-8");
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(data);
  }

  // POST guardar progreso
  if (req.method === "POST" && req.url === "/progress") {
    let body = "";

    req.on("data", chunk => body += chunk);

    req.on("end", () => {
      fs.writeFileSync("progress.json", body);
      res.writeHead(200);
      res.end("OK");
    });

    return;
  }

}).listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});