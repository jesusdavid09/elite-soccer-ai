-- Store WhatsApp message IDs to avoid processing the same webhook event more than once.
CREATE TABLE IF NOT EXISTS inbound_messages (
  id BIGSERIAL PRIMARY KEY,
  whatsapp_message_id TEXT NOT NULL UNIQUE,
  sender_phone TEXT NOT NULL,
  message_type TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_inbound_messages_received_at
  ON inbound_messages(received_at);
