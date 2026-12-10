// Dados de exemplo do modo demonstração. TODOS fictícios (pessoas, lojas, telefones e endereços).
// Gerados em relação a "agora", para o painel sempre ter pedidos de hoje e da semana.
import type {
  Avaliacao,
  Bairro,
  Categoria,
  Evento,
  Notificacao,
  Pedido,
  PedidoItem,
  Perfil,
  Produto,
  StatusPedido,
  Vendedor,
  VendedorLocal,
} from '../lib/tipos'

export interface Usuario extends Perfil {
  senha: string
}

export interface Estado {
  versao: number
  usuarios: Usuario[]
  bairros: Bairro[]
  vendedores: Vendedor[]
  locais: VendedorLocal[]
  produtos: Produto[]
  pedidos: Pedido[]
  avaliacoes: Avaliacao[]
  notificacoes: Notificacao[]
  favoritos: { usuario_id: string; vendedor_id: string }[]
  eventos: Evento[]
  proximoNumero: number
}

export const VERSAO_SEMENTE = 3
export const SENHA_DEMO = 'feira123'

// Centro de Vila Nova: onde o cliente de teste mora. 1 km de latitude ≈ 0,0089932°; de longitude (8° S) ≈ 0,009081°.
const CENTRO = { lat: -8.05, lng: -34.9 }
const KM_LAT = 0.0089932
const KM_LNG = 0.009081
const em = (norte: number, leste: number) => ({ lat: CENTRO.lat + norte * KM_LAT, lng: CENTRO.lng + leste * KM_LNG })

const BAIRROS: Bairro[] = [
  { nome: 'Vila Nova', ...em(0, 0) },
  { nome: 'Alto da Feira', ...em(1.5, 0) },
  { nome: 'Jardim das Mangueiras', ...em(0, 1.8) },
  { nome: 'Beira-Rio', ...em(-2, 0) },
  { nome: 'Morada do Sol', ...em(3.4, 0) },
]

interface SementeVendedor {
  id: string
  email: string
  dono: string
  nome_loja: string
  bairro: string
  categoria: Categoria
  historia: string
  horario: string
  desde: string
  capa: string
  pos: [number, number] // km ao norte, km a leste do centro de Vila Nova
  produtos: [slug: string, nome: string, descricao: string, preco: number, unidade: string, quantidade: number][]
}

