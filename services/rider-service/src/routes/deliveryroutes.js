const express = require("express");

const {
  getDeliveries,
  updateDeliveryStatus
} = require("../controllers/deliveryController");

const router = express.Router();

router.get("/", getDeliveries);
router.patch("/:id/status", updateDeliveryStatus);

module.exports = router;