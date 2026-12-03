require("dotenv").config();

// require("dotenv").config();

console.log("USER:", process.env.USER_ORDER_SERVICE_URL);
console.log("RESTAURANT:", process.env.RESTAURANT_SERVICE_URL);
console.log("RIDER:", process.env.RIDER_SERVICE_URL);
const express = require("express");
const cors = require("cors");

const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();

app.use(cors());

app.get("/health", (req, res) => {
  res.json({
    service: "api-gateway",
    status: "OK",
  });
});
const PORT = process.env.PORT || 4000;
// User + Auth Service
app.use(
  "/api/auth",
  createProxyMiddleware({
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true,
  }),
);

// Order Service
app.use(
  "/api/orders",
  createProxyMiddleware({
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true,
  }),
);

// Restaurant Service
app.use(
  "/api/restaurants",
  createProxyMiddleware({
    target: process.env.RESTAURANT_SERVICE_URL,
    changeOrigin: true,
  }),
);

// Rider Service
app.use(
  "/api/riders",
  createProxyMiddleware({
    target: process.env.RIDER_SERVICE_URL,
    changeOrigin: true
  })
);

app.use(
  "/api/deliveries",
  createProxyMiddleware({
    target: process.env.RIDER_SERVICE_URL,
    changeOrigin: true
  })
);




app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