const VENDEDORES: SementeVendedor[] = [
  {
    id: 'v-marta', email: 'marta@feira.test', dono: 'Dona Marta', nome_loja: 'Marmitas da Dona Marta', bairro: 'Vila Nova',
    categoria: 'Comida', desde: '2011', horario: 'Seg a sáb, das 10h às 14h', capa: 'marmita-frango', pos: [0.5, 0],
    historia: 'Aprendi a cozinhar com a minha avó, no fogão a lenha. Hoje faço marmita todo dia de manhã, com feijão de corda, verdura da horta do Seu Antônio e tempero de casa. Quem prova, volta.',
    produtos: [
      ['marmita-frango', 'Marmita de frango com legumes', 'Arroz, feijão de corda, frango assado e legumes refogados. 700 g.', 18, 'marmita', 12],
      ['marmita-carne-de-sol', 'Marmita de carne de sol', 'Carne de sol acebolada, macaxeira cozida, arroz e vinagrete.', 22, 'marmita', 8],
      ['feijoada', 'Feijoada no pote (sábado)', 'Feijoada completa, 500 g, com farofa e couve à parte.', 20, 'pote', 1],
      ['suco-caju', 'Suco de caju', 'Feito na hora com caju do sítio. Garrafa de 500 ml.', 6, 'garrafa', 15],
    ],
  },
  {
    id: 'v-julia', email: 'julia@feira.test', dono: 'Júlia', nome_loja: 'Doces da Júlia', bairro: 'Vila Nova',
    categoria: 'Doces', desde: '2019', horario: 'Todos os dias, das 13h às 20h', capa: 'bolo-pote-chocolate', pos: [1.2, 0.1],
    historia: 'Comecei vendendo bolo de pote na porta da escola para pagar a faculdade. Hoje faço encomendas para aniversários e festas do bairro inteiro.',
    produtos: [
      ['bolo-pote-chocolate', 'Bolo de pote de chocolate', 'Massa de chocolate, brigadeiro cremoso e granulado. 250 ml.', 8, 'pote', 9],
      ['bolo-pote-ninho', 'Bolo de pote de ninho', 'Massa branca com creme de leite ninho. 250 ml.', 8, 'pote', 1],
      ['brigadeiro', 'Brigadeiro (cento)', 'Brigadeiro tradicional enrolado à mão, para festa.', 90, 'cento', 0],
      ['bolo-cenoura', 'Bolo de cenoura com chocolate', 'Bolo inteiro, 20 cm, com cobertura de chocolate.', 35, 'bolo', 3],
    ],
  },
  {
    id: 'v-antonio', email: 'antonio@feira.test', dono: 'Seu Antônio', nome_loja: 'Horta do Seu Antônio', bairro: 'Alto da Feira',
    categoria: 'Horta', desde: '1998', horario: 'Ter, qui e sáb, das 6h às 11h', capa: 'alface', pos: [1.5, 0],
    historia: 'Planto no quintal de casa, sem veneno, do jeito que meu pai ensinou. Colho de manhã cedinho e entrego fresquinho. Galinha solta, ovo de verdade.',
    produtos: [
      ['alface', 'Alface crespa (pé)', 'Colhida no dia. Sem agrotóxico.', 3, 'pé', 20],
      ['coentro', 'Coentro (molho)', 'Molho grande, cheiroso.', 2.5, 'molho', 25],
      ['tomate', 'Tomate (kg)', 'Tomate maduro do quintal.', 7, 'kg', 10],
      ['macaxeira', 'Macaxeira descascada (kg)', 'Já descascada e lavada, pronta para cozinhar.', 6, 'kg', 8],
      ['ovos', 'Ovos caipira (dúzia)', 'Das galinhas soltas no terreiro.', 14, 'dúzia', 6],
      ['mel', 'Mel de abelha (500 g)', 'Mel puro de um apicultor vizinho.', 30, 'pote', 4],
    ],
  },
  {
    id: 'v-bia', email: 'bia@feira.test', dono: 'Bia', nome_loja: 'Tapiocaria da Bia', bairro: 'Vila Nova',
    categoria: 'Comida', desde: '2021', horario: 'Seg a sex, das 6h às 10h e das 16h às 20h', capa: 'tapioca', pos: [0.3, 0.05],
    historia: 'Fiquei desempregada na pandemia e fui para a calçada com uma frigideira. A tapioca virou o café da manhã da rua.',
    produtos: [
      ['tapioca', 'Tapioca de queijo coalho', 'Goma fresca com queijo coalho derretido. Opção com coco.', 9, 'un', 30],
      ['cuscuz', 'Cuscuz com ovo', 'Cuscuz de milho com ovo frito e manteiga da terra.', 10, 'prato', 20],
    ],
  },
  {
    id: 'v-biu', email: 'biu@feira.test', dono: 'Seu Biu', nome_loja: 'Salgados do Biu', bairro: 'Vila Nova',
    categoria: 'Comida', desde: '2005', horario: 'Ter a dom, das 15h às 21h', capa: 'coxinha', pos: [0.1, 0.8],
    historia: 'Frito salgado há vinte anos no mesmo ponto. Massa feita em casa, recheio caprichado e óleo trocado todo dia.',
    produtos: [
      ['coxinha', 'Coxinha de frango (cento)', 'Coxinha de festa, massa de batata, frango com catupiry.', 70, 'cento', 5],
      ['pastel', 'Pastel de carne', 'Pastel grande de feira, carne moída temperada.', 6, 'un', 40],
      ['empada', 'Empada de frango', 'Massa que desmancha, recheio cremoso.', 5, 'un', 25],
    ],
  },
  {
    id: 'v-lourdes', email: 'lourdes@feira.test', dono: 'Dona Lourdes', nome_loja: 'Pães e Bolos da Lourdes', bairro: 'Jardim das Mangueiras',
    categoria: 'Doces', desde: '2014', horario: 'Seg a sáb, das 5h às 9h', capa: 'pao-caseiro', pos: [0, 1.8],
    historia: 'Acordo às 3h para o pão sair quentinho. Receita de família, fermentação natural e muito carinho.',
    produtos: [
      ['pao-caseiro', 'Pão caseiro', 'Pão de forma caseiro, 500 g, fermentação natural.', 12, 'un', 10],
      ['bolo-milho', 'Bolo de milho verde', 'Bolo cremoso de milho, inteiro.', 25, 'bolo', 4],
    ],
  },
  {
    id: 'v-cida', email: 'cida@feira.test', dono: 'Cida', nome_loja: 'Artesanato da Cida', bairro: 'Alto da Feira',
    categoria: 'Artesanato', desde: '2016', horario: 'Encomendas pelo app', capa: 'tapete-croche', pos: [2.2, -0.6],
    historia: 'Faço crochê desde os 12 anos. Cada peça leva dias e sai única. Aceito encomenda de cor e tamanho.',
    produtos: [
      ['tapete-croche', 'Tapete de crochê redondo', '80 cm, barbante cru. Cores sob encomenda.', 45, 'un', 3],
      ['pano-prato', 'Kit 3 panos de prato bordados', 'Algodão, bordado à mão.', 30, 'kit', 6],
      ['bolsa-palha', 'Bolsa de palha', 'Trançada à mão, alça de couro.', 60, 'un', 2],
    ],
  },
  {
    id: 'v-neide', email: 'neide@feira.test', dono: 'Dona Neide', nome_loja: 'Costura da Neide', bairro: 'Morada do Sol',
    categoria: 'Serviços', desde: '1993', horario: 'Seg a sex, das 8h às 17h', capa: 'barra-calca', pos: [3.4, 0],
    historia: 'Trinta anos de máquina de costura. Faço barra, ajuste e conserto, e devolvo como nova.',
    produtos: [
      ['barra-calca', 'Barra de calça', 'Barra simples ou italiana. Pronta em até 2 dias.', 15, 'serviço', 10],
      ['ajuste-vestido', 'Ajuste de vestido', 'Cintura, alça e comprimento.', 30, 'serviço', 6],
      ['troca-ziper', 'Troca de zíper', 'Calça, saia ou jaqueta.', 18, 'serviço', 8],
    ],
  },
  {
    id: 'v-ze', email: 'ze@feira.test', dono: 'Seu Zé', nome_loja: 'Consertos do Zé', bairro: 'Morada do Sol',
    categoria: 'Serviços', desde: '2002', horario: 'Seg a sáb, das 8h às 18h', capa: 'ventilador', pos: [4.1, 0.6],
    historia: 'Eletricista aposentado. Conserto ventilador, liquidificador e faço pequena instalação. Preço justo e sem enrolação.',
    produtos: [
      ['ventilador', 'Conserto de ventilador', 'Troca de motor, hélice ou chave. Orçamento na hora.', 40, 'serviço', 5],
      ['chuveiro', 'Instalação de chuveiro', 'Chuveiro elétrico, com material à parte.', 50, 'serviço', 4],
    ],
  },
]

