const express = require("express");

const {
  createRider,
  getRiders,
  getRiderById,
  setAvailability,
  getRiderDeliveries
} = require("../controllers/riderController");

const router = express.Router();

router.post("/", createRider);
router.get("/", getRiders);
router.get("/:id", getRiderById);
router.patch("/:id/availability", setAvailability);
router.get("/:id/deliveries", getRiderDeliveries);

module.exports = router;