
// =========================================
// PEDEAQUI - MÓDULO DO CLIENTE
// =========================================


// =========================================
// 1. VARIÁVEIS E CONFIGURAÇÕES
// =========================================

const $ = id => document.getElementById(id);

// A mesa vem do QR Code: https://.../index.html?mesa=TOKEN
// O token fica guardado durante a visita: assim, ao abrir os créditos e voltar, a mesa não se perde.
let tokenMesa = (new URLSearchParams(location.search).get("mesa") || "").trim();

try {
    if (tokenMesa) {
        sessionStorage.setItem("pedeaqui_mesa", tokenMesa);
    } else {
        tokenMesa = sessionStorage.getItem("pedeaqui_mesa") || "";
    }
} catch {
    // navegador sem armazenamento: continua só com o token da URL
}
const chaveComanda = `pedeaqui_comanda_${tokenMesa || "sem-mesa"}`;

// Consulta ao status do pedido a cada 4 s (banco/03_consultas.sql prevê de 3 a 5 s).
const INTERVALO_STATUS = 4000;

// Preenchidos com os dados que vêm do banco (api/cardapio.php).
let produtos = [];
let categorias = { todos: "Todos" };
let mesa = null; // { id, numero } quando o QR Code é válido

let categoriaAtual = "todos";
let produtoSelecionado = null;
let quantidade = 1;
let adicionaisSelecionados = [];
let indiceEdicao = null;
let tempoNotificacao;
let enviandoPedido = false;

let comanda = carregarComanda();


// =========================================
// 2. FUNÇÕES AUXILIARES
// =========================================

function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function normalizarTexto(texto) {
    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");
}

