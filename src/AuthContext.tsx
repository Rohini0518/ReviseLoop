import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createClient, User, Session } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables");
}

export const supabase = createClient(supabaseUrl, supabaseKey);

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: { full_name: string } | null;
  loading: boolean;
  sendEmailOTP: (email: string) => Promise<{ error: Error | null }>;
  verifyEmailOTP: (email: string, token: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<{ full_name: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // ✅ Get current session
    const getSession = async () => {
      const { data } = await supabase.auth.getSession();

      if (!isMounted) return;

      setSession(data.session);
      setUser(data.session?.user ?? null);

      if (data.session?.user) {
        await fetchProfile(data.session.user.id);
      }

      setLoading(false);
    };

    getSession();

    // ✅ Listen for auth changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;

      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ✅ Send OTP
  const sendEmailOTP = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true }
    });

    return { error: error as Error | null };
  };

  // ✅ Verify OTP
  const verifyEmailOTP = async (email: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email'
    });

    return { error: error as Error | null };
  };

  // ✅ Sign out
  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  // ✅ Refresh profile manually
  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        sendEmailOTP,
        verifyEmailOTP,
        signOut,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ✅ Custom hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}





// import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
// import { createClient, User, Session } from '@supabase/supabase-js';

// // Initialize Supabase
// export const supabase = createClient(
//   import.meta.env.VITE_SUPABASE_URL,
//   import.meta.env.VITE_SUPABASE_ANON_KEY
// );

// interface AuthContextType {
//   user: User | null;
//   session: Session | null;
//   profile: { full_name: string } | null;
//   loading: boolean;
//   sendEmailOTP: (email: string) => Promise<{ error: Error | null }>;
//   verifyEmailOTP: (email: string, token: string) => Promise<{ error: Error | null }>;
//   signOut: () => Promise<void>;
//   refreshProfile: () => Promise<void>;
// }

// const AuthContext = createContext<AuthContextType | undefined>(undefined);

// export function AuthProvider({ children }: { children: ReactNode }) {
//   const [user, setUser] = useState<User | null>(null);
//   const [session, setSession] = useState<Session | null>(null);
//   const [profile, setProfile] = useState<{ full_name: string } | null>(null);
//   const [loading, setLoading] = useState(true);

//   // Fetch profile (Name)
//   const fetchProfile = async (userId: string) => {
//     try {
//       const { data, error } = await supabase
//         .from('profiles')
//         .select('full_name')
//         .eq('id', userId)
//         .single();

//       if (error) throw error;
//       if (data) setProfile(data);
//     } catch (error) {
//       console.error('Error fetching profile:', error);
//     }
//   };

//   useEffect(() => {
//     // Get current session
//     supabase.auth.getSession().then(({ data }) => {
//       setSession(data.session);
//       setUser(data.session?.user ?? null);

//       if (data.session?.user) {
//         fetchProfile(data.session.user.id);
//       }

//       setLoading(false);
//     });

//     // Listen for auth state changes
//     const { data: { subscription } } = supabase.auth.onAuthStateChange(
//       (_event, session) => {
//         setSession(session);
//         setUser(session?.user ?? null);

//         if (session?.user) {
//           fetchProfile(session.user.id);
//         } else {
//           setProfile(null);
//         }

//         setLoading(false);
//       }
//     );

//     return () => subscription.unsubscribe();
//   }, []);

//   // Send Email OTP
//   const sendEmailOTP = async (email: string) => {
//     const { error } = await supabase.auth.signInWithOtp({
//       email,
//       options: { shouldCreateUser: true }
//     });

//     return { error: error as Error | null };
//   };

//   // Verify Email OTP
//   const verifyEmailOTP = async (email: string, token: string) => {
//     const { error } = await supabase.auth.verifyOtp({
//       email,
//       token,
//       type: 'email'
//     });

//     return { error: error as Error | null };
//   };

//   const signOut = async () => {
//     await supabase.auth.signOut();
//   };

//   const refreshProfile = async () => {
//     if (user) {
//       await fetchProfile(user.id);
//     }
//   };

//   return (
//     <AuthContext.Provider
//       value={{
//         user,
//         session,
//         profile,
//         loading,
//         sendEmailOTP,
//         verifyEmailOTP,
//         signOut,
//         refreshProfile
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   );
// }

// export function useAuth() {
//   const context = useContext(AuthContext);
//   if (context === undefined) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// }


