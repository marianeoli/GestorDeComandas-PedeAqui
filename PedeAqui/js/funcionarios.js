"use strict";

// Os pedidos vêm do banco pela API (../api/). O navegador só exibe e pede a mudança de status;
// quem decide se a mudança é válida é o servidor.
const API = "../api/";
const INTERVALO = 4000; // consulta ao servidor (banco/03_consultas.sql prevê de 3 a 5 s)
const colunas = ["recebido", "preparo", "pronto"];
const etapas = new Map([
  ["recebido", { coluna: "recebido", rotulo: "Iniciar preparo", acao: "iniciar" }],
  ["em_preparo", { coluna: "preparo", rotulo: "Marcar como pronto", acao: "pronto" }],
  ["pronto", { coluna: "pronto", rotulo: "Confirmar entrega", acao: "entregar" }],
  ["entregue", { coluna: "pronto", rotulo: "Encerrar comanda", acao: "encerrar" }]
]);
// Abas do protótipo: quais colunas aparecem e de qual contador da API vem o número.
const colunasDoFiltro = {
  todos: colunas,
  pendentes: ["recebido"],
  producao: ["preparo"],
  finalizados: ["pronto"]
};
const contadorDoFiltro = {
  todos: "todos",
  pendentes: "pendentes",
  producao: "em_producao",
  finalizados: "finalizados"
};
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const $ = id => document.getElementById(id);
const erro = $("erro");
const aviso = $("aviso");

let pedidos = [];
let contadores = { todos: 0, pendentes: 0, em_producao: 0, finalizados: 0 };
let filtro = "todos";
let inicios = new Map(); // id do pedido -> instante (ms) em que ele foi feito, para o cronômetro
let idsConhecidos = null; // para avisar quando chega pedido novo
let assinaturaAtual = "";
let consultando = false;
let consultarDeNovo = false;
let temporizador = null;

function elemento(tag, texto, classe) {
  const novo = document.createElement(tag);
  if (texto !== undefined) novo.textContent = texto;
  if (classe) novo.className = classe;
  return novo;
}

/* ---------- API ---------- */

// GET sem corpo, POST com corpo JSON. Em erro lança Error com a mensagem em português (e .status).
async function chamarApi(arquivo, corpo) {
  const opcoes = corpo === undefined
    ? {}
    : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) };

  let resposta;
  try {
    resposta = await fetch(API + arquivo, { ...opcoes, cache: "no-store" });
  } catch {
    const falha = new Error("Sem conexão com o servidor. Tentando de novo...");
    falha.status = 0;
    throw falha;
  }

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    // resposta sem JSON: tratada abaixo
  }

  if (resposta.ok && dados === null) {
    throw new Error(
      "O servidor não respondeu como esperado. Abra o site pelo Apache (http://localhost/PedeAqui/...), e não direto do arquivo ou por outra extensão de editor.");
  }

  if (!resposta.ok) {
    const falha = new Error(dados?.erro ?? "Não foi possível concluir. Tente novamente.");
    falha.status = resposta.status;
    throw falha;
  }
  return dados;
}

function mostrarErro(mensagem) {
  erro.textContent = mensagem;
  erro.hidden = false;
}

function mostrarTela(nome) {
  $("tela-login").hidden = nome !== "login";
  $("tela-painel").hidden = nome !== "painel";
  $("usuario").hidden = nome !== "painel";
}

/* ---------- Cartões ---------- */

function formatarTempo(segundos) {
  const minutos = Math.floor(segundos / 60);
  return `${minutos}m ${String(segundos % 60).padStart(2, "0")}s`;
}

function atualizarCronometros() {
  const agora = Date.now();
  for (const tempo of document.querySelectorAll(".cronometro[data-id]")) {
    const inicio = inicios.get(Number(tempo.dataset.id));
    if (inicio !== undefined) tempo.textContent = formatarTempo(Math.max(0, Math.floor((agora - inicio) / 1000)));
  }
}

