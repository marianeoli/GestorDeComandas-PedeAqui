# Passo a passo para testar o PedeAqui

Marque cada item `[ ]` quando o resultado for o esperado. Se algum item não bater, anote o **número do passo**, o que apareceu na tela (de preferência com print) e consulte a tabela "Se algo não funcionar" do `README.md`.

Tempo estimado: 20 a 30 minutos.

---

## Parte 0 — Preparação

1. **Atualize o projeto.** No GitHub, em *Code → Download ZIP* (ou `git pull`, se você usa Git).
2. **Ligue o XAMPP:** clique em **Start** no **Apache** e no **MySQL** (os dois devem ficar verdes).
3. **Importe o banco** em `http://localhost/phpmyadmin` → aba **Importar**, nesta ordem:
   1. `banco/01_schema.sql`
   2. `banco/02_dados_teste.sql`
   - [ ] Na lateral do phpMyAdmin aparece o banco `pedeaqui` com **7 tabelas**.
4. **Copie a pasta `PedeAqui`** para `C:\xampp\htdocs\` (aceite substituir os arquivos).
   - **Depois de copiar, no navegador aperte `Ctrl + F5`** em cada página do site. Sem isso o navegador pode mostrar a versão antiga guardada (botões sem cor, sem o link *QR Codes*).
5. **Crie o `config.php`:** dentro de `C:\xampp\htdocs\PedeAqui\api\`, copie `config.example.php` e cole com o nome **`config.php`**.
   - Se o MySQL do seu XAMPP tem senha, escreva-a no `config.php`. No XAMPP padrão não precisa mudar nada.

> Para **zerar os dados de teste** a qualquer momento, importe de novo `01_schema.sql` e `02_dados_teste.sql`. Isso apaga os pedidos.

---

## Parte 1 — O servidor está falando com o banco?

Abra no navegador: `http://localhost/PedeAqui/api/cardapio.php`

- [ ] Aparece um texto que começa com `{"mesa":null,"categorias":[{"id":1,"nome":"Lanches"` (é normal ser feio: é o dado puro).
- [ ] Os acentos estão certos ("Porções", "Suíça"). Se aparecer `PorÃ§Ãµes`, reimporte os dois scripts.
- [ ] **Se aparecer `{"erro":"..."}`:** leia a mensagem, ela diz o motivo (senha do banco, banco não importado, falta o `config.php`). Resolva antes de seguir.

---

## Parte 2 — Cardápio do cliente

Abra (é a **mesa 1**): `http://localhost/PedeAqui/index.html?mesa=36236072bb71c6fc64d6c22251b6154b`

- [ ] No topo aparece **Mesa 01**.
- [ ] Aparecem **12 produtos**, com foto, nome, descrição e preço.
- [ ] As abas são **Todos, Lanches, Bebidas, Porções, Sobremesas**. Clique em cada uma: a lista muda.
- [ ] **"Anéis de Cebola" não aparece.** Isso é proposital: ele está marcado como indisponível nos dados de teste.
- [ ] Na busca, digite `suco`: sobra só o *Suco Natural de Laranja*. Digite `cafe` (sem acento): aparece o *Café Cremoso*. Apague o texto: volta tudo.

---

## Parte 3 — Fazer um pedido

1. Clique no **X-Rose Especial**. Abre a janela do produto.
2. Marque **Bacon extra**, aumente a quantidade para **2** e escreva `sem cebola` na observação.
   - [ ] O botão mostra **R$ 65,80** (2 × (28,90 + 4,00)).
3. Clique em **Adicionar ao pedido**. Depois adicione 1 **Suco Natural de Laranja**.
   - [ ] A barra de baixo mostra **Ver meu pedido · 3 itens · R$ 74,80**.
4. Aperte **F5** (recarregar a página).
   - [ ] A barra continua com 3 itens: a comanda não se perde.