const CLIENTES: [id: string, email: string, nome: string, bairro: string][] = [
  ['c-ana', 'ana@feira.test', 'Ana Souza', 'Vila Nova'],
  ['c-bruno', 'bruno@feira.test', 'Bruno Lima', 'Vila Nova'],
  ['c-lucas', 'lucas@feira.test', 'Lucas Ferreira', 'Alto da Feira'],
  ['c-rita', 'rita@feira.test', 'Rita Albuquerque', 'Vila Nova'],
]
// Nomes só para o histórico de pedidos (não fazem login).
const VIZINHOS = ['Carla Menezes', 'Seu Raimundo', 'Priscila Rocha', 'Joana Silva', 'Edson Barros', 'Fátima Lopes', 'Diego Araújo',
  'Márcia Cavalcanti', 'Wellington Dias', 'Socorro Nunes', 'Thiago Moura', 'Luana Pires', 'Gilberto Sá', 'Patrícia Melo']

const COMENTARIOS: Record<string, string[]> = {
  'v-marta': ['Tempero de vó mesmo. Virei cliente fixo no almoço.', 'Marmita bem servida e quentinha.', 'A carne de sol é a melhor do bairro.', 'Chegou certinho na hora combinada.', 'Comida caseira de verdade, sem exagero no sal.'],
  'v-julia': ['O bolo de pote de ninho é viciante.', 'Encomendei para o aniversário do meu filho, sucesso!', 'Doce na medida, muito caprichado.', 'Júlia é super atenciosa.'],
  'v-antonio': ['Verdura fresquinha, dura a semana toda.', 'Ovo caipira de gema laranjinha.', 'Seu Antônio é um amor de pessoa.', 'Melhor que de supermercado.'],
  'v-bia': ['Tapioca no capricho, saio todo dia antes do trabalho.', 'O cuscuz com ovo salva minha manhã.', 'Rápida e simpática.'],
  'v-biu': ['Coxinha sequinha e recheada.', 'Pastel enorme, vale cada centavo.', 'Pedi cento para festa, todo mundo elogiou.'],
  'v-lourdes': ['Pão quentinho às 6h, perfeito.', 'O bolo de milho é igual ao da minha mãe.'],
  'v-cida': ['Tapete lindo, ficou perfeito na sala.', 'Trabalho delicado, dá para ver o cuidado.'],
  'v-neide': ['Barra perfeita, nem parece que mexeu.', 'Ajustou meu vestido de formatura em 1 dia.'],
  'v-ze': ['Ventilador voltou funcionando como novo.', 'Honesto, cobrou menos do que eu esperava.'],
}

