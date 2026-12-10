import { useEffect, useState } from 'react'
import { buscarVendedores, mensagemDe, type FiltroBusca } from '../../dados/api'
import { ler } from '../../dados/banco'
import { useAoVivo } from '../../lib/dados'
import type { VendedorBusca } from '../../lib/tipos'

interface Resposta {
  chave: string
  dados: VendedorBusca[] | null
  erro: string | null
}

/**
 * Busca de vendedores que se atualiza quando lojas, produtos ou avaliações mudam.
 * Não usa `useDados` de propósito: `buscarVendedores` grava um evento no banco a cada busca filtrada,
 * e o `useDados` recarrega a cada gravação (recarregaria para sempre). Aqui só os dados que mudam
 * o resultado disparam uma nova busca. A lista anterior fica na tela enquanto a nova chega.
 */
export function useBuscaVendedores(filtro: FiltroBusca) {
  const assinatura = useAoVivo(() => {
    const e = ler()
    return [
      e.vendedores.map((v) => v.id + v.nome_loja + v.bairro + v.categoria + (v.foto_url ?? '').length).join('|'),
      e.produtos.map((p) => p.id + p.nome + p.quantidade).join('|'),
      e.avaliacoes.length,
    ].join('#')
  })
  const [tentativa, setTentativa] = useState(0)
  const [resposta, setResposta] = useState<Resposta>({ chave: '', dados: null, erro: null })

  const { local, raioKm } = filtro
  const categoria = filtro.categoria ?? null
  const termo = filtro.termo ?? null
  const chave = JSON.stringify([local.lat, local.lng, raioKm, categoria, termo, assinatura, tentativa])

  useEffect(() => {
    let ativo = true
    buscarVendedores({ local, raioKm, categoria, termo }).then(
      (dados) => ativo && setResposta({ chave, dados, erro: null }),
      (e: unknown) => ativo && setResposta((r) => ({ chave, dados: r.dados, erro: mensagemDe(e) })),
    )
    return () => {
      ativo = false
    }
    // a chave já resume todas as dependências
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  return {
    dados: resposta.dados,
    erro: resposta.erro,
    buscando: resposta.chave !== chave,
    carregando: resposta.dados === null && !resposta.erro,
    recarregar: () => setTentativa((n) => n + 1),
  }
}