function montarPedido(pedido, etapa) {
  const cartao = elemento("article", undefined, "pedido");

  const topo = elemento("div", undefined, "pedido-topo");
  topo.append(elemento("h3", `Mesa ${pedido.mesa}`));
  const tempo = elemento("div", undefined, "tempo");
  const cronometro = elemento("span", undefined, "cronometro");
  cronometro.dataset.id = pedido.id;
  tempo.append(cronometro);
  if (pedido.atrasado) tempo.append(elemento("span", "Atrasado", "selo-atraso"));
  topo.append(tempo);
  cartao.append(topo);

  const detalhes = [`#${pedido.id}`];
  if (pedido.origem === "funcionario") detalhes.push("Feito pela equipe");
  if (pedido.status === "entregue") detalhes.push("Entregue");
  cartao.append(elemento("p", detalhes.join(" · "), "pedido-meta"));

  const lista = elemento("ul");
  for (const item of pedido.itens) {
    const linha = elemento("li", `${item.quantidade}× ${item.produto}`);
    if (item.personalizacao.length) {
      linha.append(elemento("p", `Adicionais: ${item.personalizacao.join(", ")}`, "pedido-detalhe"));
    }
    if (item.observacao) linha.append(elemento("p", `Obs.: ${item.observacao}`, "observacao"));
    lista.append(linha);
  }
  cartao.append(lista);

  if (pedido.observacao) cartao.append(elemento("p", `Obs. do pedido: ${pedido.observacao}`, "observacao"));

  const botao = elemento("button", etapa.rotulo, "acao");
  botao.type = "button";
  botao.addEventListener("click", () => mudarStatus(pedido, etapa.acao, cartao));
  cartao.append(botao);

  const cancelar = elemento("button", "Cancelar pedido", "acao-cancelar");
  cancelar.type = "button";
  cancelar.addEventListener("click", () => {
    if (confirm(`Cancelar o pedido #${pedido.id} da mesa ${pedido.mesa}?`)) mudarStatus(pedido, "cancelar", cartao);
  });
  cartao.append(cancelar);

  return cartao;
}

function renderizar() {
  const listas = new Map(colunas.map(coluna => [coluna, []]));
  for (const pedido of pedidos) {
    const etapa = etapas.get(pedido.status);
    if (etapa) listas.get(etapa.coluna).push(montarPedido(pedido, etapa));
  }

  for (const coluna of colunas) {
    const cartoes = listas.get(coluna);
    $(`contagem-${coluna}`).textContent = cartoes.length;
    $(coluna).replaceChildren(
      ...(cartoes.length ? cartoes : [elemento("p", "Nenhum pedido nesta etapa.", "vazio")])
    );
    $(`secao-${coluna}`).hidden = !colunasDoFiltro[filtro].includes(coluna);
  }

  $("quadro").dataset.filtro = filtro;
  for (const aba of document.querySelectorAll(".aba")) {
    const nome = aba.dataset.filtro;
    aba.setAttribute("aria-pressed", String(nome === filtro));
    $(`contagem-aba-${nome}`).textContent = contadores[contadorDoFiltro[nome]] ?? 0;
  }
  atualizarCronometros();
}

/* ---------- Atualização a partir do servidor ---------- */

// O que muda a tela: tudo, menos o tempo decorrido (que o cronômetro cuida sozinho).
function assinatura(lista, totais) {
  return JSON.stringify([totais, lista.map(pedido => ({ ...pedido, segundos_decorridos: 0 }))]);
}

function anunciarNovos(lista) {
  const ids = new Set(lista.map(pedido => pedido.id));
  if (idsConhecidos !== null) {
    const novos = lista.filter(pedido => !idsConhecidos.has(pedido.id) && pedido.status === "recebido");
    if (novos.length === 1) aviso.textContent = `Novo pedido da mesa ${novos[0].mesa}.`;
    else if (novos.length > 1) aviso.textContent = `${novos.length} novos pedidos.`;
  }
  idsConhecidos = ids;
}

async function carregar() {
  if (consultando) {
    consultarDeNovo = true;
    return;
  }
  consultando = true;
  try {
    const dados = await chamarApi("painel_pedidos.php");
    const agora = Date.now();
    inicios = new Map(dados.pedidos.map(pedido => [pedido.id, agora - pedido.segundos_decorridos * 1000]));
    $("nome-funcionario").textContent = dados.funcionario;
    erro.hidden = true;
    anunciarNovos(dados.pedidos);

    const nova = assinatura(dados.pedidos, dados.contadores);
    const telaEstavaOculta = $("tela-painel").hidden;
    pedidos = dados.pedidos;
    contadores = dados.contadores;
    mostrarTela("painel");
    // Só redesenha se algo mudou: assim o foco do teclado não se perde a cada consulta.
    if (nova !== assinaturaAtual || telaEstavaOculta) {
      assinaturaAtual = nova;
      renderizar();
    } else {
      atualizarCronometros();
    }
  } catch (falha) {
    if (falha.status === 401) {
      parar();
      mostrarTela("login");
    } else {
      mostrarErro(falha.message); // mantém o que já está na tela
    }
  } finally {
    consultando = false;
    if (consultarDeNovo) {
      consultarDeNovo = false;
      carregar();
    }
  }
}

