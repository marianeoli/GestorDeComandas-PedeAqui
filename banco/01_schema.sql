-- ============================================================
-- PedeAqui - Cantina da Rose
-- Script 01: estrutura do banco (MySQL 5.7+ / MariaDB 10.3+, compatível com XAMPP)
-- Baseado no diagrama ER com 7 entidades (PCGDP-8).
-- ============================================================

-- Declara a codificação do arquivo (sem isso, acentos podem ser gravados errado, ex.: "PorÃ§Ãµes")
SET NAMES utf8mb4;

-- Estrutura legada mantida para instalações existentes e tokens de mesa.

-- Mesa: identifica a mesa e o token único do QR Code
CREATE TABLE IF NOT EXISTS mesas (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero    SMALLINT UNSIGNED NOT NULL,
  qr_token  CHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_mesas_numero (numero),
  UNIQUE KEY uq_mesas_qr_token (qr_token)
) ENGINE=InnoDB;

-- Cliente: só o nome (sem login, a mesa é identificada pelo QR Code)
CREATE TABLE IF NOT EXISTS clientes (
  id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome  VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- Funcionário: acessa o painel. Guarda o HASH da senha (password_hash do PHP), nunca a senha em texto
CREATE TABLE IF NOT EXISTS funcionarios (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome        VARCHAR(100) NOT NULL,
  login       VARCHAR(50)  NOT NULL,
  senha_hash  VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_funcionarios_login (login)
) ENGINE=InnoDB;

-- Categoria: agrupa os produtos (Lanches, Bebidas...). "ordem" define a posição nas abas
CREATE TABLE IF NOT EXISTS categorias (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome   VARCHAR(50) NOT NULL,
  ordem  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_nome (nome)
) ENGINE=InnoDB;

-- Produto: item do cardápio.
-- "opcoes" guarda as personalizações oferecidas em JSON, ex.:
--   [{"nome":"Bacon extra","adicional":4.00},{"nome":"Queijo duplo","adicional":3.00}]
CREATE TABLE IF NOT EXISTS produtos (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  categoria_id  INT UNSIGNED NOT NULL,
  nome          VARCHAR(100) NOT NULL,
  descricao     VARCHAR(255) NULL,
  preco         DECIMAL(10,2) NOT NULL,
  foto          VARCHAR(255) NULL,
  disponivel    TINYINT(1) NOT NULL DEFAULT 1,
  opcoes        JSON NULL,
  PRIMARY KEY (id),
  KEY idx_produtos_categoria (categoria_id),
  CONSTRAINT fk_produtos_categoria FOREIGN KEY (categoria_id)
    REFERENCES categorias (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_produtos_preco CHECK (preco >= 0)
) ENGINE=InnoDB;

-- Pedido: comanda de uma mesa, com ciclo de status.
-- origem: 'cliente' (pelo QR Code) ou 'funcionario' (fluxo assistido).
-- funcionario_id: quem atualizou o pedido / fez o pedido pelo cliente (pode ser nulo).
CREATE TABLE IF NOT EXISTS pedidos (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  mesa_id         INT UNSIGNED NOT NULL,
  cliente_id      INT UNSIGNED NULL,
  funcionario_id  INT UNSIGNED NULL,
  status          ENUM('recebido','em_preparo','pronto','entregue','encerrado','cancelado')
                  NOT NULL DEFAULT 'recebido',
  observacao      VARCHAR(255) NULL,
  origem          ENUM('cliente','funcionario') NOT NULL DEFAULT 'cliente',
  criado_em       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pedidos_mesa (mesa_id),
  KEY idx_pedidos_status_criado (status, criado_em),
  CONSTRAINT fk_pedidos_mesa FOREIGN KEY (mesa_id)
    REFERENCES mesas (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id)
    REFERENCES clientes (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_pedidos_funcionario FOREIGN KEY (funcionario_id)
    REFERENCES funcionarios (id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- Item do pedido: guarda o preço no momento do pedido (preco_unitario),
-- assim mudar o preço do produto depois não altera pedidos antigos.
-- personalizacao: opções escolhidas em JSON, ex.: ["Bacon extra"]
CREATE TABLE IF NOT EXISTS itens_pedido (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pedido_id        INT UNSIGNED NOT NULL,
  produto_id       INT UNSIGNED NOT NULL,
  quantidade       SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  preco_unitario   DECIMAL(10,2) NOT NULL,
  personalizacao   JSON NULL,
  observacao       VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_itens_pedido (pedido_id),
  KEY idx_itens_produto (produto_id),
  CONSTRAINT fk_itens_pedido FOREIGN KEY (pedido_id)
    REFERENCES pedidos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_itens_produto FOREIGN KEY (produto_id)
    REFERENCES produtos (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_itens_quantidade CHECK (quantidade >= 1),
  CONSTRAINT ck_itens_preco CHECK (preco_unitario >= 0)
) ENGINE=InnoDB;

-- Estrutura do sistema completo. Valores monetários em centavos.
CREATE TABLE IF NOT EXISTS users (
 id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(200) NOT NULL, email VARCHAR(200) NOT NULL UNIQUE,
 password VARCHAR(255) NOT NULL, role ENUM('admin','staff') NOT NULL, active TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS settings (
 id INT PRIMARY KEY, name VARCHAR(200) NOT NULL, logo VARCHAR(2000) NOT NULL, service INT NOT NULL DEFAULT 1000, methods JSON NOT NULL, prep_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15, delivery_config JSON
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS categories (
 id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(200) NOT NULL UNIQUE, position INT NOT NULL DEFAULT 0, active TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS products (
 id INT PRIMARY KEY AUTO_INCREMENT, category INT NOT NULL, name VARCHAR(200) NOT NULL, description TEXT NOT NULL,
 price INT NOT NULL, image VARCHAR(2000) NOT NULL, extras JSON NOT NULL, position INT NOT NULL DEFAULT 0, active TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY(category) REFERENCES categories(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS orders (
 id INT PRIMARY KEY AUTO_INCREMENT, code VARCHAR(40) NOT NULL UNIQUE, customer VARCHAR(200) NOT NULL,
 table_name VARCHAR(32) NOT NULL, people INT NOT NULL, note TEXT NOT NULL, status ENUM('ABERTA','PAGA','CANCELADA') NOT NULL DEFAULT 'ABERTA',
 opened VARCHAR(32) NOT NULL, ended VARCHAR(32), history_archived_at VARCHAR(32),
 delivery JSON, delivery_key CHAR(48) CHARACTER SET ascii COLLATE ascii_bin UNIQUE, subtotal BIGINT, service BIGINT, discount BIGINT, total BIGINT,
 INDEX orders_table_status(table_name,status), INDEX orders_ended(ended)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS batches (
 id INT PRIMARY KEY AUTO_INCREMENT, order_id INT NOT NULL, token VARCHAR(200) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
 created VARCHAR(32) NOT NULL, status ENUM('new','prep','done') NOT NULL DEFAULT 'new',
 delivered_at VARCHAR(32), delivered_by ENUM('customer','staff'), customer_name VARCHAR(60),
 FOREIGN KEY(order_id) REFERENCES orders(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS items (
 id INT PRIMARY KEY AUTO_INCREMENT, batch_id INT NOT NULL, product_id INT, name VARCHAR(200) NOT NULL,
 price INT NOT NULL, image VARCHAR(2000) NOT NULL, qty INT NOT NULL, extras JSON NOT NULL, note TEXT NOT NULL, cancelled TINYINT NOT NULL DEFAULT 0,
 FOREIGN KEY(batch_id) REFERENCES batches(id), FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS cash (
 id INT PRIMARY KEY AUTO_INCREMENT, opened VARCHAR(32) NOT NULL, ended VARCHAR(32), opening BIGINT NOT NULL,
 counted BIGINT, expected BIGINT, opened_by INT NOT NULL, closed_by INT,
 open_slot TINYINT GENERATED ALWAYS AS (IF(ended IS NULL,1,NULL)) STORED UNIQUE,
 FOREIGN KEY(opened_by) REFERENCES users(id), FOREIGN KEY(closed_by) REFERENCES users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS payments (
 id INT PRIMARY KEY AUTO_INCREMENT, order_id INT NOT NULL, cash_id INT, method VARCHAR(20) NOT NULL, amount BIGINT NOT NULL,
 FOREIGN KEY(order_id) REFERENCES orders(id), FOREIGN KEY(cash_id) REFERENCES cash(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS drafts (
 token CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, table_name VARCHAR(32) NOT NULL, entries JSON NOT NULL,
 PRIMARY KEY(token,table_name)
) ENGINE=InnoDB;
