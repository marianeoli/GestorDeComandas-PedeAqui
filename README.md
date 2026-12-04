# PedeAqui · Cantina da Rose

A interface da Cantina da Rose roda no projeto PedeAqui com Apache, PHP 8.0+ e MySQL ou MariaDB. O cliente usa o cardápio por mesa. A equipe tem comandas contínuas, fila da cozinha e fechamento de pagamento. Administradores também têm financeiro, histórico, cardápio, caixa, usuários e configurações.

## Rodar no XAMPP

1. Ligue Apache e MySQL.
2. Importe `banco/01_schema.sql` e depois `banco/02_dados_teste.sql` pelo phpMyAdmin.
3. Copie a pasta `PedeAqui` para `htdocs` do XAMPP. Se já houver uma pasta com esse nome, guarde uma cópia dela e do banco antes de substituir os arquivos.
4. Copie `PedeAqui/api/config.example.php` para `PedeAqui/api/config.php`. Ajuste usuário, senha e endereço do MySQL se necessário.
5. Abra o [cardápio da Mesa 04](http://localhost/PedeAqui/index.html?mesa=04) ou o [painel da equipe](http://localhost/PedeAqui/funcionarios/index.html).

| Perfil local | Usuário | Senha |
|---|---|---|
| Administrador | admin@cantinadarose.com | Rose@2026Admin |
| Atendente | atendente@cantinadarose.com | Rose@2026Equipe |

Troque as senhas de teste e use um usuário exclusivo do MySQL antes de publicar. O arquivo `api/config.php` fica fora do Git.

## Mesas, cozinha e caixa

As mesas 01 a 10 vêm cadastradas. Para acrescentar uma mesa, informe o número em **Comandas → QR Code da mesa** e clique em **Cadastrar mesa e gerar QR Code**. Para abrir uma comanda de balcão, use **Abrir comanda** e selecione **Balcão/Retirada** no campo da mesa. Em **Comandas → QR Code da mesa**, confira o endereço do cardápio acessível pelo celular e baixe o SVG da mesa que quer usar. O cliente abre só o cardápio e a equipe entra pelo endereço de funcionários. Links de mesa numerados aparecem no formato `index.html?mesa=04`. Os tokens de mesa do PedeAqui legado também são aceitos se constarem na tabela `mesas`. Um endereço `localhost` só abre no próprio computador.

Ao abrir o cardápio pelo QR Code, o cliente informa seu nome. A equipe vê o nome em cada envio na cozinha, inclusive quando há mais de uma pessoa na mesa. Em bancos existentes, a atualização requer `banco/06_nome_cliente.sql`.

Na tela de acompanhamento, **Pedir mais itens** volta ao cardápio enquanto os itens anteriores estão em preparo. A cozinha recebe cada envio separadamente. Comandas pagas entram no histórico e no financeiro. A aba **Caixa** permite registrar o fundo inicial e conferir o dinheiro ao fechar.

Quando um pedido está pronto, o cliente pode marcar **Confirmar que recebi o pedido** e o garçom pode marcar **Confirmar entrega** na cozinha. A confirmação aparece para os dois e é independente do fechamento de pagamento. Ajuste a previsão em **Configurações → Previsão de preparo (minutos)**. O mesmo valor é usado para destacar atraso na cozinha.

Para atualizar um banco já instalado, importe `banco/04_entregas.sql`. O script acrescenta os novos campos e preserva os registros. Se o banco tem outro nome, ajuste a instrução `USE` no início do arquivo.

Para aplicar as descrições do cardápio a um banco existente, importe `banco/05_descricoes_cardapio.sql`.

No cardápio, **Minha comanda** mostra os itens já enviados, o total parcial da mesa e a orientação de pagar no balcão. O histórico da comanda fica acessível pelo mesmo navegador após o primeiro pedido. Quando a equipe registra o pagamento, o cliente vê o total pago e pode voltar ao cardápio pelo botão **Reabrir comanda**. O primeiro pedido desse novo consumo abre uma nova comanda.

No **Histórico**, o administrador pode marcar as comandas pagas ou canceladas que deseja arquivar e clicar em **Arquivar selecionadas**. **Ver arquivadas → Restaurar arquivadas** volta a exibi-las. O arquivamento mantém os pagamentos no financeiro. **Excluir selecionadas** apaga definitivamente as comandas e seus itens e pagamentos. O relatório financeiro passa a considerar os registros restantes. Para atualizar um banco existente, importe `banco/07_historico_arquivado.sql`.

## Delivery pelo WhatsApp

O [cardápio delivery](http://localhost/PedeAqui/delivery.html) usa o mesmo catálogo da loja. Em **Configurações → Delivery**, informe o WhatsApp comercial com DDD, a taxa, o pedido mínimo e, se quiser, o horário de atendimento. Marque **Loja aberta para delivery**, salve e copie o link pelo painel público para compartilhar fora da rede.

O checkout registra o pedido antes de abrir a conversa com a mensagem pronta. O cliente envia a mensagem e combina a confirmação e o pagamento pelo WhatsApp. A equipe encontra o pedido em **Comandas** e **Cozinha**. Depois de fechado, ele aparece no **Histórico**. Para instalar esse módulo sobre um banco existente, importe `banco/08_delivery.sql` e ajuste o `USE` se o banco tiver outro nome.

## Estrutura e manutenção

- `PedeAqui/index.html` e `PedeAqui/funcionarios/` são as entradas do cliente e da equipe.
- `PedeAqui/api/` contém o servidor PHP. A interface chama `gateway.php`; os arquivos PHP originais continuam como entradas para as rotas correspondentes do sistema atualizado.
- `PedeAqui/css/`, `PedeAqui/js/` e `PedeAqui/assets/` contêm a interface compilada, sua fonte e as imagens.
- `banco/` contém o schema, os dados iniciais e exemplos de consultas. O schema preserva as tabelas antigas. A nova interface usa as tabelas de comandas relacionais do sistema completo. O seed contém o cardápio atual. Histórico, contas e vendas antigas não são importados automaticamente.
- `docs/` contém os protótipos e o diagrama da versão original, além do roteiro de teste desta adaptação.

A interface já está compilada no ZIP. Para editar as telas, instale Node.js 22.12+ e execute:

```bash
cd PedeAqui/js
npm ci
npm run check
npm run build
```

O build atualiza `PedeAqui/js/cliente.js` e `PedeAqui/css/style.css`. Inclua a fonte e esses arquivos compilados no commit.

Da raiz do projeto, com uma instalação de teste ativa:

```bash
php tests/teste_api.php http://localhost/PedeAqui
```