function escaparHTML(texto) {
    const elemento = document.createElement("div");
    elemento.textContent = String(texto);
    return elemento.innerHTML
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function carregarComanda() {
    try {
        const dados = JSON.parse(
            localStorage.getItem(chaveComanda)
        );

        return Array.isArray(dados) ? dados : [];
    } catch {
        return [];
    }
}

function salvarComanda() {
    try {
        localStorage.setItem(
            chaveComanda,
            JSON.stringify(comanda)
        );
    } catch {
        console.warn("Não foi possível salvar a comanda.");
    }
}

function tratarImagem(imagem) {
    const substituta = () => {
        imagem.onerror = null;

        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg"
                 width="400" height="300">
                <rect width="100%" height="100%"
                      fill="#FCE4E8"/>
                <text x="50%" y="45%"
                      text-anchor="middle"
                      font-size="48">🍴</text>
                <text x="50%" y="65%"
                      text-anchor="middle"
                      font-family="Arial"
                      font-size="18"
                      fill="#B94157">
                    Cantina da Rose
                </text>
            </svg>
        `;

        imagem.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(svg);
    };

    imagem.onerror = substituta;

    if (imagem.complete && imagem.naturalWidth === 0) {
        substituta();
    }
}

// Conversa com a API PHP. Sem corpo = GET; com corpo = POST em JSON.
// Em caso de erro lança uma Error com a mensagem em português (erro.status guarda o código HTTP).
async function chamarApi(caminho, corpo) {

    const opcoes = corpo === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(corpo)
        };

    let resposta;

    try {
        resposta = await fetch(caminho, { ...opcoes, cache: "no-store" });
    } catch {
        throw new Error(
            "Sem conexão com o servidor. Verifique a internet e tente de novo."
        );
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
        const erro = new Error(
            (dados && dados.erro) ||
            "Não foi possível concluir. Tente novamente."
        );
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

function avisarMesa(mensagem) {
    const aviso = $("aviso-mesa");
    aviso.textContent = mensagem;
    aviso.hidden = false;
}


// =========================================
// 3. CARREGAR O CARDÁPIO (VEM DO BANCO)
// =========================================

// "Porções" vira "porcoes": o CSS colore cada aba pelo nome.
function slugDaCategoria(nome) {
    return normalizarTexto(nome)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function mostrarErroCardapio(motivo) {
    $("erro-cardapio-texto").textContent =
        motivo || "Verifique sua conexão e tente de novo.";
    $("lista-produtos").innerHTML = "";
    $("nenhum-produto").hidden = true;
    $("contador-produtos").textContent = "";
    $("erro-cardapio").hidden = false;
}

async function carregarCardapio() {

    $("erro-cardapio").hidden = true;

    if (produtos.length === 0) {
        $("lista-produtos").innerHTML = `
            <div class="estado-vazio">
                <p>Carregando cardápio...</p>
            </div>
        `;
    }

    let dados = null;
    let motivo = "";

    try {

        dados = await chamarApi(
            "api/cardapio.php" +
            (tokenMesa ? `?mesa=${encodeURIComponent(tokenMesa)}` : "")
        );

    } catch (erro) {

        motivo = erro.message;

        // QR Code que não existe: mostra o cardápio, mas sem permitir enviar pedido.
        if (tokenMesa && erro.status === 404) {

            avisarMesa(
                "Não reconhecemos o QR Code desta mesa. " +
                "Leia o código novamente ou chame um atendente."
            );

            try {
                dados = await chamarApi("api/cardapio.php");
            } catch {
                dados = null;
            }
        }
    }

    if (!dados) {
        mostrarErroCardapio(motivo);
        return false;
    }

    mesa = dados.mesa;

    if (mesa) {
        $("numero-mesa").textContent =
            String(mesa.numero).padStart(2, "0");
    }

    categorias = { todos: "Todos" };

    const slugPorId = {};

    dados.categorias.forEach(categoria => {
        const slug = slugDaCategoria(categoria.nome);
        slugPorId[categoria.id] = slug;
        categorias[slug] = categoria.nome;
    });

    produtos = dados.produtos.map(produto => ({

        id: produto.id,
        nome: produto.nome,
        descricao: produto.descricao,
        preco: produto.preco,
        imagem: produto.imagem,
        categoria: slugPorId[produto.categoria_id] || "outros",
        disponivel: true,

        adicionais: produto.adicionais.map((adicional, posicao) => ({
            id: posicao + 1,
            nome: adicional.nome,
            preco: adicional.preco
        }))
    }));

    renderizarCategorias();

    return true;
}

// Depois de carregar o cardápio, descarta da comanda salva o que não existe mais
// e recalcula os preços com os valores atuais do banco.
function ajustarComandaSalva() {

    comanda = comanda
        .map(item => {

            const produto = produtos.find(
                p => p.id === item.produtoId
            );

            if (!produto) return null;

            const adicionais = (item.adicionais || [])
                .map(salvo => produto.adicionais.find(
                    atual => atual.nome === salvo.nome
                ))
                .filter(Boolean)
                .map(adicional => ({ ...adicional }));

            const quantidadeSalva = Math.min(
                99,
                Math.max(1, parseInt(item.quantidade, 10) || 1)
            );

            const unitario = produto.preco + adicionais.reduce(
                (total, adicional) => total + adicional.preco,
                0
            );

            return {
                produtoId: produto.id,
                nome: produto.nome,
                imagem: produto.imagem,
                preco: produto.preco,
                quantidade: quantidadeSalva,
                adicionais,
                observacao: String(item.observacao || ""),
                subtotal: Math.round(unitario * quantidadeSalva * 100) / 100
            };
        })
        .filter(Boolean);

    salvarComanda();
}


// =========================================
// 4. RENDERIZAÇÃO DO CARDÁPIO
// =========================================

function renderizarCategorias() {

    const navegacao = document.querySelector(".categorias");

    navegacao
        .querySelectorAll(".categoria:not([data-categoria='todos'])")
        .forEach(botao => botao.remove());

    Object.entries(categorias).forEach(([slug, nome]) => {

        if (slug === "todos") return;

        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "categoria";
        botao.dataset.categoria = slug;
        botao.textContent = nome;

        navegacao.appendChild(botao);
    });

    if (!(categoriaAtual in categorias)) {
        categoriaAtual = "todos";
    }

    navegacao.querySelectorAll(".categoria").forEach(botao => {
        botao.classList.toggle(
            "ativa",
            botao.dataset.categoria === categoriaAtual
        );
    });
}

function renderizarProdutos() {

    const pesquisa = normalizarTexto(
        $("pesquisa").value.trim()
    );

    const produtosFiltrados = produtos.filter(produto => {

        const correspondeCategoria =
            categoriaAtual === "todos" ||
            produto.categoria === categoriaAtual;

        const textoProduto = normalizarTexto(
            produto.nome + " " + produto.descricao
        );

        const correspondePesquisa =
            textoProduto.includes(pesquisa);

        return produto.disponivel &&
            correspondeCategoria &&
            correspondePesquisa;
    });

    const lista = $("lista-produtos");

    lista.innerHTML = "";

    $("contador-produtos").textContent =
        `${produtosFiltrados.length} ${
            produtosFiltrados.length === 1
                ? "produto"
                : "produtos"
        }`;

    $("nenhum-produto").hidden =
        produtosFiltrados.length > 0;

    produtosFiltrados.forEach(produto => {

        const card = document.createElement("article");

        card.className = "produto-card";

        card.innerHTML = `
            <img
                class="produto-imagem"
                src="${escaparHTML(produto.imagem)}"
                alt="${escaparHTML(produto.nome)}"
                loading="lazy"
            >

            <div class="produto-info">

                <h3>${escaparHTML(produto.nome)}</h3>

                <p class="produto-descricao">
                    ${escaparHTML(produto.descricao)}
                </p>

                <div class="produto-rodape">

                    <strong class="produto-preco">
                        ${formatarPreco(produto.preco)}
                    </strong>

                    <button
                        type="button"
                        class="botao-adicionar"
                        aria-label="Selecionar ${escaparHTML(produto.nome)}"
                    >
                        +
                    </button>

                </div>

            </div>
        `;

        card.addEventListener("click", () => {
            abrirProduto(produto.id);
        });

        tratarImagem(card.querySelector("img"));

        lista.appendChild(card);
    });
}


// =========================================
// 5. PESQUISA E CATEGORIAS
// =========================================

$("pesquisa").addEventListener("input", renderizarProdutos);

// As abas são criadas depois que o cardápio chega, por isso o clique é tratado na barra.
document.querySelector(".categorias").addEventListener("click", evento => {

    const botao = evento.target.closest(".categoria");

    if (!botao) return;

    document.querySelectorAll(".categoria")
        .forEach(item => {
            item.classList.remove("ativa");
        });

    botao.classList.add("ativa");

    categoriaAtual = botao.dataset.categoria;

    renderizarProdutos();
});


// =========================================
// 6. ABRIR PRODUTO
// =========================================

function abrirProduto(id, editar = null) {

    produtoSelecionado = produtos.find(
        produto => produto.id === id
    );

    if (!produtoSelecionado) return;

    indiceEdicao = editar;

    const itemExistente =
        editar !== null ? comanda[editar] : null;

    quantidade = itemExistente
        ? itemExistente.quantidade
        : 1;

    adicionaisSelecionados = itemExistente
        ? [...itemExistente.adicionais]
        : [];

    $("observacao").value = itemExistente
        ? itemExistente.observacao
        : "";

    $("modal-imagem").src = produtoSelecionado.imagem;
    $("modal-imagem").alt = produtoSelecionado.nome;

    tratarImagem($("modal-imagem"));

    $("modal-categoria").textContent =
        categorias[produtoSelecionado.categoria];

    $("modal-nome").textContent =
        produtoSelecionado.nome;

    $("modal-descricao").textContent =
        produtoSelecionado.descricao;

    $("modal-preco").textContent =
        formatarPreco(produtoSelecionado.preco);

    $("adicionar-produto").querySelector("span")
        .textContent = editar !== null
            ? "Salvar alterações"
            : "Adicionar ao pedido";

    renderizarAdicionais();

    atualizarContadorObservacao();

    atualizarSubtotal();

    $("modal-produto").showModal();
}


// =========================================
// 7. ADICIONAIS E PERSONALIZAÇÃO
// =========================================

function renderizarAdicionais() {

    const lista = $("opcoes-personalizacao");

    lista.innerHTML = "";

    const secao = document.querySelector(".personalizacao");

    secao.hidden =
        produtoSelecionado.adicionais.length === 0;

    produtoSelecionado.adicionais.forEach(adicional => {

        const opcao = document.createElement("label");

        opcao.className = "opcao-personalizacao";

        const marcado = adicionaisSelecionados.some(
            item => item.id === adicional.id
        );

        opcao.innerHTML = `
            <span>
                ${escaparHTML(adicional.nome)}
            </span>

            <span>
                + ${formatarPreco(adicional.preco)}
            </span>

            <input
                type="checkbox"
                ${marcado ? "checked" : ""}
            >
        `;

        const checkbox = opcao.querySelector("input");

        checkbox.addEventListener("change", () => {

            if (checkbox.checked) {

                adicionaisSelecionados.push(adicional);

            } else {

                adicionaisSelecionados =
                    adicionaisSelecionados.filter(
                        item => item.id !== adicional.id
                    );
            }

            atualizarSubtotal();
        });

        lista.appendChild(opcao);
    });
}


// =========================================
// 8. OBSERVAÇÕES
// =========================================

function atualizarContadorObservacao() {

    const tamanho = $("observacao").value.length;

    $("contador-observacao").textContent =
        `${tamanho}/200 caracteres`;
}

$("observacao").addEventListener(
    "input",
    atualizarContadorObservacao
);


// =========================================
// 9. QUANTIDADE E SUBTOTAL
// =========================================

$("aumentar-quantidade").addEventListener("click", () => {

    if (quantidade < 99) {
        quantidade++;
        atualizarSubtotal();
    }
});

$("diminuir-quantidade").addEventListener("click", () => {

    if (quantidade > 1) {
        quantidade--;
        atualizarSubtotal();
    }
});

// Este valor é só uma prévia na tela: o preço oficial é recalculado pelo servidor ao enviar.
function calcularSubtotal() {

    const totalAdicionais = adicionaisSelecionados.reduce(
        (total, adicional) => total + adicional.preco,
        0
    );

    return Math.round(
        (produtoSelecionado.preco + totalAdicionais) *
        quantidade * 100
    ) / 100;
}

function atualizarSubtotal() {

    $("quantidade-produto").textContent = quantidade;

    $("diminuir-quantidade").disabled = quantidade <= 1;

    $("aumentar-quantidade").disabled = quantidade >= 99;

    $("subtotal-produto").textContent =
        formatarPreco(calcularSubtotal());
}


// =========================================
// 10. ADICIONAR À COMANDA
// =========================================

$("adicionar-produto").addEventListener("click", () => {

    if (!produtoSelecionado) return;

    const item = {

        produtoId: produtoSelecionado.id,

        nome: produtoSelecionado.nome,

        imagem: produtoSelecionado.imagem,

        preco: produtoSelecionado.preco,

        quantidade: quantidade,

        adicionais: adicionaisSelecionados.map(
            adicional => ({ ...adicional })
        ),

        observacao: $("observacao").value.trim(),

        subtotal: calcularSubtotal()
    };

    const editando = indiceEdicao !== null;

    if (editando) {

        comanda[indiceEdicao] = item;

    } else {

        comanda.push(item);
    }

    salvarComanda();

    atualizarComanda();

    $("modal-produto").close();

    indiceEdicao = null;

    if (editando) {
        abrirComanda();
    }

    mostrarNotificacao(
        editando
            ? "Produto atualizado!"
            : "Produto adicionado ao pedido!"
    );
});


// =========================================
// 11. FECHAR MODAL DO PRODUTO
// =========================================

$("fechar-modal").addEventListener("click", () => {

    const editando = indiceEdicao !== null;

    $("modal-produto").close();

    indiceEdicao = null;

    if (editando) {
        abrirComanda();
    }
});

$("modal-produto").addEventListener("cancel", evento => {

    evento.preventDefault();

    $("fechar-modal").click();
});


// =========================================
// 12. ATUALIZAR BARRA DA COMANDA
// =========================================

function calcularTotalComanda() {

    return Math.round(
        comanda.reduce(
            (total, item) => total + item.subtotal,
            0
        ) * 100
    ) / 100;
}

function atualizarComanda() {

    const totalItens = comanda.reduce(
        (total, item) => total + item.quantidade,
        0
    );

    const totalPreco = calcularTotalComanda();

    $("barra-comanda").hidden = totalItens === 0;

    $("quantidade-itens").textContent =
        `${totalItens} ${totalItens === 1 ? "item" : "itens"}`;

    $("total-comanda").textContent =
        formatarPreco(totalPreco);

    $("valor-final").textContent =
        formatarPreco(totalPreco);

    $("enviar-pedido").disabled =
        comanda.length === 0;
}


// =========================================
// 13. VISUALIZAR COMANDA
// =========================================

function abrirComanda() {

    renderizarComanda();

    $("modal-comanda").showModal();
}

$("abrir-comanda").addEventListener(
    "click",
    abrirComanda
);

$("fechar-comanda").addEventListener("click", () => {

    $("modal-comanda").close();
});

function renderizarComanda() {

    const lista = $("itens-comanda");

    lista.innerHTML = "";

    if (comanda.length === 0) {

        lista.innerHTML = `
            <div class="estado-vazio">
                <h3>Sua comanda está vazia</h3>
                <p>Adicione algo delicioso do nosso cardápio.</p>
            </div>
        `;
    }

    comanda.forEach((item, indice) => {

        const elemento = document.createElement("div");

        elemento.className = "item-comanda";

        const textoAdicionais = item.adicionais.length > 0
            ? item.adicionais.map(
                adicional => escaparHTML(adicional.nome)
            ).join(", ")
            : "";

        elemento.innerHTML = `

            <img
                src="${escaparHTML(item.imagem)}"
                alt="${escaparHTML(item.nome)}"
            >

            <div class="item-comanda-info">

                <h3>
                    ${item.quantidade}× ${escaparHTML(item.nome)}
                </h3>

                ${textoAdicionais ? `
                    <p>Adicionais: ${textoAdicionais}</p>
                ` : ""}

                ${item.observacao ? `
                    <div class="item-comanda-observacao">
                        Obs.: ${escaparHTML(item.observacao)}
                    </div>
                ` : ""}

                <div class="item-comanda-acoes">

                    <button class="botao-editar" type="button">
                        Editar
                    </button>

                    <button class="botao-remover" type="button">
                        Remover
                    </button>

                </div>

            </div>

            <strong class="produto-preco">
                ${formatarPreco(item.subtotal)}
            </strong>
        `;

        elemento.querySelector(".botao-editar")
            .addEventListener("click", () => {
                editarItem(indice);
            });

        elemento.querySelector(".botao-remover")
            .addEventListener("click", () => {
                removerItem(indice);
            });

        tratarImagem(elemento.querySelector("img"));

        lista.appendChild(elemento);
    });

    atualizarComanda();
}


// =========================================
// 14. EDITAR E REMOVER PRODUTOS
// =========================================

function editarItem(indice) {

    const item = comanda[indice];

    $("modal-comanda").close();

    abrirProduto(item.produtoId, indice);
}

function removerItem(indice) {

    comanda.splice(indice, 1);

    salvarComanda();

    renderizarComanda();

    mostrarNotificacao("Produto removido.");
}


// =========================================
// 15. CONFIRMAR E ENVIAR PEDIDO
// =========================================

$("enviar-pedido").addEventListener("click", async () => {

    if (comanda.length === 0 || enviandoPedido) return;

    if (!mesa) {
        mostrarNotificacao(
            "Leia o QR Code da sua mesa para enviar o pedido."
        );
        return;
    }

    enviandoPedido = true;

    const botao = $("enviar-pedido");
    const textoOriginal = botao.textContent;

    botao.disabled = true;
    botao.textContent = "Enviando...";

    try {

        // Só enviamos o que o cliente escolheu. Preços e total são calculados no servidor.
        await chamarApi("api/pedido.php", {

            mesa: tokenMesa,

            itens: comanda.map(item => ({
                produto_id: item.produtoId,
                quantidade: item.quantidade,
                adicionais: item.adicionais.map(
                    adicional => adicional.nome
                ),
                observacao: item.observacao || null
            }))
        });

        comanda = [];

        salvarComanda();

        atualizarComanda();

        $("modal-comanda").close();

        mostrarNotificacao("Pedido enviado! A cozinha já recebeu.");

        await atualizarStatus();

        abrirStatus();

    } catch (erro) {

        mostrarNotificacao(erro.message);

        // Produto que saiu do ar ou mudou de opções: atualiza o cardápio e a comanda.
        if (erro.status === 422 && await carregarCardapio()) {
            ajustarComandaSalva();
            renderizarProdutos();
            renderizarComanda();
        }

    } finally {

        enviandoPedido = false;

        botao.textContent = textoOriginal;

        atualizarComanda();
    }
});


// =========================================
// 16. ACOMPANHAMENTO DO PEDIDO
// =========================================

const ETAPAS = [
    { chave: "recebido",   rotulo: "Recebido" },
    { chave: "em_preparo", rotulo: "Em preparo" },
    { chave: "pronto",     rotulo: "Pronto" },
    { chave: "entregue",   rotulo: "Entregue" }
];

const MENSAGENS_STATUS = {
    recebido:   "Recebemos seu pedido!",
    em_preparo: "Estamos preparando com carinho.",
    pronto:     "Seu pedido está pronto! Já já chega à sua mesa.",
    entregue:   "Bom apetite!"
};

let pedidosEmAndamento = [];
let statusAnterior = {};
let temporizadorStatus;

function rotuloDoStatus(status) {
    const etapa = ETAPAS.find(item => item.chave === status);
    return etapa ? etapa.rotulo : status;
}

function formatarTempo(segundos) {

    const minutos = Math.floor(segundos / 60);

    if (minutos < 1) return "agora há pouco";

    return `há ${minutos} min`;
}

async function atualizarStatus() {

    if (!mesa) return;

    try {

        const dados = await chamarApi(
            `api/pedido.php?mesa=${encodeURIComponent(tokenMesa)}`
        );

        avisarMudancas(dados.pedidos);

        pedidosEmAndamento = dados.pedidos;

        renderizarFaixaStatus();

        if ($("modal-status").open) {
            renderizarStatus();
        }

    } catch {
        // Mantém a última informação e tenta de novo no próximo ciclo.
    }
}

// Avisa o cliente quando o pedido dele ficar pronto.
function avisarMudancas(pedidos) {

    pedidos.forEach(pedido => {

        const anterior = statusAnterior[pedido.id];

        if (anterior && anterior !== pedido.status && pedido.status === "pronto") {
            mostrarNotificacao(`Seu pedido #${pedido.id} está pronto!`);
        }

        statusAnterior[pedido.id] = pedido.status;
    });
}

