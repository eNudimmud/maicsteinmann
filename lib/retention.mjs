export async function purgeExpired(pool, now = new Date()) {
  const settings = await pool.query("SELECT retention_days FROM booking_settings WHERE id = true");
  const days = settings.rows[0]?.retention_days;
  if (!days) return { deleted: 0, waitlist: 0 };
  const cutoff = new Date(now.getTime() - Number(days) * 86_400_000);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const old = await client.query("SELECT id FROM appointments WHERE ends_at < $1", [cutoff]);
    const ids = old.rows.map((row) => row.id);
    if (ids.length) {
      await client.query("DELETE FROM notification_outbox WHERE appointment_id = ANY($1::uuid[])", [ids]);
      await client.query("DELETE FROM appointments WHERE id = ANY($1::uuid[])", [ids]);
    }
    const waiting = await client.query("DELETE FROM waitlist_entries WHERE created_at < $1", [cutoff]);
    await client.query("COMMIT");
    return { deleted: ids.length, waitlist: waiting.rowCount };
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    throw error;
  } finally {
    client.release();
  }
}
