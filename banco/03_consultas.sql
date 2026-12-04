SELECT * FROM orders WHERE status='ABERTA' ORDER BY opened DESC;
SELECT LEFT(ended,10) AS dia, COUNT(*) AS comandas, SUM(total) AS centavos
FROM orders WHERE status='PAGA' GROUP BY dia ORDER BY dia;
SELECT p.method,SUM(p.amount) AS centavos FROM payments p JOIN orders o ON o.id=p.order_id
WHERE o.status='PAGA' GROUP BY p.method;