function renderizarFaixaStatus() {

    const faixa = $("abrir-status");

    if (pedidosEmAndamento.length === 0) {
        faixa.hidden = true;
        return;
    }

    $("faixa-status-texto").textContent =
        pedidosEmAndamento.length === 1
            ? `Pedido #${pedidosEmAndamento[0].id}: ${rotuloDoStatus(pedidosEmAndamento[0].status)}`
            : `${pedidosEmAndamento.length} pedidos em andamento`;

    faixa.hidden = false;
}

function renderizarStatus() {

    const lista = $("lista-status");

    lista.innerHTML = "";

    if (pedidosEmAndamento.length === 0) {

        lista.innerHTML = `
            <div class="estado-vazio">
                <h3>Nenhum pedido em andamento</h3>
                <p>Quando você enviar um pedido, ele aparece aqui.</p>
            </div>
        `;

        return;
    }

    pedidosEmAndamento.forEach(pedido => {

        const posicao = ETAPAS.findIndex(
            etapa => etapa.chave === pedido.status
        );

        const passos = ETAPAS.map((etapa, indice) => `
            <li class="${indice < posicao ? "feito" : ""}${indice === posicao ? "atual" : ""}">
                ${etapa.rotulo}
            </li>
        `).join("");

        const itens = pedido.itens.map(item => {

            const detalhes = [...item.personalizacao];

            if (item.observacao) detalhes.push(item.observacao);

            return `
                <li>
                    ${item.quantidade}× ${escaparHTML(item.produto)}
                    ${detalhes.length > 0 ? `
                        <small>${escaparHTML(detalhes.join(" · "))}</small>
                    ` : ""}
                </li>
            `;
        }).join("");

        const cartao = document.createElement("div");

        cartao.className = "pedido-status";

        cartao.innerHTML = `
            <div class="pedido-status-topo">
                <h3>Pedido #${pedido.id}</h3>
                <span>${formatarTempo(pedido.segundos_decorridos)}</span>
            </div>

            <p class="pedido-status-mensagem">
                ${escaparHTML(MENSAGENS_STATUS[pedido.status] || "")}
            </p>

            <ol class="passos">${passos}</ol>

            <ul class="pedido-status-itens">${itens}</ul>

            <div class="pedido-status-total">
                <span>Total</span>
                <strong>${formatarPreco(pedido.total)}</strong>
            </div>
        `;

        lista.appendChild(cartao);
    });
}

