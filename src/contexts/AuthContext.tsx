import { AuthContext } from "./useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const cache = useQueryClient();
  useEffect(() => {
    let previous: string;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (previous !== session?.user.id) {
        cache.clear();
        sessionStorage.removeItem("ChargeGo-chat-history");
      }
      previous = session?.user.id;
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [cache]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, loading, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};
