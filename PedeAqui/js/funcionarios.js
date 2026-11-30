"use strict";

const chavePedidos = "pedeaqui_pedidos";
const colunas = ["recebido", "preparo", "pronto"];
const etapas = new Map([
  ["recebido", { coluna: "recebido", acao: "Iniciar preparo", proximo: "em_preparo" }],
  ["em_preparo", { coluna: "preparo", acao: "Marcar como pronto", proximo: "pronto" }],
  ["pronto", { coluna: "pronto", acao: "Confirmar entrega", proximo: "entregue" }],
  ["entregue", { coluna: "pronto", acao: "Encerrar comanda", proximo: "encerrado" }]
]);
const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const erro = document.getElementById("erro");
const aviso = document.getElementById("aviso");

function lerPedidos() {
  const pedidos = JSON.parse(localStorage.getItem(chavePedidos) ?? "[]");
  if (!Array.isArray(pedidos)) throw new Error("Lista de pedidos inválida");
  return pedidos;
}

function elemento(tag, texto, classe) {
  const novo = document.createElement(tag);
  if (texto !== undefined) novo.textContent = texto;
  if (classe) novo.className = classe;
  return novo;
}

function montarPedido(pedido, etapa) {
  const cartao = elemento("article", undefined, "pedido");
  cartao.append(elemento("h3", `Mesa ${pedido.mesa ?? "—"}`));

  const data = new Date(pedido.criadoEm);
  const detalhes = [`#${String(pedido.id).slice(-6).toUpperCase()}`];
  if (!Number.isNaN(data.getTime())) detalhes.push(hora.format(data));
  if (pedido.status === "entregue") detalhes.push("Entregue");
  cartao.append(elemento("p", detalhes.join(" · "), "pedido-meta"));

  const lista = elemento("ul");
  for (const item of pedido.itens) {
    const linha = elemento("li", `${item.quantidade}× ${item.nome}`);
    if (Array.isArray(item.adicionais) && item.adicionais.length) {
      linha.append(elemento("p", `Adicionais: ${item.adicionais.map(adicional => adicional.nome).join(", ")}`, "pedido-detalhe"));
    }
    if (item.observacao) linha.append(elemento("p", `Obs.: ${item.observacao}`, "observacao"));
    lista.append(linha);
  }
  cartao.append(lista);

  const botao = elemento("button", etapa.acao, "acao");
  botao.type = "button";
  botao.addEventListener("click", () => avancarPedido(pedido.id, pedido.status));
  cartao.append(botao);
  return cartao;
}

function renderizar() {
  const listas = new Map(colunas.map(coluna => [coluna, []]));
  erro.hidden = true;
  try {
    for (const pedido of lerPedidos()) {
      const etapa = etapas.get(pedido?.status);
      if (etapa && pedido.id != null && Array.isArray(pedido.itens)) {
        listas.get(etapa.coluna).push(montarPedido(pedido, etapa));
      }
    }
  } catch {
    erro.textContent = "Não foi possível carregar os pedidos neste navegador.";
    erro.hidden = false;
  }

  for (const coluna of colunas) {
    const cartoes = listas.get(coluna);
    document.getElementById(`contagem-${coluna}`).textContent = cartoes.length;
    document.getElementById(coluna).replaceChildren(
      ...(cartoes.length ? cartoes : [elemento("p", "Nenhum pedido nesta etapa.", "vazio")])
    );
  }
}

function avancarPedido(id, statusExibido) {
  try {
    const pedidos = lerPedidos();
    const pedido = pedidos.find(item => item?.id === id);
    if (!pedido || pedido.status !== statusExibido) {
      renderizar();
      aviso.textContent = "O painel foi atualizado.";
      return;
    }

    pedido.status = etapas.get(statusExibido).proximo;
    localStorage.setItem(chavePedidos, JSON.stringify(pedidos));
    renderizar();
    aviso.textContent = `Pedido da mesa ${pedido.mesa ?? "—"} atualizado.`;
    const destino = etapas.get(pedido.status)?.coluna ?? "pronto";
    const titulo = document.getElementById(`titulo-${destino}`);
    titulo.tabIndex = -1;
    titulo.focus();
  } catch {
    erro.textContent = "Não foi possível salvar a mudança de status.";
    erro.hidden = false;
  }
}

window.addEventListener("storage", evento => {
  if (evento.key === chavePedidos || evento.key === null) renderizar();
});
renderizar();
