-- Dados iniciais. A reaplicação não altera o cardápio ou as contas existentes.
SET NAMES utf8mb4;

START TRANSACTION;

INSERT IGNORE INTO settings(id,name,logo,service,methods) VALUES (1,'Cantina da Rose','/assets/menu/logocantina.png',1000,'["Pix","Dinheiro","Crédito","Débito"]');

SET @initial = ROW_COUNT();

INSERT INTO users(name,email,password,role) SELECT 'Administrador','admin@cantinadarose.com','$2y$10$eezsUqOnS476Du19bgByUOH8TUQ9u/2PQ1E8FSohsQHSPeV5VbfK6','admin' WHERE @initial=1;

INSERT INTO users(name,email,password,role) SELECT 'Atendente','atendente@cantinadarose.com','$2y$10$fUqpZvG9mDCG2aT2sE1h4.5MdFfJqbzoQfaJxEcQ77fQugUGrO2w.','staff' WHERE @initial=1;

INSERT INTO categories(name,position) SELECT 'Pratos e caldos',0 WHERE @initial=1;

INSERT INTO categories(name,position) SELECT 'Porções',1 WHERE @initial=1;

INSERT INTO categories(name,position) SELECT 'Adicionais',2 WHERE @initial=1;

INSERT INTO categories(name,position) SELECT 'Bebidas',3 WHERE @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Picado de arroz — Pequeno (P)','Arroz, carne de sol, cheiro verde, torresmo.',1590,'','[]',0 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Picado de arroz — Grande (G)','Arroz, carne de sol, cheiro verde, torresmo.',2250,'','[]',1 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Feijão tropeiro — Pequeno (P)','Feijão, ovo, linguiça, cheiro verde, torresmo.',1590,'/assets/menu/pratos-e-caldos.png','[]',2 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Feijão tropeiro — Grande (G)','Feijão, ovo, linguiça, cheiro verde, torresmo.',2250,'/assets/menu/pratos-e-caldos.png','[]',3 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Jantinha Raiz — Pequeno (P)','Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de carne de sol, cheiro verde e torresmo.',1990,'','[]',4 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Jantinha Raiz — Grande (G)','Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de carne de sol, cheiro verde e torresmo.',2590,'','[]',5 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Jantinha Caipira — Pequeno (P)','Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de frango, cheiro verde e torresmo.',1990,'','[]',6 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Jantinha Caipira — Grande (G)','Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de frango, cheiro verde e torresmo.',2590,'','[]',7 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Strogonoff da Cantina da Rose — Pequeno (P)','Strogonoff cremoso de frango, arroz branco e batata palha.',1890,'','[]',8 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Strogonoff da Cantina da Rose — Grande (G)','Strogonoff cremoso de frango, arroz branco e batata palha.',2290,'','[]',9 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Caldo de carne','Mandioca, carne moída, cheiro-verde e torresmo.',1000,'','[]',10 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Caldo de frango','Mandioca, frango desfiado, cheiro-verde e torresmo.',1000,'','[]',11 FROM categories WHERE name='Pratos e caldos' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Carne de sol com mandioca — Pequeno (P)','Carne de sol em iscas acompanhada de mandioca frita ou cozida.',4500,'/assets/menu/porcoes.png','[]',0 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Carne de sol com mandioca — Grande (G)','Carne de sol em iscas acompanhada de mandioca frita ou cozida.',6000,'/assets/menu/porcoes.png','[]',1 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Carne de sol com fritas — Pequeno (P)','Carne de sol em iscas e batata frita.',4500,'','[]',2 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Carne de sol com fritas — Grande (G)','Carne de sol em iscas e batata frita.',6000,'','[]',3 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Isca de frango com fritas — Pequeno (P)','Frango, fritas e molho especial.',4500,'','[]',4 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Isca de frango com fritas — Grande (G)','Frango, fritas e molho especial.',6000,'','[]',5 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Mista Especial da Rose — Pequeno (P)','Carne de sol, linguiça acebolada e frango em tiras, com mandioca frita, cozida ou batata frita.',5090,'','[]',6 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Mista Especial da Rose — Grande (G)','Carne de sol, linguiça acebolada e frango em tiras, com mandioca frita, cozida ou batata frita.',7090,'','[]',7 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Mista de carne e linguiça — Pequeno (P)','Carne de sol em iscas e linguiça toscana grelhada, com batata frita, mandioca frita ou cozida.',4890,'','[]',8 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Mista de carne e linguiça — Grande (G)','Carne de sol em iscas e linguiça toscana grelhada, com batata frita, mandioca frita ou cozida.',6590,'','[]',9 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Fritas com bacon — Pequeno (P)','Batata frita crocante com bacon e mussarela.',1590,'','[]',10 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Fritas com bacon — Grande (G)','Batata frita crocante com bacon e mussarela.',2490,'','[]',11 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Batata frita com bacon e cheddar — Pequeno (P)','Batata frita crocante coberta com bacon dourado e cheddar cremoso.',2190,'','[]',12 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Batata frita com bacon e cheddar — Grande (G)','Batata frita crocante coberta com bacon dourado e cheddar cremoso.',3190,'','[]',13 FROM categories WHERE name='Porções' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Mandioca','',400,'/assets/menu/adicionais.png','[]',0 FROM categories WHERE name='Adicionais' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Frango','',500,'/assets/menu/adicionais.png','[]',1 FROM categories WHERE name='Adicionais' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Ovo','',200,'/assets/menu/adicionais.png','[]',2 FROM categories WHERE name='Adicionais' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Torresmo','',300,'/assets/menu/adicionais.png','[]',3 FROM categories WHERE name='Adicionais' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Refrigerante lata','',600,'/assets/menu/bebidas.png','[]',0 FROM categories WHERE name='Bebidas' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Refrigerante 1 L','',800,'/assets/menu/bebidas.png','[]',1 FROM categories WHERE name='Bebidas' AND @initial=1;

