-- OptiCita: esquema MySQL 8 (DB_DRIVER=mysql)
-- Se crea con: npm run db:setup  (crea las tablas y carga los datos de demostracion)

CREATE TABLE IF NOT EXISTS professionals (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  full_name   VARCHAR(80)  NOT NULL,
  title       VARCHAR(60)  NOT NULL DEFAULT 'Optometra',
  specialty   VARCHAR(120) NOT NULL DEFAULT '',
  license     VARCHAR(30)  NOT NULL DEFAULT '',
  color       CHAR(7)      NOT NULL DEFAULT '#0F766E',
  active      TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS professional_schedules (
  professional_id INT     NOT NULL,
  weekday         TINYINT NOT NULL,           -- 0 domingo ... 6 sabado
  start_time      TIME    NOT NULL,
  end_time        TIME    NOT NULL,
  PRIMARY KEY (professional_id, weekday),
  FOREIGN KEY (professional_id) REFERENCES professionals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS professional_blocks (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  professional_id INT         NOT NULL,
  block_date      DATE        NOT NULL,
  start_time      TIME        NOT NULL,
  end_time        TIME        NOT NULL,
  reason          VARCHAR(80) NOT NULL,
  INDEX idx_blocks (professional_id, block_date),
  FOREIGN KEY (professional_id) REFERENCES professionals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS services (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(80)   NOT NULL,
  description  VARCHAR(160)  NOT NULL DEFAULT '',
  duration_min SMALLINT      NOT NULL,
  price        INT UNSIGNED  NOT NULL DEFAULT 0,
  icon         VARCHAR(10)   NOT NULL DEFAULT 'ojo',
  visible      TINYINT(1)    NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS service_professionals (
  service_id      INT NOT NULL,
  professional_id INT NOT NULL,
  PRIMARY KEY (service_id, professional_id),
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  FOREIGN KEY (professional_id) REFERENCES professionals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS accounts (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  email           VARCHAR(120) NOT NULL UNIQUE,
  password_hash   VARCHAR(100) NOT NULL,
  role            ENUM('paciente','profesional','admin') NOT NULL DEFAULT 'paciente',
  full_name       VARCHAR(80)  NOT NULL,
  phone           VARCHAR(10)  NULL,
  document        VARCHAR(10)  NULL,
  professional_id INT          NULL,
  accepts_promos  TINYINT(1)   NOT NULL DEFAULT 0,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (professional_id) REFERENCES professionals(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS appointments (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  patient_id        INT          NULL,          -- NULL = cita telefonica sin cuenta
  patient_name      VARCHAR(80)  NOT NULL,
  patient_phone     VARCHAR(10)  NOT NULL DEFAULT '',
  service_id        INT          NOT NULL,
  professional_id   INT          NOT NULL,
  appt_date         DATE         NOT NULL,
  start_time        TIME         NOT NULL,
  end_time          TIME         NOT NULL,
  reason            VARCHAR(80)  NOT NULL DEFAULT '',
  notes             VARCHAR(300) NOT NULL DEFAULT '',
  status            ENUM('por_confirmar','confirmada','atendida','no_asistio','cancelada') NOT NULL DEFAULT 'confirmada',
  origin            ENUM('en_linea','telefono','presencial') NOT NULL DEFAULT 'en_linea',
  reminder_email    TINYINT(1)   NOT NULL DEFAULT 1,
  reminder_whatsapp TINYINT(1)   NOT NULL DEFAULT 0,
  cancel_reason     VARCHAR(120) NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- La verificacion de cruces (SELECT ... FOR UPDATE) usa este indice
  INDEX idx_agenda (professional_id, appt_date, start_time),
  INDEX idx_patient (patient_id),
  FOREIGN KEY (patient_id) REFERENCES accounts(id),
  FOREIGN KEY (service_id) REFERENCES services(id),
  FOREIGN KEY (professional_id) REFERENCES professionals(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
