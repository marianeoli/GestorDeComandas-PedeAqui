# PedeAqui — Cantina da Rose

Protótipo de autoatendimento e gestão de comandas via QR Code (disciplina de Gerência de Projetos, IFNMG Januária).
O cliente lê o QR Code da mesa, escolhe e personaliza o pedido e acompanha o status no celular; a equipe recebe, atualiza e encerra os pedidos em um painel.

**Tecnologias:** HTML, CSS e JavaScript na interface, PHP no servidor e MySQL (decisão PCGDP-7).

## Estrutura

```
PedeAqui/
  index.html, js/cliente.js        cardápio, comanda e acompanhamento do pedido (cliente)
  creditos.html                    créditos das fotos (licenças CC BY / CC BY-SA)
  funcionarios/index.html          painel da equipe (login + kanban)
  funcionarios/qrcodes.html        gera e imprime os QR Codes das mesas
  js/funcionarios.js, js/qrcodes.js  lógica das telas da equipe
  js/vendor/qrcode.js              biblioteca de QR Code (qrcode-generator, licença MIT)
  api/                             servidor PHP (a única parte que fala com o banco)
banco/                             scripts MySQL (schema, dados de teste, consultas)
docs/                              diagrama ER e protótipos do Figma
tests/teste_api.php                testes automáticos (casos da Seção 5.4 do Trabalho 1)
```

## Como rodar (XAMPP)

1. Inicie **Apache** e **MySQL** no XAMPP.
2. Importe `banco/01_schema.sql` e depois `banco/02_dados_teste.sql` (veja a seção *Banco de dados* abaixo).
3. Copie a pasta `PedeAqui` para `C:\xampp\htdocs\PedeAqui`.
4. Em `PedeAqui/api/`, copie `config.example.php` para **`config.php`** (é uma **cópia**: o `config.example.php` continua lá).
   O exemplo já vem com o padrão do XAMPP (`root` e senha vazia), então normalmente não precisa editar nada.
   Se o seu MySQL tem senha, coloque-a no `config.php`. Ele está no `.gitignore` e **não deve ir para o GitHub**.
5. Abra:
   - **Cliente:** `http://localhost/PedeAqui/index.html?mesa=TOKEN_DA_MESA`
   - **Equipe:** `http://localhost/PedeAqui/funcionarios/index.html` (usuário `rose`, senha `senha123`)

O `TOKEN_DA_MESA` é o `qr_token` da tabela `mesas` (`SELECT numero, qr_token FROM mesas;`). Nos dados de teste:

| Mesa | Token |
|---|---|
| 1 | `36236072bb71c6fc64d6c22251b6154b` |
| 2 | `ebc60883c1e7a56fa891aebc15a1c623` |
| 3 | `eb10e8fea9e9bd5867710e2c333f80bd` |
| 4 | `0d9bacde136c245cfa060972a9b65afe` |
| 5 | `e8769beb480408b7dfd2a3fbd9b1cdee` |

**Em produção, gere tokens aleatórios** (os de teste são previsíveis) e troque a senha da funcionária.

## QR Code das mesas (como ligar a mesa ao QR Code)

A ligação é o `qr_token` da tabela `mesas`: o QR Code é só o endereço do cardápio com o token da mesa no final
(`http://ENDERECO/PedeAqui/index.html?mesa=TOKEN`). Quando o cliente abre o link, o site descobre a mesa pelo token.

Para gerar e imprimir os QR Codes, entre no painel e clique em **QR Codes** (ou abra `funcionarios/qrcodes.html`):

1. Confira o campo **Endereço do cardápio**. É o endereço que o celular do cliente vai abrir.
2. Clique em **Imprimir** e cole um QR em cada mesa (o número da mesa vem escrito no cartão).

**Importante: o celular não abre `localhost`.** `localhost` é o próprio aparelho. Para o celular abrir o site:

- **Teste em casa ou na sala:** conecte o celular no **mesmo Wi-Fi** do computador, descubra o IP do computador (`ipconfig`, procure *Endereço IPv4*, algo como `192.168.0.10`) e use `http://192.168.0.10/PedeAqui/index.html` no campo de endereço da página de QR Codes.
  Se não abrir, libere o Apache no Firewall do Windows.
- **Uso de verdade na cantina:** o site precisa estar em uma hospedagem com endereço na internet (ex.: `https://cantinadarose.exemplo.com/index.html`). Use esse endereço no campo antes de imprimir; QR Codes impressos com endereço de teste deixam de funcionar quando o IP mudar.

