require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./rabbitmq/connection");
const startConsumer = require("./rabbitmq/consumer");

const riderRoutes = require("./routes/riderRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ service: "rider-service", status: "OK" });
});

app.use("/api/riders", riderRoutes);
app.use("/api/deliveries", deliveryRoutes);

const PORT = process.env.PORT || 5003;

const startServer = async () => {
  try {
    await connectDB();
    await connectRabbitMQ();
    startConsumer();

    app.listen(PORT, () => {
      console.log(`Rider Service running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Rider Service:", error.message);
    process.exit(1);
  }
};

startServer();