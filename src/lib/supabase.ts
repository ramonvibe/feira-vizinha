import { createClient } from '@supabase/supabase-js'

// VITE_SUPABASE_URL="/" = mesma origem do site (o Vite repassa para a Supabase local; usado no túnel cloudflared)
export const supabase = createClient(
  new URL(import.meta.env.VITE_SUPABASE_URL as string, location.origin).origin,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
)
