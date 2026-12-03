const { pool } = require("../config/db");

// allowed status flow
const NEXT_STATUS = {
  ASSIGNED: "PICKED_UP",
  PICKED_UP: "DELIVERED"
};

// GET ALL DELIVERIES
const getDeliveries = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM deliveries ORDER BY created_at DESC"
    );
    res.json({ deliveries: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// UPDATE STATUS: ASSIGNED -> PICKED_UP -> DELIVERED
const updateDeliveryStatus = async (req, res) => {
  const client = await pool.connect();

  try {
    const { status } = req.body;

    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT * FROM deliveries WHERE id = $1 FOR UPDATE",
      [req.params.id]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Delivery not found" });
    }

    const delivery = existing.rows[0];

    if (NEXT_STATUS[delivery.status] !== status) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: `Cannot change status from ${delivery.status} to ${status}`
      });
    }

    const updated = await client.query(
      `
      UPDATE deliveries
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      [status, delivery.id]
    );

    // delivered -> rider becomes free again
    if (status === "DELIVERED") {
      await client.query(
        "UPDATE riders SET is_available = TRUE WHERE id = $1",
        [delivery.rider_id]
      );
    }

    await client.query("COMMIT");

    res.json({ message: "Status updated", delivery: updated.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    res.status(500).json({ message: "Server error" });
  } finally {
    client.release();
  }
};

module.exports = { getDeliveries, updateDeliveryStatus };