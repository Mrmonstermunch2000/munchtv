import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { hasSupabaseConfig, supabase } from '@/lib/supabase';
import { tenantId, tenantSessionStorageKey } from '@/lib/tenant';
import { setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';

function decodeSessionId(session: Session | null) {
  if (!session?.access_token) return null;

  try {
    const payload = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.session_id || payload.sid || null;
  } catch {
    return null;
  }
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  sessionId: string | null;
  tenantId: string;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setBaseUrl(import.meta.env.VITE_API_BASE_URL || null);

    if (!hasSupabaseConfig) {
      setAuthTokenGetter(async () => null);
      setLoading(false);
      return;
    }

    // Inject token to API client
    setAuthTokenGetter(async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || null;
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentSessionId = decodeSessionId(session);
      setSession(session);
      setSessionId(currentSessionId);
      setUser(session?.user || null);
      localStorage.setItem(tenantSessionStorageKey, JSON.stringify({
        tenantId,
        sessionId: currentSessionId,
        userId: session?.user?.id || null,
        updatedAt: new Date().toISOString(),
      }));
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentSessionId = decodeSessionId(session);
      setSession(session);
      setSessionId(currentSessionId);
      setUser(session?.user || null);
      localStorage.setItem(tenantSessionStorageKey, JSON.stringify({
        tenantId,
        sessionId: currentSessionId,
        userId: session?.user?.id || null,
        updatedAt: new Date().toISOString(),
      }));
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, sessionId, tenantId, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
