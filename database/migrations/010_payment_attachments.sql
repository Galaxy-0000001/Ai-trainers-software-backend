CREATE TABLE payment_attachments (
  payment_id  INT UNSIGNED NOT NULL,
  mime_type   ENUM('image/jpeg', 'image/png', 'image/gif', 'image/webp') NOT NULL,
  image_data  MEDIUMBLOB NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  CONSTRAINT fk_payment_attachments_payment FOREIGN KEY (payment_id)
    REFERENCES payments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;