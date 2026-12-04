import { ItemCardapio } from "../App";

export const CATEGORIAS = ["Lanches", "Bebidas", "Porções", "Sobremesas"];

export const ITENS: ItemCardapio[] = [
  {
    id: "1",
    nome: "X-Rose Especial",
    descricao: "Hambúrguer artesanal 180g, queijo cheddar, alface, tomate, cebola caramelizada e molho da casa",
    preco: 28.9,
    categoria: "Lanches",
    imagem: "https://images.unsplash.com/photo-1520072959219-c595dc870360?w=400&h=300&fit=crop&auto=format",
    extras: ["Bacon extra", "Queijo duplo", "Ovo frito", "Alho frito"],
  },
  {
    id: "2",
    nome: "Misto Quente Artesanal",
    descricao: "Pão de forma especial, presunto defumado, queijo mussarela e manteiga de ervas",
    preco: 18.5,
    categoria: "Lanches",
    imagem: "https://images.unsplash.com/photo-1596662951482-0c4ba74a6df6?w=400&h=300&fit=crop&auto=format",
    extras: ["Tomate", "Orégano", "Queijo duplo"],
  },
  {
    id: "3",
    nome: "Frango Grelhado",
    descricao: "Filé de frango grelhado temperado, alface americana, tomate, cebola e maionese temperada",
    preco: 24.9,
    categoria: "Lanches",
    imagem: "https://images.unsplash.com/photo-1600891964751-dc0cc8611e47?w=400&h=300&fit=crop&auto=format",
    extras: ["Bacon", "Queijo cheddar", "Pimenta jalapeño"],
  },
  {
    id: "4",
    nome: "Suco Natural de Laranja",
    descricao: "Suco feito na hora com laranjas selecionadas, 400ml",
    preco: 9.9,
    categoria: "Bebidas",
    imagem: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=300&fit=crop&auto=format",
    extras: ["Com gengibre", "Com menta", "Sem açúcar"],
  },
  {
    id: "5",
    nome: "Limonada Suíça",
    descricao: "Limão siciliano, leite condensado, creme de leite e bastante gelo, 500ml",
    preco: 12.9,
    categoria: "Bebidas",
    imagem: "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop&auto=format",
    extras: ["Com hortelã", "Versão diet"],
  },
  {
    id: "6",
    nome: "Batata Frita Crocante",
    descricao: "Batatas rústicas fritas em óleo fresco, temperadas com sal grosso e ervas finas, porção 300g",
    preco: 19.9,
    categoria: "Porções",
    imagem: "https://images.unsplash.com/photo-1625683279315-8222ae8af27a?w=400&h=300&fit=crop&auto=format",
    extras: ["Cheddar cremoso", "Bacon bits", "Páprica defumada"],
  },
  {
    id: "7",
    nome: "Bolinho de Chuva",
    descricao: "Bolinhos caseiros quentinhos com canela e açúcar, acompanha doce de leite, porção com 8 unidades",
    preco: 16.9,
    categoria: "Sobremesas",
    imagem: "https://images.unsplash.com/photo-1700835880369-a8e1eb918474?w=400&h=300&fit=crop&auto=format",
    extras: ["Doce de leite extra", "Nutella"],
  },
];
