-- CryptoSim: Esquema de la base de datos (MySQL 5.7+ / 8.x / MariaDB 10.3+)
-- Define la estructura relacional del simulador para almacenar:
-- 1. Identidad, seguridad y sesiones (usuarios, sesiones, accesos).
-- 2. Estado financiero y de mercado por usuario (cuentas, posiciones, precios_guardados).
-- 3. Registro de actividad y aprendizaje (rondas, operaciones, progreso).
-- Puede ejecutarse automáticamente al iniciar la aplicación o importarse de forma manual en MySQL Workbench / phpMyAdmin.

CREATE DATABASE IF NOT EXISTS cryptosim 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE cryptosim;
-- Almacena las cuentas registradas, los intentos fallidos y el bloqueo temporal por seguridad.
-- Cuentas de usuario. La clave NUNCA se guarda: solo su "hash" (PBKDF2 + sal aleatoria).
CREATE TABLE IF NOT EXISTS usuarios (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre            VARCHAR(100) NOT NULL,
  cedula            VARCHAR(12)  NOT NULL,
  correo            VARCHAR(120) NOT NULL,
  clave_hash        VARCHAR(255) NOT NULL,
  intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0, -- Contador de fallos consecutivos de login
  bloqueado_hasta   DATETIME NULL,                       -- Fecha/hora límite de bloqueo temporal
  ultimo_acceso     DATETIME NULL,                       -- Último inicio de sesión exitoso
  creado_en         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_correo (correo),
  UNIQUE KEY uq_usuarios_cedula (cedula)
) ENGINE=InnoDB;

-- Sesiones abiertas (se guarda el hash del token, no el token).
-- Si se elimina el usuario, sus sesiones se borran en cascada.
CREATE TABLE IF NOT EXISTS sesiones (
  token_hash CHAR(64) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  creada_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_en  DATETIME NOT NULL,
  PRIMARY KEY (token_hash),
  KEY ix_sesiones_usuario (usuario_id),
  CONSTRAINT fk_sesiones_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Registro de accesos: registro, inicios de sesión, intentos fallidos y salidas.
-- Si se borra el usuario, usuario_id pasa a NULL para no perder el registro histórico del evento.
CREATE TABLE IF NOT EXISTS accesos (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id INT UNSIGNED NULL,
  correo     VARCHAR(120) NOT NULL,
  evento     VARCHAR(20)  NOT NULL,          -- registro | login | login_fallido | bloqueo | logout
  ip         VARCHAR(45)  NULL,
  fecha      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_accesos_usuario (usuario_id, fecha),
  CONSTRAINT fk_accesos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Saldo disponible en efectivo dentro del simulador (una cuenta por usuario).
-- DECIMAL(20,2) evita errores de redondeo propios de números flotantes en dinero.
CREATE TABLE IF NOT EXISTS cuentas (
  usuario_id     INT UNSIGNED NOT NULL,
  saldo          DECIMAL(20,2) NOT NULL,
  actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id),
  CONSTRAINT fk_cuentas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Activos que el usuario posee actualmente (posiciones abiertas) y el costo total de adquisición (para calcular la ganancia al vender).
CREATE TABLE IF NOT EXISTS posiciones (
  usuario_id INT UNSIGNED NOT NULL,
  simbolo    VARCHAR(10)  NOT NULL,
  cantidad   INT UNSIGNED NOT NULL,
  costo      DECIMAL(20,2) NOT NULL,         -- cuánto pagó en total por lo que tiene
  PRIMARY KEY (usuario_id, simbolo),
  CONSTRAINT fk_posiciones_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Últimos precios de cada activo para cada usuario (las rondas continúan desde ahí).
CREATE TABLE IF NOT EXISTS precios_guardados (
  usuario_id INT UNSIGNED NOT NULL,
  simbolo    VARCHAR(10)  NOT NULL,
  precio     DECIMAL(24,6) NOT NULL,
  PRIMARY KEY (usuario_id, simbolo),
  CONSTRAINT fk_precios_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Resumen de cada ronda finalizada (duración, patrimonio inicial/final, rendimiento y activo con mayor variación en la ronda).
CREATE TABLE IF NOT EXISTS rondas (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id         INT UNSIGNED NOT NULL,
  duracion           SMALLINT UNSIGNED NOT NULL,        -- Duración configurada en segundos (60 a 300)
  tiempo             DECIMAL(7,1) NOT NULL,             -- Duración real transcurrida en segundos
  patrimonio_inicial DECIMAL(20,2) NOT NULL,
  patrimonio_final   DECIMAL(20,2) NOT NULL,
  ganancia           DECIMAL(20,2) NOT NULL,
  porcentaje         DECIMAL(12,6) NOT NULL,            -- Variación relativa (ej. 0.05 = 5 %)
  mejor_activo       VARCHAR(60) NOT NULL,
  mejor_cambio       DECIMAL(12,6) NOT NULL,
  terminada_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_rondas_usuario (usuario_id, id),
  CONSTRAINT fk_rondas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Cada compra y venta. ronda_id queda vacío mientras la ronda está en marcha y al finalizar se rellena con el ID de la ronda.
CREATE TABLE IF NOT EXISTS operaciones (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id  INT UNSIGNED NOT NULL,
  ronda_id    INT UNSIGNED NULL,
  tick        INT UNSIGNED NOT NULL,                    -- décimas de segundo desde el inicio de la ronda
  tipo        CHAR(1) NOT NULL,                         -- c = compra, v = venta
  simbolo     VARCHAR(10) NOT NULL,
  nombre      VARCHAR(60) NOT NULL,
  tipo_activo VARCHAR(10) NOT NULL,                     -- Cripto | Acción
  cantidad    INT UNSIGNED NOT NULL,
  precio      DECIMAL(24,6) NOT NULL,
  monto       DECIMAL(20,2) NOT NULL,
  ganancia    DECIMAL(20,2) NOT NULL DEFAULT 0,         -- Ganancia o pérdida realizada (en ventas)
  fecha       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_operaciones_usuario (usuario_id, id),
  KEY ix_operaciones_ronda (ronda_id),
  CONSTRAINT fk_operaciones_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_operaciones_ronda FOREIGN KEY (ronda_id) REFERENCES rondas (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Registra el progreso educativo de cada usuario (si ya vio el tour inicial, qué tips ya le aparecieron y qué lecciones completó junto con su puntaje).
CREATE TABLE IF NOT EXISTS progreso (
  usuario_id    INT UNSIGNED NOT NULL,
  clave         VARCHAR(60) NOT NULL,                   -- Identificador: tour | tip:... | leccion:...
  puntaje       TINYINT UNSIGNED NULL,                  -- Calificación de 0 a 100 (aplica a lecciones)
  completado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id, clave),
  CONSTRAINT fk_progreso_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;
