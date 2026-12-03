const { getChannel, QUEUE } = require("./connection");
const { pool } = require("../config/db");

// order.created -> create delivery and assign a free rider
const handleOrderCreated = async (event) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const inserted = await client.query(
      `
      INSERT INTO deliveries (order_id, restaurant_id, delivery_address)
      VALUES ($1, $2, $3)
      ON CONFLICT (order_id) DO NOTHING
      RETURNING id
      `,
      [event.orderId, event.restaurantId, event.deliveryAddress]
    );

    // already processed (duplicate event)
    if (inserted.rows.length === 0) {
      await client.query("COMMIT");
      return;
    }

    const deliveryId = inserted.rows[0].id;

    // lock one free rider; SKIP LOCKED stops two orders grabbing the same rider
    const rider = await client.query(
      `
      SELECT id FROM riders
      WHERE is_available = TRUE
      ORDER BY id
      LIMIT 1
      FOR UPDATE SKIP LOCKED
      `
    );

    if (rider.rows.length > 0) {
      const riderId = rider.rows[0].id;

      await client.query(
        "UPDATE riders SET is_available = FALSE WHERE id = $1",
        [riderId]
      );

      await client.query(
        `
        UPDATE deliveries
        SET rider_id = $1, status = 'ASSIGNED', updated_at = NOW()
        WHERE id = $2
        `,
        [riderId, deliveryId]
      );

      console.log(`Order ${event.orderId} assigned to rider ${riderId}`);
    } else {
      console.log(`Order ${event.orderId} PENDING - no rider available`);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// order.cancelled -> cancel delivery and free the rider
const handleOrderCancelled = async (event) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      UPDATE deliveries
      SET status = 'CANCELLED', updated_at = NOW()
      WHERE order_id = $1
        AND status IN ('PENDING', 'ASSIGNED')
      RETURNING rider_id
      `,
      [event.orderId]
    );

    if (result.rows.length > 0 && result.rows[0].rider_id) {
      await client.query(
        "UPDATE riders SET is_available = TRUE WHERE id = $1",
        [result.rows[0].rider_id]
      );
    }

    await client.query("COMMIT");
    console.log(`Delivery for order ${event.orderId} cancelled`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const startConsumer = () => {
  const channel = getChannel();

  if (!channel) {
    throw new Error("RabbitMQ channel is not ready");
  }

  channel.consume(QUEUE, async (message) => {
    if (!message) return;

    try {
      const event = JSON.parse(message.content.toString());

      console.log("Rider Service received:", event.type, "Order:", event.orderId);

      if (event.type === "order.created") {
        await handleOrderCreated(event);
      } else if (event.type === "order.cancelled") {
        await handleOrderCancelled(event);
      }

      channel.ack(message);
    } catch (error) {
      console.error("Event processing failed:", error.message);
      channel.nack(message, false, false);
    }
  });

  console.log("Rider Service listening for order events");
};

module.exports = startConsumer;