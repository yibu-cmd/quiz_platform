-- ========================================
-- 刷题平台数据库初始化
-- ========================================

CREATE DATABASE IF NOT EXISTS quiz_platform
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE quiz_platform;

-- ========================================
-- 1. 用户表
-- ========================================
CREATE TABLE users (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50)  NOT NULL UNIQUE,
  email      VARCHAR(100) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  nickname   VARCHAR(50)  DEFAULT '',
  avatar_url VARCHAR(500) DEFAULT '',
  role       ENUM('user', 'admin') DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB;

-- ========================================
-- 2. 题库节点表（目录树 + 刷题库统一用一张表）
--    type = 'folder' → 目录节点，不可刷题
--    type = 'bank'   → 刷题库，叶子节点
-- ========================================
CREATE TABLE question_nodes (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id  INT UNSIGNED DEFAULT NULL,
  name       VARCHAR(100) NOT NULL,
  path       VARCHAR(1000) NOT NULL DEFAULT '',
  type       ENUM('folder', 'bank') NOT NULL DEFAULT 'folder',
  sort_order INT DEFAULT 0,
  created_by INT UNSIGNED DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES question_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_parent (parent_id),
  INDEX idx_path (path(255)),
  INDEX idx_type (type)
) ENGINE=InnoDB;

-- ========================================
-- 3. 题目表
-- ========================================
CREATE TABLE questions (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  node_id     INT UNSIGNED NOT NULL,
  type        ENUM('single_choice','multi_choice','true_false','fill_blank','short_answer','programming') NOT NULL,
  subject     VARCHAR(50)  DEFAULT '',
  difficulty  ENUM('easy','medium','hard') DEFAULT 'medium',
  content     TEXT         NOT NULL,
  options     JSON         DEFAULT NULL,
  answer      TEXT         NOT NULL,
  explanation TEXT         DEFAULT '',
  tags        JSON         DEFAULT NULL,
  score       INT          DEFAULT 10,
  sort_order  INT          DEFAULT 0,
  status      ENUM('pending','approved','rejected') DEFAULT 'pending',
  created_by  INT UNSIGNED DEFAULT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (node_id) REFERENCES question_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_node (node_id),
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_difficulty (difficulty),
  FULLTEXT idx_content (content)
) ENGINE=InnoDB;

-- ========================================
-- 4. 提交记录表
-- ========================================
CREATE TABLE submissions (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  question_id  INT UNSIGNED NOT NULL,
  language     VARCHAR(20)  NOT NULL DEFAULT 'javascript',
  code         TEXT         NOT NULL,
  result       ENUM('pending','running','accepted','wrong_answer','time_limit_exceeded','memory_limit_exceeded','runtime_error','compile_error') DEFAULT 'pending',
  output       TEXT         DEFAULT NULL,
  expected     TEXT         DEFAULT NULL,
  time_used    INT          DEFAULT NULL,
  memory_used  INT          DEFAULT NULL,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_question (question_id),
  INDEX idx_result (result),
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- ========================================
-- 5. 上传文件记录表
-- ========================================
CREATE TABLE uploads (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  original_name   VARCHAR(500) NOT NULL,
  stored_path     VARCHAR(500) NOT NULL,
  file_type       VARCHAR(50)  DEFAULT '',
  file_size       INT UNSIGNED DEFAULT 0,
  parse_status    ENUM('pending','processing','done','failed') DEFAULT 'pending',
  question_count  INT UNSIGNED DEFAULT 0,
  error_message   TEXT DEFAULT NULL,
  expire_at       DATETIME DEFAULT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_status (parse_status)
) ENGINE=InnoDB;

-- ========================================
-- 插入根节点
-- ========================================
INSERT INTO question_nodes (id, parent_id, name, path, type) VALUES
(1, NULL, '题库根目录', '/1/', 'folder');