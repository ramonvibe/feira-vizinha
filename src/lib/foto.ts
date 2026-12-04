import { supabase } from './supabase'

// Comprime no celular (internet ruim) e sobe em fotos/<uid>/<uuid>.webp. Devolve a URL pública.
export async function enviarFoto(arquivo: File, uid: string): Promise<string> {
  // carregado só quando o vendedor envia foto: o cliente não baixa esse código (RNF03)
  const { default: imageCompression } = await import('browser-image-compression')
  const comprimida = await imageCompression(arquivo, {
    maxWidthOrHeight: 800,
    maxSizeMB: 0.2,
    fileType: 'image/webp',
    useWebWorker: true,
  })
  const caminho = `${uid}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage
    .from('fotos')
    .upload(caminho, comprimida, { contentType: 'image/webp' })
  if (error) throw error
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl
}
