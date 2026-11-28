
// =========================================
// CARÁPIO - CANTINA DA ROSE
// =========================================

const produtos = [

    // =====================================
    // LANCHES
    // =====================================

    {
        id: 1,
        nome: "X-Rose Especial",
        categoria: "lanches",
        descricao: "Hambúrguer artesanal de 180g, queijo cheddar, alface, tomate, cebola caramelizada e molho da casa.",
        preco: 28.90,
        imagem: "assets/imagens/x-rose.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Bacon extra", preco: 3.00 },
            { id: 2, nome: "Queijo duplo", preco: 2.50 },
            { id: 3, nome: "Ovo frito", preco: 2.00 },
            { id: 4, nome: "Hambúrguer extra", preco: 8.00 }
        ]
    },

    {
        id: 2,
        nome: "Misto Quente Artesanal",
        categoria: "lanches",
        descricao: "Pão especial, presunto defumado, queijo mussarela e manteiga de ervas.",
        preco: 18.50,
        imagem: "assets/imagens/misto-quente.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Queijo extra", preco: 2.50 },
            { id: 2, nome: "Presunto extra", preco: 2.50 },
            { id: 3, nome: "Ovo frito", preco: 2.00 }
        ]
    },

    {
        id: 3,
        nome: "Frango Grelhado",
        categoria: "lanches",
        descricao: "Filé de frango grelhado, alface americana, tomate, cebola e maionese especial.",
        preco: 24.90,
        imagem: "assets/imagens/frango-grelhado.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Bacon extra", preco: 3.00 },
            { id: 2, nome: "Queijo extra", preco: 2.50 },
            { id: 3, nome: "Frango extra", preco: 6.00 }
        ]
    },

    {
        id: 4,
        nome: "X-Bacon",
        categoria: "lanches",
        descricao: "Hambúrguer artesanal, bacon crocante, queijo cheddar e molho especial.",
        preco: 26.90,
        imagem: "assets/imagens/x-bacon.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Bacon extra", preco: 3.00 },
            { id: 2, nome: "Queijo duplo", preco: 2.50 },
            { id: 3, nome: "Ovo frito", preco: 2.00 }
        ]
    },


    // =====================================
    // BEBIDAS
    // =====================================

    {
        id: 5,
        nome: "Suco Natural de Laranja",
        categoria: "bebidas",
        descricao: "Suco de laranjas frescas, preparado na hora. Copo de 400 ml.",
        preco: 9.90,
        imagem: "assets/imagens/suco-laranja.jpg",
        disponivel: true,
        adicionais: []
    },

    {
        id: 6,
        nome: "Limonada Suíça",
        categoria: "bebidas",
        descricao: "Limonada cremosa e refrescante, preparada com limões frescos. Copo de 400 ml.",
        preco: 10.90,
        imagem: "assets/imagens/limonada.jpg",
        disponivel: true,
        adicionais: []
    },

    {
        id: 7,
        nome: "Refrigerante",
        categoria: "bebidas",
        descricao: "Refrigerante gelado em lata de 350 ml.",
        preco: 6.50,
        imagem: "assets/imagens/refrigerante.jpg",
        disponivel: true,
        adicionais: []
    },

    {
        id: 8,
        nome: "Café Cremoso",
        categoria: "bebidas",
        descricao: "Café quentinho com uma deliciosa espuma cremosa.",
        preco: 7.90,
        imagem: "assets/imagens/cafe.jpg",
        disponivel: true,
        adicionais: []
    },


    // =====================================
    // PORÇÕES
    // =====================================

    {
        id: 9,
        nome: "Batata Frita Crocante",
        categoria: "porcoes",
        descricao: "Porção de batatas fritas douradas e crocantes, perfeita para compartilhar.",
        preco: 19.90,
        imagem: "assets/imagens/batata-frita.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Cheddar", preco: 4.00 },
            { id: 2, nome: "Bacon", preco: 4.00 },
            { id: 3, nome: "Molho especial", preco: 2.00 }
        ]
    },

    {
        id: 10,
        nome: "Porção de Frango",
        categoria: "porcoes",
        descricao: "Pedaços de frango empanados, crocantes e acompanhados de molho da casa.",
        preco: 29.90,
        imagem: "assets/imagens/porcao-frango.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Molho barbecue", preco: 2.50 },
            { id: 2, nome: "Molho especial", preco: 2.00 }
        ]
    },


    // =====================================
    // SOBREMESAS
    // =====================================

    {
        id: 11,
        nome: "Bolinho de Chuva",
        categoria: "sobremesas",
        descricao: "Bolinhos caseiros, macios e polvilhados com açúcar e canela.",
        preco: 12.90,
        imagem: "assets/imagens/bolinho-chuva.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Doce de leite", preco: 3.00 },
            { id: 2, nome: "Chocolate", preco: 3.00 }
        ]
    },

    {
        id: 12,
        nome: "Brownie com Sorvete",
        categoria: "sobremesas",
        descricao: "Brownie de chocolate acompanhado de uma bola de sorvete de creme.",
        preco: 17.90,
        imagem: "assets/imagens/brownie.jpg",
        disponivel: true,

        adicionais: [
            { id: 1, nome: "Calda de chocolate", preco: 2.00 },
            { id: 2, nome: "Bola de sorvete extra", preco: 4.00 }
        ]
    }

];


// =========================================
// NOMES DAS CATEGORIAS
// =========================================

const categorias = {
    todos: "Todos",
    lanches: "Lanches",
    bebidas: "Bebidas",
    porcoes: "Porções",
    sobremesas: "Sobremesas"
};
