// Browser Supabase client. The practice/training database for this app: insumos, lotes, productos
// master y órdenes de producción se guardan acá (no en Base44, que no está disponible fuera de su
// propio hosting). Variables leídas en build-time por Vite (deben empezar con VITE_ para llegar al
// bundle del navegador — ver .env.example).
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY no configuradas. " +
      "La persistencia de órdenes, lotes e insumos no funcionará hasta configurarlas."
  );
}

export const supabase = createClient(supabaseUrl || "https://placeholder.supabase.co", supabaseAnonKey || "placeholder");
