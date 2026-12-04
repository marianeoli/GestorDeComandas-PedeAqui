// A entrada da equipe usa a mesma interface do cardápio e abre o painel pela meta tag da página.
const bundle = document.createElement("script");
bundle.src = new URL("cliente.js", document.currentScript.src).href;
document.head.append(bundle);
