import { connected } from "@/lib/config";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(
  connected ? SUPABASE_URL : "https://unconfigured.invalid",
  connected ? SUPABASE_PUBLISHABLE_KEY : "offline",
  {
    global: connected
      ? {}
      : {
          fetch: async () =>
            new Response(
              JSON.stringify({
                message: "Connect Supabase to use account features.",
              }),
              { status: 503, headers: { "Content-Type": "application/json" } },
            ),
        },
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);
