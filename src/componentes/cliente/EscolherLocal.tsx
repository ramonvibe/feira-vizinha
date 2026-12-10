import { useState } from 'react'
import { listarBairros, localDoBairro, localPorGps, mensagemDe } from '../../dados/api'
import { useDados } from '../../lib/dados'
import { definirLocal, useLocal } from '../../lib/local'
import { IconeAlvo, IconeAvancar, IconeCheck, IconePino } from '../icones'
import { Esqueleto } from '../ui'

/**
 * GPS (simulado) ou bairro da lista. Na primeira visita o botão de GPS é o destaque da tela;
 * na troca de bairro ele vira secundário.
 */
export function EscolherLocal({ destaque, aoEscolher }: { destaque: boolean; aoEscolher?: () => void }) {
  const bairros = useDados(() => listarBairros(), [])
  const { local } = useLocal()
  const [procurando, setProcurando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function usarGps() {
    setErro(null)
    setProcurando(true)
    try {
      definirLocal(await localPorGps())
      aoEscolher?.()
    } catch (e) {
      setErro(mensagemDe(e) + ' Escolha o bairro na lista.')
    } finally {
      setProcurando(false)
    }
  }

  function escolher(nome: string) {
    const novo = localDoBairro(nome)
    if (!novo) return
    definirLocal(novo)
    aoEscolher?.()
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" className={`btn ${destaque ? 'btn-marca' : 'btn-linha'} w-full disabled:opacity-80`} onClick={usarGps} disabled={procurando} aria-busy={procurando}>
        <span className={procurando ? 'animate-pulse' : ''}><IconeAlvo tamanho={22} /></span>
        {procurando ? 'Procurando você…' : 'Usar minha localização'}
      </button>
      <p className="sr-only" aria-live="polite">{procurando ? 'Procurando sua localização' : ''}</p>
      {erro && <p role="alert" className="text-sm font-semibold text-ruim">{erro}</p>}

      <div className="flex items-center gap-3 text-sm font-bold text-suave" aria-hidden="true">
        <span className="divisor flex-1" /> ou escolha o bairro <span className="divisor flex-1" />
      </div>

      {bairros.carregando ? (
        <Esqueleto linhas={4} altura="h-12" />
      ) : (
        <ul aria-label="Bairros atendidos" className="-mx-1 flex flex-col">
          {(bairros.dados ?? []).map((b) => {
            const atual = local?.bairro === b.nome
            return (
              <li key={b.nome}>
                <button
                  type="button"
                  onClick={() => escolher(b.nome)}
                  aria-current={atual ? 'true' : undefined}
                  className="flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl px-3 text-left font-bold transition-colors hover:bg-papel-2"
                >
                  <span className={atual ? 'text-marca' : 'text-fraco'}><IconePino tamanho={20} /></span>
                  <span className="flex-1">{b.nome}</span>
                  {atual ? (
                    <span className="inline-flex items-center gap-1 text-sm text-marca"><IconeCheck tamanho={18} /> Você está aqui</span>
                  ) : (
                    <span className="text-fraco"><IconeAvancar tamanho={18} /></span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