## Se algo não funcionar

Testando no próprio computador, a tela mostra o **motivo real** do erro. Os mais comuns:

| O que aparece | Causa | O que fazer |
|---|---|---|
| "Falta o arquivo PedeAqui/api/config.php" | o `config.php` não existe | copie `config.example.php` para `config.php` (passo 4) |
| `Access denied for user ...` | usuário ou senha do banco errados | ajuste `usuario` e `senha` no `config.php` |
| `Unknown database 'pedeaqui'` ou `Table ... doesn't exist` | os scripts do banco não foram importados | importe `01_schema.sql` e depois `02_dados_teste.sql` |
| "O servidor não respondeu como esperado" | o site foi aberto sem o PHP (arquivo direto, Live Server) | abra por `http://localhost/PedeAqui/...` com o Apache ligado |
| "Sem conexão com o servidor" | Apache desligado ou endereço errado | ligue o Apache e confira o endereço |
| Acentos estranhos (`PorÃ§Ãµes`) | banco importado com codificação errada | importe de novo os dois scripts (agora já declaram UTF-8) |

Para ver o erro de verdade, abra direto `http://localhost/PedeAqui/api/cardapio.php` no navegador.
Para quem acessa de outro aparelho, o site mostra só uma mensagem genérica (os detalhes do banco não vazam para os clientes).

## O que cada parte faz

**Cliente** (sem login, identificado pela mesa do QR Code): cardápio por categorias vindo do banco, busca, personalização do item, observações, comanda, envio do pedido e tela *Acompanhe seu pedido* (Recebido → Em preparo → Pronto → Entregue), atualizada a cada 4 s.
Sem QR Code válido o cardápio abre, mas o envio do pedido é bloqueado.

**Equipe** (exige login): kanban com *Novos pedidos*, *Em preparo* e *Prontos e entregues*, abas com contadores, cronômetro por pedido, selo **Atrasado** (mais de 10 min em preparo; ajustável em `minutos_atraso`), botões *Iniciar preparo*, *Marcar como pronto*, *Confirmar entrega* e *Encerrar comanda*, cancelamento e **novo pedido pela equipe** (fluxo assistido, `origem = funcionario`).

### API (`PedeAqui/api/`)

| Arquivo | Método | Acesso | Função |
|---|---|---|---|
| `cardapio.php` | GET | público | categorias e produtos disponíveis; valida `?mesa=` |
| `pedido.php` | POST / GET | mesa (QR) | cria pedido / consulta o status dos pedidos da mesa |
| `login.php`, `logout.php` | POST | — | sessão do funcionário |
| `painel_pedidos.php` | GET | login | pedidos abertos e contadores |
| `painel_status.php` | POST | login | avança ou cancela (`iniciar`, `pronto`, `entregar`, `encerrar`, `cancelar`) |
| `painel_novo_pedido.php` | GET / POST | login | mesas e criação de pedido pela equipe |
| `painel_mesas.php` | GET | login | mesas com o `qr_token` (usado para gerar os QR Codes) |

### Decisões de segurança

- O **preço é calculado no servidor** a partir do banco; o navegador só diz *o quê* e *quanto*.
- Pedido e itens são gravados em **transação**; todas as consultas usam *prepared statements*.
- O status só avança na ordem do ciclo (o `UPDATE` confere o status atual), o que também evita clique duplo e conflito entre dois funcionários.
- Senha conferida com `password_verify`; sessão com cookie `HttpOnly` e `session_regenerate_id` no login.
- Os `POST` exigem `Content-Type: application/json`, o que bloqueia formulários de outros sites (CSRF).
- `api/.htaccess` impede abrir `config.php` e `lib.php` pelo navegador.

## Testes

Com o banco importado e o Apache ligado:

```bash
php tests/teste_api.php
# ou, informando URL, login, senha e token da mesa 1:
php tests/teste_api.php http://localhost/PedeAqui/api rose senha123 36236072bb71c6fc64d6c22251b6154b
```

A saída vem no formato do modelo de relatório de testes (*caso, esperado, obtido, status*) e cobre as métricas da Seção 5.4: funcionalidade, precisão, desempenho, status (sincronia cliente-funcionário) e segurança (login).
**Atenção:** o script cria pedidos de verdade na mesa 1 e os cancela ou encerra no final; use só em banco de teste.