function iniciar() {
  parar();
  carregar();
  temporizador = {
    consulta: setInterval(() => { if (!document.hidden) carregar(); }, INTERVALO),
    relogio: setInterval(atualizarCronometros, 1000)
  };
}

function parar() {
  if (temporizador) {
    clearInterval(temporizador.consulta);
    clearInterval(temporizador.relogio);
    temporizador = null;
  }
}

async function mudarStatus(pedido, acao, cartao) {
  const botoes = cartao.querySelectorAll("button");
  botoes.forEach(botao => { botao.disabled = true; });
  try {
    await chamarApi("painel_status.php", { id: pedido.id, acao });
    erro.hidden = true;
    aviso.textContent = acao === "cancelar"
      ? `Pedido da mesa ${pedido.mesa} cancelado.`
      : `Pedido da mesa ${pedido.mesa} atualizado.`;
  } catch (falha) {
    if (falha.status !== 401) mostrarErro(falha.message);
  }
  await carregar();

  // Como antes: leva o foco para a coluna onde o pedido foi parar.
  const atual = pedidos.find(item => item.id === pedido.id);
  const destino = atual ? etapas.get(atual.status)?.coluna : null;
  const titulo = destino ? $(`titulo-${destino}`) : null;
  if (titulo && !$("tela-painel").hidden) {
    titulo.tabIndex = -1;
    titulo.focus();
  }
}

/* ---------- Login e abas ---------- */

$("form-login").addEventListener("submit", async evento => {
  evento.preventDefault();
  const botao = $("entrar");
  const mensagem = $("erro-login");
  mensagem.hidden = true;
  botao.disabled = true;
  try {
    await chamarApi("login.php", { login: $("login").value.trim(), senha: $("senha").value });
    $("senha").value = "";
    idsConhecidos = null;
    assinaturaAtual = "";
    iniciar();
  } catch (falha) {
    mensagem.textContent = falha.message;
    mensagem.hidden = false;
  } finally {
    botao.disabled = false;
  }
});

$("sair").addEventListener("click", async () => {
  try {
    await chamarApi("logout.php", {});
  } catch {
    // mesmo sem resposta, esta tela volta para o login
  }
  parar();
  pedidos = [];
  idsConhecidos = null;
  assinaturaAtual = "";
  mostrarTela("login");
  $("login").focus();
});

$("abas").addEventListener("click", evento => {
  const aba = evento.target.closest(".aba");
  if (!aba) return;
  filtro = aba.dataset.filtro;
  renderizar();
});

/* ---------- Novo pedido pela equipe (fluxo assistido) ---------- */

const modalNovo = $("modal-novo");
let menu = null; // { categorias, produtos }
const escolhas = new Map(); // produto_id -> { quantidade, adicionais: Set(nome), observacao }

function precoDaLinha(produto, escolha) {
  const extras = produto.adicionais
    .filter(adicional => escolha.adicionais.has(adicional.nome))
    .reduce((soma, adicional) => soma + Math.round(adicional.preco * 100), 0);
  return (Math.round(produto.preco * 100) + extras) * escolha.quantidade;
}

function atualizarTotalNovo() {
  let centavos = 0;
  for (const produto of menu.produtos) {
    const escolha = escolhas.get(produto.id);
    if (escolha.quantidade > 0) centavos += precoDaLinha(produto, escolha);
  }
  $("novo-total").textContent = moeda.format(centavos / 100);
}

