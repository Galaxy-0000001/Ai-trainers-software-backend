CREATE TABLE IF NOT EXISTS admin_notes (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  admin_id    INT UNSIGNED  NOT NULL,
  title       VARCHAR(150)  NOT NULL,
  content     TEXT          NOT NULL,
  note_date   DATE          NOT NULL,
  status      ENUM('pending', 'done') NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_admin_notes_date_status (admin_id, note_date, status),
  CONSTRAINT fk_admin_notes_admin FOREIGN KEY (admin_id)
    REFERENCES admins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
