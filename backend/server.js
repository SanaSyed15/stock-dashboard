const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());

// Health check for Render
app.get("/health", (req, res) => res.send("OK"));

// WebSocket server
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const STOCKS = ["GOOG", "TSLA", "AMZN", "META", "NVDA"];

// Broadcast random prices
function broadcastPrices() {
  STOCKS.forEach((stock) => {
    const price = (Math.random() * (500 - 100) + 100).toFixed(2);
    const message = JSON.stringify({ type: "price", stock, price });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) client.send(message);
    });
  });
}
setInterval(broadcastPrices, 1000);

// Handle subscriptions
wss.on("connection", (ws) => {
  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === "subscribe") {
        ws.send(JSON.stringify({ type: "subscribed", stock: data.stock }));
      }
    } catch (err) {
      console.log("Invalid WS message:", err);
    }
  });
});

// === Serve FRONTEND BUILD ===
const buildPath = path.join(__dirname, "..", "frontend", "build");

app.use(express.static(buildPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(buildPath, "index.html"));
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);
