const { pool } = require("../config/db");

// CREATE RIDER
const createRider = async (req, res) => {
  try {
    const { name, phone, vehicleType } = req.body;

    if (!name || !phone || !vehicleType) {
      return res.status(400).json({
        message: "name, phone and vehicleType are required"
      });
    }

    const result = await pool.query(
      `
      INSERT INTO riders (name, phone, vehicle_type)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [name, phone, vehicleType]
    );

    res.status(201).json({
      message: "Rider created",
      rider: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Phone already registered" });
    }
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET ALL RIDERS
const getRiders = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM riders ORDER BY created_at DESC"
    );
    res.json({ riders: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET ONE RIDER
const getRiderById = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM riders WHERE id = $1",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Rider not found" });
    }

    res.json({ rider: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// SET AVAILABILITY (going on / off duty)
const setAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({ message: "isAvailable must be true or false" });
    }

    const result = await pool.query(
      "UPDATE riders SET is_available = $1 WHERE id = $2 RETURNING *",
      [isAvailable, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Rider not found" });
    }

    res.json({ message: "Availability updated", rider: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET A RIDER'S DELIVERIES
const getRiderDeliveries = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT * FROM deliveries
      WHERE rider_id = $1
      ORDER BY created_at DESC
      `,
      [req.params.id]
    );

    res.json({ deliveries: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createRider,
  getRiders,
  getRiderById,
  setAvailability,
  getRiderDeliveries
};