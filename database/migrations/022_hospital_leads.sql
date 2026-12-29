CREATE TABLE IF NOT EXISTS hospital_leads (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  hospital_name VARCHAR(150) NOT NULL,
  phone         VARCHAR(30)  NOT NULL,
  doctor_name   VARCHAR(100) NULL,
  status        ENUM('message', 'meeting', 'ready_for_project', 'deal_sign', 'deal_close', 'not_deal', 'hold')
                NOT NULL DEFAULT 'message',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_hospital_leads_status (status),
  KEY idx_hospital_leads_name (hospital_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
