import type { ReactNode } from 'react'

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <p role="status" className="py-10 text-center text-lg text-suave">
      {texto}
    </p>
  )
}

// Esqueleto estático (sem animação) para a lista de vendedores.
export function EsqueletoLista() {
  return (
    <div role="status" aria-label="Carregando vendedores" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="vidro flex items-center gap-4 p-4">
          <div className="h-16 w-16 shrink-0 rounded-full bg-creme-2" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-5 w-2/3 rounded bg-creme-2" />
            <div className="h-4 w-1/2 rounded bg-creme-2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function Erro({ texto, aoTentar }: { texto: string; aoTentar?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl bg-ruim-suave p-4 text-ruim">
      <p className="font-semibold">{texto}</p>
      {aoTentar && (
        <button type="button" className="btn btn-vidro mt-3" onClick={aoTentar}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

// Mensagem de status ou erro: a região aria-live fica sempre no DOM para o leitor de tela avisar.
export function Aviso({ tipo, children }: { tipo: 'erro' | 'ok'; children?: ReactNode }) {
  const cor = tipo === 'erro' ? 'bg-ruim-suave text-ruim' : 'bg-bom-suave text-bom'
  return (
    <div aria-live="polite">
      {children ? <p className={`rounded-2xl p-3 font-semibold ${cor}`}>{children}</p> : null}
    </div>
  )
}
