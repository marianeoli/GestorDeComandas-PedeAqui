"use strict";

// Gera um QR Code por mesa. O código de cada mesa (qr_token) vem do banco, pela API (exige login).
const $ = id => document.getElementById(id);
const campoEndereco = $("endereco");
const avisoEndereco = $("aviso-endereco");
const erroQr = $("erro-qr");
const grade = $("grade-qr");
let mesas = [];

// Endereço padrão: o index.html que fica na pasta acima desta página.
campoEndereco.value = new URL("../index.html", location.href).href;

function mostrar(elemento, texto) {
  elemento.textContent = texto;
  elemento.hidden = !texto;
}

// Monta o endereço final de uma mesa: <endereço do cardápio>?mesa=<token>
function enderecoDaMesa(base, token) {
  const url = new URL(base);
  url.searchParams.set("mesa", token);
  return url.href;
}

function desenhar() {
  grade.replaceChildren();
  mostrar(avisoEndereco, "");

  if (typeof qrcode === "undefined") {
    mostrar(erroQr, "A biblioteca de QR Code não foi carregada (arquivo js/vendor/qrcode.js). " +
      "Copie de novo a pasta PedeAqui mais recente para o htdocs e aperte Ctrl+F5.");
    return;
  }
  if (mesas.length === 0) {
    mostrar(erroQr, "Nenhuma mesa cadastrada no banco (tabela mesas).");
    return;
  }

  let base;
  try {
    base = new URL(campoEndereco.value.trim());
    if (base.protocol !== "http:" && base.protocol !== "https:") throw new Error();
  } catch {
    mostrar(avisoEndereco, "Digite o endereço completo, começando por http:// ou https://");
    return;
  }

  if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(base.hostname)) {
    mostrar(
      avisoEndereco,
      "Atenção: \"" + base.hostname + "\" só funciona neste computador. Para o celular do cliente abrir, " +
      "troque pelo IP deste computador na rede (ex.: 192.168.0.10) ou pelo endereço do site na internet."
    );
  }

  for (const mesa of mesas) {
    const link = enderecoDaMesa(base.href, mesa.qr_token);
    const qr = qrcode(0, "M");
    qr.addData(link);
    qr.make();

    const cartao = document.createElement("article");
    cartao.className = "cartao-qr";

    const imagem = document.createElement("div");
    imagem.className = "qr";
    imagem.setAttribute("role", "img");
    imagem.setAttribute("aria-label", `QR Code da mesa ${mesa.numero}`);
    imagem.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); // SVG gerado pela biblioteca

    const titulo = document.createElement("h3");
    titulo.textContent = `Mesa ${mesa.numero}`;
    const instrucao = document.createElement("p");
    instrucao.className = "instrucao-qr";
    instrucao.textContent = "Aponte a câmera do celular para fazer seu pedido";
    const texto = document.createElement("p");
    texto.className = "link-qr";
    texto.textContent = link;

    cartao.append(imagem, titulo, instrucao, texto);
    grade.append(cartao);
  }
}

async function carregar() {
  try {
    const resposta = await fetch("../api/painel_mesas.php", { cache: "no-store" });
    let dados = null;
    try { dados = await resposta.json(); } catch { /* tratado abaixo */ }

    if (resposta.status === 401) {
      mostrar(erroQr, "Entre no painel da equipe primeiro e depois volte a esta página.");
      return;
    }
    if (resposta.status === 404) {
      mostrar(erroQr, "O arquivo api/painel_mesas.php não existe no servidor. " +
        "Copie de novo a pasta PedeAqui mais recente para o htdocs e aperte Ctrl+F5.");
      return;
    }
    if (!resposta.ok || dados === null) {
      mostrar(erroQr, dados?.erro ?? "Não foi possível carregar as mesas. Abra o site pelo Apache (http://localhost/PedeAqui/...).");
      return;
    }
    mostrar(erroQr, "");
    mesas = dados.mesas;
    desenhar();
  } catch {
    mostrar(erroQr, "Sem conexão com o servidor.");
  }
}

campoEndereco.addEventListener("input", desenhar);
$("imprimir").addEventListener("click", () => window.print());
carregar();
