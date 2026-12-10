import { contasDemo } from '../../dados/api'

const curto = (email: string) => email.split('@')[0]

/** Atalhos do modo demonstração: discretos, mas claros de que é um protótipo com dados fictícios. */
export function ContasDemo({ aoEntrar }: { aoEntrar: (apelido: 'ana' | 'marta') => void }) {
  const outrosClientes = contasDemo.clientes.filter((e) => !e.startsWith('ana@')).map(curto)
  const outrosVendedores = contasDemo.vendedores.filter((e) => !e.startsWith('marta@')).map(curto)
  return (
    <section aria-labelledby="titulo-demo" className="flex flex-col gap-3 rounded-[1.5rem] border border-dashed border-linha-forte p-5">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-demo" className="text-[.75rem] font-black tracking-[.2em] text-suave uppercase">Contas de demonstração</h2>
        <p className="text-sm leading-relaxed text-suave">Este app é um protótipo. Pessoas, lojas e pedidos são fictícios e ficam só neste aparelho.</p>
      </div>
      <div className="flex flex-col gap-2">
        <button type="button" className="btn btn-linha btn-sm w-full" onClick={() => aoEntrar('ana')}>Entrar como Ana (cliente)</button>
        <button type="button" className="btn btn-linha btn-sm w-full" onClick={() => aoEntrar('marta')}>Entrar como Dona Marta (vendedora)</button>
      </div>
      <p className="text-[.8125rem] leading-relaxed text-fraco">
        Também dá para entrar com {outrosClientes.join(', ')} (clientes) ou {outrosVendedores.join(', ')} (vendedores), sempre
        com <span className="mono">@feira.test</span>. Senha de todas: <span className="mono font-bold text-suave">{contasDemo.senha}</span>
      </p>
    </section>
  )
}
