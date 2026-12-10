import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicEnv,
  getSupabaseServiceRoleKey,
} from "@/lib/supabase/env";

/**
 * Stub WebSocket untuk Node.js < 22 saat Realtime tidak dipakai di klien admin server-side.
 */
class UnusedServerRealtimeSocket {}

/**
 * Klien admin dengan hak bypass RLS.
 * HANYA boleh diimpor di API Route atau modul server, JANGAN PERNAH di komponen klien.
 */
export function createSupabaseAdminClient() {
  const { url } = getSupabasePublicEnv();
  const serviceKey = getSupabaseServiceRoleKey();

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    ...(typeof globalThis.WebSocket === "function"
      ? {}
      : {
          realtime: {
            transport:
              UnusedServerRealtimeSocket as unknown as typeof WebSocket,
          },
        }),
  });
}
