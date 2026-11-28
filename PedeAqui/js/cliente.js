
// =========================================
// PEDEAQUI - MÓDULO DO CLIENTE
// =========================================


// =========================================
// 1. VARIÁVEIS E CONFIGURAÇÕES
// =========================================

const $ = id => document.getElementById(id);

const numeroMesa = $("numero-mesa").textContent.trim();
const chaveComanda = `pedeaqui_comanda_${numeroMesa}`;

let categoriaAtual = "todos";
let produtoSelecionado = null;
let quantidade = 1;
let adicionaisSelecionados = [];
let indiceEdicao = null;
let tempoNotificacao;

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
        .replace(/[\u0300-\u036f]/g, "");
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


// =========================================
// 3. RENDERIZAÇÃO DO CARDÁPIO
// =========================================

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
// 4. PESQUISA E CATEGORIAS
// =========================================

$("pesquisa").addEventListener("input", renderizarProdutos);

document.querySelectorAll(".categoria").forEach(botao => {

    botao.addEventListener("click", () => {

        document.querySelectorAll(".categoria")
            .forEach(item => {
                item.classList.remove("ativa");
            });

        botao.classList.add("ativa");

        categoriaAtual = botao.dataset.categoria;

        renderizarProdutos();
    });
});


// =========================================
// 5. ABRIR PRODUTO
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
// 6. ADICIONAIS E PERSONALIZAÇÃO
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
// 7. OBSERVAÇÕES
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
// 8. QUANTIDADE E SUBTOTAL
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
// 9. ADICIONAR À COMANDA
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
// 10. FECHAR MODAL DO PRODUTO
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
// 11. ATUALIZAR BARRA DA COMANDA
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
// 12. VISUALIZAR COMANDA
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
// 13. EDITAR E REMOVER PRODUTOS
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
// 14. CONFIRMAR PEDIDO
// =========================================

$("enviar-pedido").addEventListener("click", () => {

    if (comanda.length === 0) return;

    const pedido = {

        id: globalThis.crypto?.randomUUID?.()
            || String(Date.now()),

        mesa: numeroMesa,

        itens: comanda.map(item => ({ ...item })),

        total: calcularTotalComanda(),

        status: "recebido",

        criadoEm: new Date().toISOString()
    };

    // Armazenamento temporário dos pedidos.
    // Posteriormente será substituído por uma API.

    try {

        const pedidos = JSON.parse(
            localStorage.getItem("pedeaqui_pedidos") || "[]"
        );

        pedidos.push(pedido);

        localStorage.setItem(
            "pedeaqui_pedidos",
            JSON.stringify(pedidos)
        );

    } catch {

        alert("Não foi possível registrar o pedido. Tente novamente.");

        return;
    }

    console.log("Pedido registrado:", pedido);

    comanda = [];

    salvarComanda();

    atualizarComanda();

    $("modal-comanda").close();

    mostrarNotificacao("Pedido registrado com sucesso!");
});


// =========================================
// 15. NOTIFICAÇÕES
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
// 16. INICIALIZAÇÃO DO SISTEMA
// =========================================

renderizarProdutos();

atualizarComanda();

console.log("PedeAqui - Sistema inicializado.");
