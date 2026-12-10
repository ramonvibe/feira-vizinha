// Logo: toldo de barraca de feira sobre uma casinha (a feira do bairro).
export function Logo({ tamanho = 36 }: { tamanho?: number }) {
  return <img src="/icone.svg" alt="" width={tamanho} height={tamanho} className="shrink-0 rounded-[28%]" style={{ width: tamanho, height: tamanho }} />
}

/** Nome em duas cores, peso 900 (assinatura da marca). */
export function NomeMarca({ className = '' }: { className?: string }) {
  return (
    <span className={`font-black tracking-[-.04em] ${className}`}>
      <span className="text-marca">Feira</span> <span>Vizinha</span>
    </span>
  )
}