function abrirStatus() {

    renderizarStatus();

    if (!$("modal-status").open) {
        $("modal-status").showModal();
    }
}

$("abrir-status").addEventListener("click", abrirStatus);

$("fechar-status").addEventListener("click", () => {
    $("modal-status").close();
});

$("pedir-mais").addEventListener("click", () => {
    $("modal-status").close();
});

// Consulta periódica (só enquanto a página está visível, para poupar bateria e dados).
function agendarStatus() {

    clearTimeout(temporizadorStatus);

    temporizadorStatus = setTimeout(async () => {

        if (!document.hidden) {
            await atualizarStatus();
        }

        agendarStatus();

    }, INTERVALO_STATUS);
}

document.addEventListener("visibilitychange", () => {

    if (!document.hidden) {
        atualizarStatus();
    }
});


// =========================================
// 17. NOTIFICAÇÕES
// =========================================

function mostrarNotificacao(mensagem) {

    const notificacao = $("notificacao");

    clearTimeout(tempoNotificacao);

    notificacao.textContent = mensagem;

    notificacao.hidden = false;

    tempoNotificacao = setTimeout(() => {

        notificacao.hidden = true;

    }, 3000);
}


// =========================================
// 18. INICIALIZAÇÃO DO SISTEMA
// =========================================

async function iniciar() {

    if (!tokenMesa) {
        avisarMesa(
            "Abra o cardápio pelo QR Code da sua mesa para poder fazer o pedido."
        );
    }

    if (await carregarCardapio()) {

        ajustarComandaSalva();

        renderizarProdutos();

        atualizarComanda();
    }

    await atualizarStatus();

    agendarStatus();
}

$("recarregar-cardapio").addEventListener("click", iniciar);

iniciar();