INSERT INTO products(category,name,description,price,image,extras,position) SELECT id,'Refrigerante 2 L','',1200,'/assets/menu/bebidas.png','[]',2 FROM categories WHERE name='Bebidas' AND @initial=1;

INSERT IGNORE INTO mesas(numero,qr_token) SELECT 1,'36236072bb71c6fc64d6c22251b6154b';

INSERT IGNORE INTO mesas(numero,qr_token) SELECT 2,'ebc60883c1e7a56fa891aebc15a1c623';

INSERT IGNORE INTO mesas(numero,qr_token) SELECT 3,'eb10e8fea9e9bd5867710e2c333f80bd';

INSERT IGNORE INTO mesas(numero,qr_token) SELECT 4,'0d9bacde136c245cfa060972a9b65afe';

INSERT IGNORE INTO mesas(numero,qr_token) SELECT 5,'e8769beb480408b7dfd2a3fbd9b1cdee';

INSERT IGNORE INTO mesas(numero,qr_token) VALUES (6,'4e7ce0b6257ac8f34ee12987ba0d2976');
INSERT IGNORE INTO mesas(numero,qr_token) VALUES (7,'ef7516dda2ca5d12cffae1a30da85292');
INSERT IGNORE INTO mesas(numero,qr_token) VALUES (8,'4fa5826e92423a2631ce5bd7814b457f');
INSERT IGNORE INTO mesas(numero,qr_token) VALUES (9,'fd2ee43647e6cd8b4eb8c8459976d337');
INSERT IGNORE INTO mesas(numero,qr_token) VALUES (10,'2028d6c08a484efe4b459d387cb63097');

-- Complemento do cardápio impresso

INSERT IGNORE INTO categories(name,position) VALUES ('Cerveja',4),('Drinks',5);

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Jantinha Sertaneja — Pequeno (P)','Feijão tropeiro fresquinho, mandioca na manteiga de garrafa, farofa crocante de alho e bacon, vinagrete e iscas de carne de sol ou frango.',1990,'','[]',12 FROM categories c
WHERE c.name='Pratos e caldos' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Jantinha Sertaneja — Pequeno (P)');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Jantinha Sertaneja — Grande (G)','Feijão tropeiro fresquinho, mandioca na manteiga de garrafa, farofa crocante de alho e bacon, vinagrete e iscas de carne de sol ou frango.',2590,'','[]',13 FROM categories c
WHERE c.name='Pratos e caldos' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Jantinha Sertaneja — Grande (G)');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Strogonoff da Rose (Carne) — Pequeno (P)','Strogonoff cremoso de carne bovina, arroz branco e batata palha.',2790,'','[]',14 FROM categories c
WHERE c.name='Pratos e caldos' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Strogonoff da Rose (Carne) — Pequeno (P)');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Strogonoff da Rose (Carne) — Grande (G)','Strogonoff cremoso de carne bovina, arroz branco e batata palha.',3390,'','[]',15 FROM categories c
WHERE c.name='Pratos e caldos' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Strogonoff da Rose (Carne) — Grande (G)');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Suco natural (copo 350 ml)','Abacaxi, maracujá, maracujá do mato, laranja, tamarindo.',700,'','[]',3 FROM categories c
WHERE c.name='Bebidas' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Suco natural (copo 350 ml)');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Água mineral com gás','',400,'','[]',4 FROM categories c
WHERE c.name='Bebidas' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Água mineral com gás');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Água mineral sem gás','',300,'','[]',5 FROM categories c
WHERE c.name='Bebidas' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Água mineral sem gás');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Spaten 600 ml','',1200,'','[]',0 FROM categories c
WHERE c.name='Cerveja' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Spaten 600 ml');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Brahma 600 ml','',900,'','[]',1 FROM categories c
WHERE c.name='Cerveja' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Brahma 600 ml');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Antarctica 600 ml','',900,'','[]',2 FROM categories c
WHERE c.name='Cerveja' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Antarctica 600 ml');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Caipvodka Cremosa','Limão, abacaxi, morango e maracujá.',2000,'','[]',0 FROM categories c
WHERE c.name='Drinks' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Caipvodka Cremosa');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Caipirinha Cremosa','',1600,'','[]',1 FROM categories c
WHERE c.name='Drinks' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Caipirinha Cremosa');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Caipvodka','Limão, abacaxi, morango e maracujá.',1400,'','[]',2 FROM categories c
WHERE c.name='Drinks' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Caipvodka');

INSERT INTO products(category,name,description,price,image,extras,position)
SELECT c.id,'Caipirinha','',1300,'','[]',3 FROM categories c
WHERE c.name='Drinks' AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.id AND p.name='Caipirinha');

COMMIT;