// Gerador pseudoaleatório com semente fixa: a demonstração é sempre igual.
function prng(semente: number) {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function fotoDe(slug: string): string {
  return `/fotos/${slug}.webp`
}

export function gerarSemente(agora = new Date()): Estado {
  const r = prng(20261204)
  const escolher = <T,>(lista: readonly T[]): T => lista[Math.floor(r() * lista.length)]
  const iso = (d: Date) => d.toISOString()
  const diasAtras = (dias: number, hora: number, minuto = 0) => {
    const d = new Date(agora)
    d.setDate(d.getDate() - dias)
    d.setHours(hora, minuto, 0, 0)
    return d
  }
  const inicio = iso(diasAtras(400, 9))

  const usuarios: Usuario[] = [
    ...CLIENTES.map(([id, email, nome, bairro]) => ({ id, email, nome, bairro, papel: 'cliente' as const, senha: SENHA_DEMO, criado_em: inicio })),
    ...VENDEDORES.map((v) => ({ id: v.id, email: v.email, nome: v.dono, bairro: v.bairro, papel: 'vendedor' as const, senha: SENHA_DEMO, criado_em: inicio })),
  ]

  const vendedores: Vendedor[] = VENDEDORES.map((v) => ({
    id: v.id, nome_loja: v.nome_loja, dono: v.dono, bairro: v.bairro, categoria: v.categoria, historia: v.historia,
    whatsapp: `55819000${String(VENDEDORES.indexOf(v) + 1).padStart(5, '0')}`, foto_url: fotoDe(v.capa),
    horario: v.horario, desde: v.desde, criado_em: inicio,
  }))

  const locais: VendedorLocal[] = VENDEDORES.map((v, i) => ({
    vendedor_id: v.id, endereco: `Rua Fictícia ${String.fromCharCode(65 + i)}, ${(i + 1) * 10}`, ...em(v.pos[0], v.pos[1]),
  }))

  const produtos: Produto[] = VENDEDORES.flatMap((v) =>
    v.produtos.map(([slug, nome, descricao, preco, unidade, quantidade]) => ({
      id: `p-${slug}`, vendedor_id: v.id, nome, descricao, preco, unidade, categoria: v.categoria, quantidade,
      foto_url: fotoDe(slug), criado_em: inicio,
    })),
  )

  const pedidos: Pedido[] = []
  const avaliacoes: Avaliacao[] = []
  let numero = 1

  const novoPedido = (
    vendedorId: string,
    clienteId: string,
    clienteNome: string,
    quando: Date,
    status: StatusPedido,
    itens: PedidoItem[],
  ): Pedido => {
    const v = vendedores.find((x) => x.id === vendedorId)!
    const passos: StatusPedido[] =
      status === 'recusado' ? ['recebido', 'recusado'] : (['recebido', 'aceito', 'pronto', 'entregue'] as StatusPedido[]).slice(0, ['recebido', 'aceito', 'pronto', 'entregue'].indexOf(status) + 1)
    const historico = passos.map((s, i) => ({ status: s, em: iso(new Date(quando.getTime() + i * (12 + Math.floor(r() * 25)) * 60000)) }))
    const total = Math.round(itens.reduce((s, i) => s + i.preco * 100 * i.quantidade, 0)) / 100
    const p: Pedido = {
      id: `ped-${String(numero).padStart(4, '0')}`, numero: numero++, cliente_id: clienteId, cliente_nome: clienteNome,
      vendedor_id: vendedorId, vendedor_nome: v.nome_loja, status, itens, total, retirada: r() < 0.6 ? 'retirar' : 'entregar',
      observacao: '', historico, avaliado: false, criado_em: iso(quando),
    }
    pedidos.push(p)
    return p
  }

  const itensAleatorios = (vendedorId: string): PedidoItem[] => {
    const lista = produtos.filter((p) => p.vendedor_id === vendedorId)
    const qtdItens = 1 + Math.floor(r() * Math.min(2, lista.length))
    const usados = new Set<string>()
    const itens: PedidoItem[] = []
    for (let k = 0; k < qtdItens; k++) {
      const p = escolher(lista)
      if (usados.has(p.id)) continue
      usados.add(p.id)
      const quantidade = p.preco >= 40 ? 1 : 1 + Math.floor(r() * 3)
      itens.push({ produto_id: p.id, nome: p.nome, preco: p.preco, quantidade })
    }
    return itens
  }

  // Histórico de 21 dias para todos os vendedores (Dona Marta é a vendedora da demonstração: tem mais movimento).
  for (const v of VENDEDORES) {
    const porDia = v.id === 'v-marta' ? [3, 7] : v.categoria === 'Serviços' || v.categoria === 'Artesanato' ? [0, 1] : [1, 3]
    for (let dia = 21; dia >= 1; dia--) {
      const n = porDia[0] + Math.floor(r() * (porDia[1] - porDia[0] + 1))
      for (let k = 0; k < n; k++) {
        const quando = diasAtras(dia, 9 + Math.floor(r() * 10), Math.floor(r() * 60))
        const status: StatusPedido = r() < 0.06 ? 'recusado' : 'entregue'
        const p = novoPedido(v.id, `viz-${Math.floor(r() * 99)}`, escolher(VIZINHOS), quando, status, itensAleatorios(v.id))
        if (status === 'entregue' && r() < 0.28) {
          const nota = r() < 0.72 ? 5 : r() < 0.8 ? 4 : 3
          avaliacoes.push({
            id: `av-${avaliacoes.length + 1}`, vendedor_id: v.id, pedido_id: p.id, cliente_nome: p.cliente_nome.split(' ')[0] === 'Seu' ? p.cliente_nome : p.cliente_nome.split(' ')[0],
            nota, comentario: escolher(COMENTARIOS[v.id]), criado_em: p.historico[p.historico.length - 1].em,
          })
          p.avaliado = true
        }
      }
    }
  }

  // Pedidos de hoje da Dona Marta, em todos os status (o painel abre com trabalho de verdade).
  const pm = (slug: string, q: number): PedidoItem => {
    const p = produtos.find((x) => x.id === `p-${slug}`)!
    return { produto_id: p.id, nome: p.nome, preco: p.preco, quantidade: q }
  }
  const hojeMin = (minAtras: number) => new Date(agora.getTime() - minAtras * 60000)
  novoPedido('v-marta', 'viz-1', 'Carla Menezes', hojeMin(190), 'entregue', [pm('marmita-frango', 2)])
  novoPedido('v-marta', 'viz-2', 'Seu Raimundo', hojeMin(150), 'entregue', [pm('marmita-carne-de-sol', 1), pm('suco-caju', 1)])
  novoPedido('v-marta', 'viz-3', 'Edson Barros', hojeMin(95), 'pronto', [pm('marmita-frango', 1)])
  novoPedido('v-marta', 'c-rita', 'Rita Albuquerque', hojeMin(60), 'aceito', [pm('marmita-carne-de-sol', 2)])
  const novo1 = novoPedido('v-marta', 'c-lucas', 'Lucas Ferreira', hojeMin(14), 'recebido', [pm('marmita-frango', 1), pm('suco-caju', 2)])
  novo1.observacao = 'Sem cebola, por favor. Pego às 12h30.'
  const novo2 = novoPedido('v-marta', 'viz-4', 'Joana Silva', hojeMin(6), 'recebido', [pm('marmita-carne-de-sol', 1)])
  novo2.retirada = 'entregar'

  // Pedidos da Ana (cliente da demonstração).
  const pj = (slug: string, q: number) => pm(slug, q)
  const anaPronto = novoPedido('v-julia', 'c-ana', 'Ana Souza', hojeMin(75), 'pronto', [pj('bolo-pote-chocolate', 2)])
  const anaMarta = novoPedido('v-marta', 'c-ana', 'Ana Souza', diasAtras(3, 12, 10), 'entregue', [pj('marmita-frango', 1)])
  anaMarta.avaliado = true
  avaliacoes.push({ id: `av-${avaliacoes.length + 1}`, vendedor_id: 'v-marta', pedido_id: anaMarta.id, cliente_nome: 'Ana', nota: 5, comentario: 'Parece comida de mãe. Já indiquei para o trabalho todo.', criado_em: iso(diasAtras(3, 14)) })
  novoPedido('v-antonio', 'c-ana', 'Ana Souza', diasAtras(1, 8, 30), 'entregue', [pj('alface', 2), pj('ovos', 1)])

  pedidos.sort((a, b) => b.criado_em.localeCompare(a.criado_em))

  const notificacoes: Notificacao[] = [
    { id: 'n-1', usuario_id: 'v-marta', tipo: 'pedido_novo', titulo: 'Pedido novo #' + String(novo2.numero).padStart(4, '0'), texto: 'Joana Silva pediu 1 marmita de carne de sol.', link: '/painel/pedidos', lida: false, criado_em: novo2.criado_em },
    { id: 'n-2', usuario_id: 'v-marta', tipo: 'pedido_novo', titulo: 'Pedido novo #' + String(novo1.numero).padStart(4, '0'), texto: 'Lucas Ferreira pediu 1 marmita de frango e 2 sucos.', link: '/painel/pedidos', lida: false, criado_em: novo1.criado_em },
    { id: 'n-3', usuario_id: 'v-marta', tipo: 'estoque', titulo: 'Última feijoada', texto: 'Só resta 1 feijoada no pote. Quer aumentar o estoque?', link: '/painel/estoque', lida: true, criado_em: iso(hojeMin(240)) },
    { id: 'n-4', usuario_id: 'c-ana', tipo: 'status', titulo: 'Seu pedido está pronto', texto: 'Doces da Júlia: 2 bolos de pote de chocolate. Combine a retirada.', link: `/pedido/${anaPronto.id}`, lida: false, criado_em: anaPronto.historico[anaPronto.historico.length - 1].em },
  ]

  return {
    versao: VERSAO_SEMENTE,
    usuarios,
    bairros: BAIRROS,
    vendedores,
    locais,
    produtos,
    pedidos,
    avaliacoes,
    notificacoes,
    favoritos: [
      { usuario_id: 'c-ana', vendedor_id: 'v-marta' },
      { usuario_id: 'c-ana', vendedor_id: 'v-antonio' },
    ],
    eventos: [],
    proximoNumero: numero,
  }
}
