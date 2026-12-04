-- Descrições transcritas de Cardapio.pdf.
SET NAMES utf8mb4;

START TRANSACTION;

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Feijão tropeiro fresquinho, mandioca na manteiga de garrafa, farofa crocante de alho e bacon, vinagrete e iscas de carne de sol ou frango.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Jantinha Sertaneja — Pequeno (P)','Jantinha Sertaneja — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de carne de sol, cheiro verde e torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Jantinha Raiz — Pequeno (P)','Jantinha Raiz — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Feijão tropeiro, arroz branco, farofa de alho e bacon, vinagrete, iscas de frango, cheiro verde e torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Jantinha Caipira — Pequeno (P)','Jantinha Caipira — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Arroz, carne de sol, cheiro verde, torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Picado de arroz — Pequeno (P)','Picado de arroz — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Feijão, ovo, linguiça, cheiro verde, torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Feijão tropeiro — Pequeno (P)','Feijão tropeiro — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Strogonoff cremoso de frango, arroz branco e batata palha.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Strogonoff da Cantina da Rose — Pequeno (P)','Strogonoff da Cantina da Rose — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Strogonoff cremoso de carne bovina, arroz branco e batata palha.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Strogonoff da Rose (Carne) — Pequeno (P)','Strogonoff da Rose (Carne) — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Mandioca, carne moída, cheiro-verde e torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Caldo de carne');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Mandioca, frango desfiado, cheiro-verde e torresmo.'
WHERE c.name='Pratos e caldos' AND p.name IN ('Caldo de frango');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Carne de sol, linguiça acebolada e frango em tiras, com mandioca frita, cozida ou batata frita.'
WHERE c.name='Porções' AND p.name IN ('Mista Especial da Rose — Pequeno (P)','Mista Especial da Rose — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Carne de sol em iscas e linguiça toscana grelhada, com batata frita, mandioca frita ou cozida.'
WHERE c.name='Porções' AND p.name IN ('Mista de carne e linguiça — Pequeno (P)','Mista de carne e linguiça — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Carne de sol em iscas acompanhada de mandioca frita ou cozida.'
WHERE c.name='Porções' AND p.name IN ('Carne de sol com mandioca — Pequeno (P)','Carne de sol com mandioca — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Carne de sol em iscas e batata frita.'
WHERE c.name='Porções' AND p.name IN ('Carne de sol com fritas — Pequeno (P)','Carne de sol com fritas — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Frango, fritas e molho especial.'
WHERE c.name='Porções' AND p.name IN ('Isca de frango com fritas — Pequeno (P)','Isca de frango com fritas — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Batata frita crocante coberta com bacon dourado e cheddar cremoso.'
WHERE c.name='Porções' AND p.name IN ('Batata frita com bacon e cheddar — Pequeno (P)','Batata frita com bacon e cheddar — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Batata frita crocante com bacon e mussarela.'
WHERE c.name='Porções' AND p.name IN ('Fritas com bacon — Pequeno (P)','Fritas com bacon — Grande (G)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Abacaxi, maracujá, maracujá do mato, laranja, tamarindo.'
WHERE c.name='Bebidas' AND p.name IN ('Suco natural (copo 350 ml)');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Limão, abacaxi, morango e maracujá.'
WHERE c.name='Drinks' AND p.name IN ('Caipvodka Cremosa');

UPDATE products p JOIN categories c ON c.id=p.category
SET p.description='Limão, abacaxi, morango e maracujá.'
WHERE c.name='Drinks' AND p.name IN ('Caipvodka');

COMMIT;