function montarProdutoNovo(produto) {
  const escolha = escolhas.get(produto.id);
  const bloco = elemento("div", undefined, "novo-produto");

  const linha = elemento("div", undefined, "novo-linha");
  const nome = elemento("span", undefined, "novo-nome");
  nome.append(elemento("strong", produto.nome), ` · ${moeda.format(produto.preco)}`);
  const contador = elemento("div", undefined, "contador");
  const menos = elemento("button", "−", "acao-secundaria");
  menos.type = "button";
  menos.setAttribute("aria-label", `Diminuir ${produto.nome}`);
  const quantidade = elemento("output", "0");
  quantidade.setAttribute("aria-label", `Quantidade de ${produto.nome}`);
  const mais = elemento("button", "+", "acao-secundaria");
  mais.type = "button";
  mais.setAttribute("aria-label", `Aumentar ${produto.nome}`);
  contador.append(menos, quantidade, mais);
  linha.append(nome, contador);
  bloco.append(linha);

  const detalhes = elemento("div", undefined, "novo-detalhes");
  detalhes.hidden = true;
  for (const adicional of produto.adicionais) {
    const rotulo = elemento("label", undefined, "novo-adicional");
    const caixa = document.createElement("input");
    caixa.type = "checkbox";
    caixa.addEventListener("change", () => {
      if (caixa.checked) escolha.adicionais.add(adicional.nome);
      else escolha.adicionais.delete(adicional.nome);
      atualizarTotalNovo();
    });
    rotulo.append(caixa, ` ${adicional.nome} (+ ${moeda.format(adicional.preco)})`);
    detalhes.append(rotulo);
  }
  const observacao = document.createElement("input");
  observacao.maxLength = 200;
  observacao.placeholder = "Observação do item (ex.: sem cebola)";
  observacao.setAttribute("aria-label", `Observação de ${produto.nome}`);
  observacao.addEventListener("input", () => { escolha.observacao = observacao.value; });
  detalhes.append(observacao);
  bloco.append(detalhes);

  function mudar(delta) {
    escolha.quantidade = Math.min(99, Math.max(0, escolha.quantidade + delta));
    quantidade.textContent = escolha.quantidade;
    detalhes.hidden = escolha.quantidade === 0;
    menos.disabled = escolha.quantidade === 0;
    atualizarTotalNovo();
  }
  menos.addEventListener("click", () => mudar(-1));
  mais.addEventListener("click", () => mudar(1));
  menos.disabled = true;
  return bloco;
}

async function abrirNovo() {
  $("erro-novo").hidden = true;
  $("novo-obs").value = "";
  modalNovo.showModal();
  try {
    const [listaMesas, cardapio] = await Promise.all([
      chamarApi("painel_novo_pedido.php"),
      chamarApi("cardapio.php")
    ]);
    menu = cardapio;
    escolhas.clear();
    for (const produto of menu.produtos) {
      escolhas.set(produto.id, { quantidade: 0, adicionais: new Set(), observacao: "" });
    }

    $("novo-mesa").replaceChildren(
      ...listaMesas.mesas.map(mesa => {
        const opcao = elemento("option", `Mesa ${mesa.numero}`);
        opcao.value = mesa.id;
        return opcao;
      })
    );

    const grupos = [];
    for (const categoria of menu.categorias) {
      const grupo = elemento("fieldset", undefined, "novo-grupo");
      grupo.append(elemento("legend", categoria.nome));
      for (const produto of menu.produtos.filter(item => item.categoria_id === categoria.id)) {
        grupo.append(montarProdutoNovo(produto));
      }
      grupos.push(grupo);
    }
    $("novo-itens").replaceChildren(...grupos);
    atualizarTotalNovo();
  } catch (falha) {
    if (falha.status === 401) {
      modalNovo.close();
      parar();
      mostrarTela("login");
      return;
    }
    $("erro-novo").textContent = falha.message;
    $("erro-novo").hidden = false;
  }
}

$("abrir-novo").addEventListener("click", abrirNovo);
$("fechar-novo").addEventListener("click", () => modalNovo.close());

$("form-novo").addEventListener("submit", async evento => {
  evento.preventDefault();
  const mensagem = $("erro-novo");
  mensagem.hidden = true;
  if (!menu) return;

  const itens = menu.produtos
    .filter(produto => escolhas.get(produto.id).quantidade > 0)
    .map(produto => {
      const escolha = escolhas.get(produto.id);
      return {
        produto_id: produto.id,
        quantidade: escolha.quantidade,
        adicionais: [...escolha.adicionais],
        observacao: escolha.observacao.trim() || null
      };
    });
  if (itens.length === 0) {
    mensagem.textContent = "Escolha pelo menos um item.";
    mensagem.hidden = false;
    return;
  }

  const botao = $("enviar-novo");
  botao.disabled = true;
  try {
    const criado = await chamarApi("painel_novo_pedido.php", {
      mesa_id: Number($("novo-mesa").value),
      observacao: $("novo-obs").value.trim() || null,
      itens
    });
    modalNovo.close();
    aviso.textContent = `Pedido #${criado.id} enviado para a cozinha.`;
    await carregar();
  } catch (falha) {
    mensagem.textContent = falha.message;
    mensagem.hidden = false;
  } finally {
    botao.disabled = false;
  }
});

/* ---------- Início ---------- */

iniciar();