5. Abra **Ver meu pedido**. Teste **Editar** e **Remover** em um item (depois adicione de novo, se removeu).
6. Clique em **Confirmar e enviar pedido**.
   - [ ] Abre **Acompanhe seu pedido** com o novo pedido (**#7**, se o banco acabou de ser importado), "Recebemos seu pedido!", o total **R$ 74,80** e a barra de etapas na primeira posição (*Recebido*).
   - [ ] A mesa 1 já tinha 2 pedidos de exemplo, então aparecem **3 pedidos** na lista.
7. Feche a janela. Aparece uma faixa verde no topo: **"3 pedidos em andamento · Acompanhar"**.

**Deixe esta janela aberta.** Você vai usá-la na Parte 5.

---

## Parte 4 — Painel da equipe

Abra **em outra janela**: `http://localhost/PedeAqui/funcionarios/index.html`

1. Tente entrar com usuário `rose` e senha `errada`.
   - [ ] Aparece "Usuário ou senha incorretos."
2. Entre com **`rose`** e **`senha123`**.
   - [ ] Aparece o painel com o nome **Rose Oliveira** no canto.
3. Confira a tela:
   - [ ] Três colunas: **Novos pedidos**, **Em preparo**, **Prontos e entregues**.
   - [ ] **Seu pedido** da Mesa 1 está em *Novos pedidos*, com "Adicionais: Bacon extra" e "Obs.: sem cebola".
   - [ ] As abas mostram **Todos 7 · Pendentes 4 · Em produção 2 · Finalizados 1** (são os 6 pedidos de exemplo mais o seu).
   - [ ] Cada pedido tem um **cronômetro** que anda sozinho (espere 3 segundos e veja o tempo mudar).
   - [ ] Os 2 pedidos *Em preparo* dos dados de exemplo mostram o selo **Atrasado** (mais de 10 min).
4. Clique na aba **Em produção**.
   - [ ] Só a coluna *Em preparo* fica visível. Volte para **Todos**.

---

## Parte 5 — Cliente e cozinha conversando (o teste mais importante)

Deixe as duas janelas **lado a lado** e **visíveis** (uma aba escondida em segundo plano não atualiza). A atualização leva até ~4 segundos.

| Na cozinha, clique em… | O que deve acontecer |
|---|---|
| **Iniciar preparo** no seu pedido | O card vai para *Em preparo*. No cliente: **"Estamos preparando com carinho."** |
| **Marcar como pronto** | No cliente: aviso **"Seu pedido #7 está pronto!"** e a mensagem "Seu pedido está pronto!" |
| **Confirmar entrega** | No cliente: **"Bom apetite!"** |
| **Encerrar comanda** | O card **some** do painel e o pedido **some** do acompanhamento do cliente |

- [ ] As 4 mudanças aparecem no cliente **sem você apertar F5**.

---

## Parte 6 — Pedido feito pela equipe (para quem tem dificuldade com o celular)

1. No painel, clique em **Novo pedido**.
2. Escolha **Mesa 3**, clique no **+** de **Batata Frita Crocante** duas vezes, marque **Com cheddar** e escreva `bem crocante`.
   - [ ] O total mostra **R$ 42,00** (2 × (16,00 + 5,00)).
3. Clique em **Enviar para a cozinha**.
   - [ ] Aparece um card **Mesa 3** em *Novos pedidos*, com "Feito pela equipe".
4. Abra **Novo pedido** de novo e clique em **Enviar** sem escolher nada.
   - [ ] Aparece "Escolha pelo menos um item." Feche a janela.
5. No card da Mesa 3, clique em **Cancelar pedido** e confirme.
   - [ ] O card some.

---

## Parte 7 — QR Codes das mesas

1. No painel, clique em **QR Codes**.
   - O botão fica no canto superior direito, ao lado de *Novo pedido*. Se ele não aparecer, a cópia da pasta está antiga: copie de novo e aperte `Ctrl + F5`. Você também pode abrir direto `http://localhost/PedeAqui/funcionarios/qrcodes.html` (precisa estar logada no painel).
   - [ ] Aparecem **5 cartões** (Mesa 1 a 5), cada um com um QR Code.
   - [ ] Aparece um aviso amarelo dizendo que `localhost` só funciona neste computador.
2. **Teste com o celular:**
   1. Conecte o celular no **mesmo Wi-Fi** do computador.
   2. No computador, abra o Prompt de Comando, digite `ipconfig` e anote o **Endereço IPv4** (algo como `192.168.0.10`).
   3. No campo **Endereço do cardápio**, escreva `http://192.168.0.10/PedeAqui/index.html` (com o seu IP). O aviso amarelo some.
   4. Aponte a câmera do celular para o QR da **Mesa 3**, na tela do computador.
   - [ ] O cardápio abre no celular com **Mesa 03** no topo.
   - [ ] Faça um pedido no celular. Ele aparece no painel como **Mesa 3**.
   - Se o celular não abrir a página, o Firewall do Windows pode estar bloqueando o Apache. Permita o Apache em redes privadas.
3. Clique em **Imprimir**.
   - [ ] A prévia de impressão mostra só os QR Codes, sem os botões.

---

## Parte 8 — Casos de erro e segurança

Faça estes em uma **janela anônima**, para não usar o login que você já fez.

- [ ] Abra `http://localhost/PedeAqui/index.html` **sem** `?mesa=`: aparece um aviso amarelo pedindo o QR Code. O cardápio abre, mas ao tentar enviar um pedido aparece "Leia o QR Code da sua mesa para enviar o pedido."
- [ ] Abra `http://localhost/PedeAqui/index.html?mesa=00000000000000000000000000000000`: aparece "Não reconhecemos o QR Code desta mesa."
- [ ] Abra `http://localhost/PedeAqui/api/painel_pedidos.php` sem estar logada: aparece `{"erro":"Faça login para continuar."}`.
- [ ] No painel, clique em **Sair**: volta para a tela de login. Aperte F5: continua pedindo login.

---

## Parte 9 — Teste automático (opcional, rápido)

No Prompt de Comando, dentro da pasta do projeto (onde fica a pasta `tests`):

```
C:\xampp\php\php.exe tests\teste_api.php
```

- [ ] A última linha diz **"29 de 29 casos OK"**.

O teste cria pedidos de verdade na Mesa 1 e os cancela no final. Use só com o banco de teste. A tabela que ele imprime (caso, esperado, obtido, status) pode ser anexada ao relatório de testes.

---

## Fechamento

Se todos os itens estiverem marcados, o ciclo completo funciona: **cliente → banco → cozinha → cliente**.

Ainda precisam de teste **com pessoas** (não dá para automatizar): tempo para concluir um pedido (meta: até 3 minutos), satisfação (nota de 1 a 5) e necessidade de ajuda no uso.
