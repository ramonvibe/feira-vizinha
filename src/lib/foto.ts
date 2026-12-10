import imageCompression from 'browser-image-compression'

// Foto do celular → até 800 px, WebP de até ~150 KB (RNF03: telas leves em internet fraca).
// No modo demonstração a foto fica guardada no próprio aparelho (data URL); em produção iria para o Storage.
export async function prepararFoto(arquivo: File): Promise<string> {
  const leve = await imageCompression(arquivo, { maxWidthOrHeight: 800, maxSizeMB: 0.15, fileType: 'image/webp', useWebWorker: true })
  return await imageCompression.getDataUrlFromFile(leve)
}