As métricas de **eficiência** (tempo de conclusão), **satisfação** e **aprendizado** dependem de teste com pessoas e não são automatizáveis.

## Pendências conhecidas

- `bolinho-chuva.jpg` e `brownie.jpg` estão sem origem/licença documentada (veja `PedeAqui/assets/imagens/FONTES.md`).
- A tela de novo pedido pela equipe é uma primeira versão funcional; o desenho da Geovana (PCGDP-4) pode pedir ajustes.
- No pedido pela equipe, cada produto tem uma só combinação de adicionais; para dois lanches diferentes do mesmo item, use a observação do item ou faça outro pedido.
- Fora do escopo desta fase (Relatório 2, PCGDP-11): histórico de pedidos por mesa e horários de pico.

## Banco de dados

Banco **MySQL**, modelado a partir de um diagrama ER com 7 entidades. Testado em MariaDB 10.11, que é o que o XAMPP instala, e compatível com MySQL 5.7+.

### Como instalar (XAMPP)

1. Abra o XAMPP e inicie **Apache** e **MySQL**.
2. Acesse `http://localhost/phpmyadmin` → aba **Importar**.
3. Importe, nesta ordem:
   1. `01_schema.sql`: cria o banco `pedeaqui` e as 7 tabelas
   2. `02_dados_teste.sql`: cardápio fictício, 5 mesas, 1 funcionária e 6 pedidos de exemplo
4. `03_consultas.sql` **não precisa ser importado**: é uma referência com as consultas para usar no PHP.

Ou pelo terminal:

```bash
mysql -u root < banco/01_schema.sql
mysql -u root < banco/02_dados_teste.sql
```

Os scripts podem ser executados de novo a qualquer momento: eles apagam e recriam as tabelas (**isso apaga os dados**).

### Tabelas

| Tabela | Função |
|---|---|
| `mesas` | número da mesa e `qr_token` único usado no QR Code |
| `clientes` | nome do cliente (sem login) |
| `funcionarios` | acesso ao painel (`login` + `senha_hash`) |
| `categorias` | abas do cardápio, com `ordem` |
| `produtos` | itens do cardápio; `opcoes` (JSON) lista as personalizações |
| `pedidos` | comanda da mesa, com `status`, `origem` e `criado_em` |
| `itens_pedido` | itens do pedido, com o `preco_unitario` da hora do pedido |

Relacionamentos (1 → N): mesa→pedidos, cliente→pedidos, funcionário→pedidos, pedido→itens, produto→itens, categoria→produtos.

### Observações

- **`senha_hash`.** Guarda o hash gerado por `password_hash()` do PHP; a conferência é feita com `password_verify()`. Senha em texto puro não deve ir para o banco e nem para o Github.
- **`pedidos.cliente_id` e `funcionario_id` aceitam nulo.** O cliente não faz login, então o pedido pode não ter cliente; e um pedido só tem funcionário depois que a equipe mexe nele ou quando ele faz o pedido pelo cliente (fluxo assistido).
- **`status` é um ENUM** com o ciclo definido no Relatório 2: `recebido → em_preparo → pronto → entregue → encerrado`, mais `cancelado`.
- **`origem` é `cliente` ou `funcionario`**, o que comporta o fluxo assistido sem mudar a estrutura.
- **`personalizacao` e `opcoes` são JSON.** Evita criar tabelas extras de opções por enquanto.
- Nenhum campo novo foi acrescentado além dos do diagrama, exceto as chaves estrangeiras e a coluna `produtos.categoria_id`, que o diagrama representa pela linha de relacionamento.

### Usuário de teste

- Login: `rose`
- Senha: `senha123`

**Troque a senha** antes de usar fora do ambiente local.

### Dicas para o PHP

- Use sempre *prepared statements* (PDO) com os `?` do `03_consultas.sql`.
- Ao criar um pedido, leia o preço do produto **no banco** e não do navegador, e faça os INSERTs do pedido e dos itens dentro de uma transação.
- Crie um usuário próprio para a aplicação em vez de usar o `root`:

```sql
CREATE USER 'pedeaqui_app'@'localhost' IDENTIFIED BY 'troque-esta-senha';
GRANT SELECT, INSERT, UPDATE, DELETE ON pedeaqui.* TO 'pedeaqui_app'@'localhost';
```

- Não suba para o GitHub arquivos com a senha do banco (ex.: `api/config.php`); use um `config.example.php` e coloque o real no `.gitignore`.
