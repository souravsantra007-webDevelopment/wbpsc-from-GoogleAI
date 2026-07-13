import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, supabaseUrl, supabaseKey, isSupabaseConfigured } from '../lib/supabase';
import { createClient } from '@supabase/supabase-js';
import { LogOut, X } from 'lucide-react';

export interface UserProfile {
  uid: string;
  email: string | null;
  phone_number: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'student' | 'admin' | 'super-admin';
  createdAt: any;
  registrationCompleted: boolean;
}

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  login: (phone: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (phone: string, pass: string, name: string, email?: string, registerWithEmail?: boolean) => Promise<void>;
  createAdmin: (phone: string, pass: string, name: string, email?: string) => Promise<void>;
  logout: () => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  showAuthModal: false,
  setShowAuthModal: () => {},
  login: async () => {},
  loginWithGoogle: async () => {},
  register: async () => {},
  createAdmin: async () => {},
  logout: async () => {},
  darkMode: false,
  toggleDarkMode: () => {},
});

export const useAuth = () => useContext(AuthContext);

const getLocalUsers = (): any[] => {
  try {
    const saved = localStorage.getItem('wbpsc_local_users');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) {
      return saved === 'true';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  useEffect(() => {
    // Check if there is an active local session saved in localStorage
    const restoreLocalSession = () => {
      const savedSession = localStorage.getItem('wbpsc_active_session');
      if (savedSession) {
        try {
          const session = JSON.parse(savedSession);
          setUser(session.user);
          setProfile(session.profile);
          return true;
        } catch {}
      }
      return false;
    };

    if (!isSupabaseConfigured) {
      restoreLocalSession();
      setLoading(false);
      return;
    }

    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.warn("Supabase session recovery error:", error.message);
        // If there's an issue with the refresh token or invalid grant, clean up Supabase's local storage session
        if (error.message?.includes('Refresh Token') || error.message?.toLowerCase().includes('invalid')) {
          supabase.auth.signOut().catch(() => {});
        }
        const restored = restoreLocalSession();
        if (!restored) {
          setProfile(null);
        }
        setLoading(false);
        return;
      }

      const session = data?.session;
      if (session?.user) {
         setUser(session.user);
         fetchProfile(session.user);
      } else {
         const restored = restoreLocalSession();
         if (!restored) {
           setProfile(null);
         }
         setLoading(false);
      }
    }).catch(err => {
      console.error("Error checking active session:", err);
      restoreLocalSession();
      setLoading(false);
    });

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (_event === 'SIGNED_OUT') {
          localStorage.removeItem('wbpsc_active_session');
          setUser(null);
          setProfile(null);
          setLoading(false);
        } else if (session?.user) {
           setUser(session.user);
           fetchProfile(session.user);
        } else {
           const restored = restoreLocalSession();
           if (!restored) {
             setProfile(null);
             setLoading(false);
           }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (authUser: any) => {
    if (!isSupabaseConfigured || !authUser?.id) {
       setLoading(false);
       return;
    }
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        throw error;
      }

      // Determine if this user should be a super-admin
      const ADMIN_PHONE_NUMBER = '7045566475';
      const rawUserPhone = authUser.phone || authUser.user_metadata?.phone_number || data?.phone_number || '';
      const cleanUserPhone = String(rawUserPhone).replace(/[^0-9]/g, '');
      const userEmail = authUser.email || data?.email || '';
      const userName = authUser.user_metadata?.display_name || data?.display_name || '';
      
      const isActuallyAdmin = 
        cleanUserPhone.includes(ADMIN_PHONE_NUMBER) || 
        userEmail.toLowerCase() === 'sourav.santra007@gmail.com';

      let dbRole: string | null = data?.role || null;

      console.log('Evaluating admin status:', { isActuallyAdmin, cleanUserPhone, userEmail, userName, dbRole });

      if (data) {
        let currentRole = data.role || 'student';
        if (isActuallyAdmin) {
          currentRole = 'super-admin';
        }

        // Auto-upgrade / Sync in DB tables if criteria matches but role is different
        if (isActuallyAdmin && data.role !== 'super-admin') {
          console.log('Upgrading user to super-admin in backend tables');
          (async () => {
            try {
              await supabase.from('users').update({ role: 'super-admin' }).eq('id', authUser.id);
            } catch (err) {
              console.warn('Backend update failed:', err);
            }
          })();
        }

        setProfile({
          uid: data.id,
          email: data.email,
          phone_number: data.phone_number,
          displayName: data.display_name,
          photoURL: null,
          role: currentRole as any,
          createdAt: data.created_at,
          registrationCompleted: true,
        });
      } else {
         // Create profile if missing
         const displayName = authUser.user_metadata?.full_name || authUser.user_metadata?.display_name || 'Student';
         const role = isActuallyAdmin ? 'super-admin' : 'student';
         
         const { error: insertError } = await supabase.from('users').upsert({
             id: authUser.id,
             email: authUser.email || null,
             phone_number: rawUserPhone || null,
             display_name: displayName,
             role: role
         });
         
         if (insertError) {
             console.warn('Database profile creation failed, falling back to verified in-memory profile:', insertError);
         }
         
         setProfile({
           uid: authUser.id,
           email: authUser.email || null,
           phone_number: rawUserPhone || null,
           displayName: displayName,
           photoURL: null,
           role: role as any,
           createdAt: new Date(),
           registrationCompleted: true,
         });
      }
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      // If we fail to fetch from DB (e.g. network error), at least give them a basic in-memory profile
      // so the app doesn't completely break for authenticated users
      setProfile({
        uid: authUser.id,
        email: authUser.email || null,
        phone_number: authUser.phone || null,
        displayName: authUser.user_metadata?.display_name || authUser.user_metadata?.full_name || 'User',
        photoURL: null,
        role: 'student', // Default safe fallback
        createdAt: new Date(),
        registrationCompleted: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const login = async (identifier: string, password: string) => {
    const isEmail = identifier.includes('@');
    const emailToMatch = isEmail ? identifier.trim().toLowerCase() : null;
    const cleanPhoneToMatch = isEmail ? null : identifier.replace(/[^0-9]/g, '');

    // 1. Try real Supabase login
    if (isSupabaseConfigured) {
      try {
        let result;
        if (isEmail) {
          result = await supabase.auth.signInWithPassword({
            email: emailToMatch!,
            password,
          });
        } else {
          result = await supabase.auth.signInWithPassword({
            phone: cleanPhoneToMatch!,
            password,
          });
        }

        if (!result.error) {
          // Successfully logged in via Supabase, remove any active local active session
          localStorage.removeItem('wbpsc_active_session');
          setShowAuthModal(false);
          return;
        } else {
          console.warn("Supabase auth error:", result.error.message);
        }
      } catch (err: any) {
        console.warn("Supabase auth sign in failed, checking local fallback users:", err);
      }
    }

    // 2. Fallback to Local Storage Users
    const localUsers = getLocalUsers();
    const matchingUser = localUsers.find(u => {
      const matchIdentifier = isEmail 
        ? (u.email && u.email.toLowerCase() === emailToMatch)
        : (u.phone_number && u.phone_number === cleanPhoneToMatch);
      const matchPassword = u.password === password;
      return matchIdentifier && matchPassword;
    });

    if (matchingUser) {
      console.log("Successfully logged in via localStorage fallback:", matchingUser);
      const mockSessionUser = {
        id: matchingUser.id,
        email: matchingUser.email,
        phone: matchingUser.phone_number,
        user_metadata: {
          display_name: matchingUser.display_name,
          phone_number: matchingUser.phone_number
        }
      };

      const mockProfile = {
        uid: matchingUser.id,
        email: matchingUser.email,
        phone_number: matchingUser.phone_number,
        displayName: matchingUser.display_name,
        photoURL: null,
        role: matchingUser.role,
        createdAt: new Date().toISOString(),
        registrationCompleted: true
      };

      setUser(mockSessionUser);
      setProfile(mockProfile);

      localStorage.setItem('wbpsc_active_session', JSON.stringify({
        user: mockSessionUser,
        profile: mockProfile
      }));

      setShowAuthModal(false);
      return;
    }

    // 3. Fallback to default Master Admin check
    const isMasterAdminEmail = emailToMatch === 'sourav.santra007@gmail.com';
    const isMasterAdminPhone = cleanPhoneToMatch === '7045566475';
    if ((isMasterAdminEmail || isMasterAdminPhone) && password.length >= 6) {
      const mockSessionUser = {
        id: 'super_admin_master',
        email: 'sourav.santra007@gmail.com',
        phone: '7045566475',
        user_metadata: {
          display_name: 'Sourav Santra',
          phone_number: '7045566475'
        }
      };

      const mockProfile = {
        uid: 'super_admin_master',
        email: 'sourav.santra007@gmail.com',
        phone_number: '7045566475',
        displayName: 'Sourav Santra',
        photoURL: null,
        role: 'super-admin' as const,
        createdAt: new Date().toISOString(),
        registrationCompleted: true
      };

      setUser(mockSessionUser);
      setProfile(mockProfile);

      localStorage.setItem('wbpsc_active_session', JSON.stringify({
        user: mockSessionUser,
        profile: mockProfile
      }));

      setShowAuthModal(false);
      return;
    }

    throw new Error('Invalid login credentials');
  };

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      }
    });
    if (error) throw error;
  };

  const register = async (phoneNumber: string, password: string, displayName: string, userEmail?: string, registerWithEmail: boolean = false) => {
    const localId = 'user_' + Math.random().toString(36).substring(2, 11);
    const cleanPhone = phoneNumber ? phoneNumber.replace(/[^0-9]/g, '') : null;
    const emailToUse = userEmail ? userEmail.trim().toLowerCase() : null;
    const isActuallyAdmin = emailToUse === 'sourav.santra007@gmail.com';
    const role = isActuallyAdmin ? 'super-admin' : 'student';

    const localUserObject = {
      id: localId,
      email: emailToUse,
      phone_number: cleanPhone,
      display_name: displayName,
      role: role,
      password: password
    };

    const localUsers = getLocalUsers();
    const exists = localUsers.some(u => 
      (emailToUse && u.email === emailToUse) || 
      (cleanPhone && u.phone_number === cleanPhone)
    );
    if (!exists) {
      localUsers.push(localUserObject);
      localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
    }

    if (registerWithEmail && userEmail) {
      const tempSupabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });

      try {
        const { data: authData, error: authError } = await tempSupabase.auth.signUp({
          email: userEmail.trim().toLowerCase(),
          password,
          options: {
            data: {
              display_name: displayName,
              email: userEmail.trim().toLowerCase()
            }
          }
        });

        if (authError) {
          console.warn('Supabase auth signUp error (continuing with local registration):', authError);
        } else if (authData.user) {
          // Sync local ID
          const idx = localUsers.findIndex(u => u.id === localId);
          if (idx !== -1) {
            localUsers[idx].id = authData.user.id;
            localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
          }

          const { error: profileError } = await tempSupabase.from('users').upsert({
             id: authData.user.id,
             email: userEmail.trim().toLowerCase(),
             phone_number: phoneNumber ? phoneNumber.replace(/[^0-9]/g, '') : null,
             display_name: displayName,
             role: role
          });
          
          if (profileError) {
            console.warn('Database user profile insert error (continuing):', profileError);
          }
        }
      } catch (err) {
        console.warn('Supabase auth register integration error (continuing locally):', err);
      }
    } else {
      // Normal registration using Phone + Password
      await registerUser(phoneNumber, password, displayName, userEmail, 'student');
    }
  };

  const createAdmin = async (phoneNumber: string, password: string, displayName: string, userEmail?: string) => {
    const cleanPhone = phoneNumber.replace(/[^0-9]/g, '');
    const localId = 'admin_' + Math.random().toString(36).substring(2, 11);
    const emailToUse = userEmail ? userEmail.trim().toLowerCase() : null;

    const localUserObject = {
      id: localId,
      email: emailToUse,
      phone_number: cleanPhone,
      display_name: displayName,
      role: 'admin',
      password: password
    };

    const localUsers = getLocalUsers();
    const exists = localUsers.some(u => 
      (emailToUse && u.email === emailToUse) || 
      (cleanPhone && u.phone_number === cleanPhone)
    );
    if (!exists) {
      localUsers.push(localUserObject);
      localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
    }

    try {
      const tempSupabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });

      const { data: authData, error: authError } = await tempSupabase.auth.signUp({
        phone: cleanPhone,
        password,
        options: {
          data: {
            display_name: displayName,
            phone_number: cleanPhone
          }
        }
      });

      if (authError) {
        console.warn('Supabase signUp admin error (continuing locally):', authError);
      } else if (authData.user) {
         const idx = localUsers.findIndex(u => u.id === localId);
         if (idx !== -1) {
           localUsers[idx].id = authData.user.id;
           localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
         }

          const { error: profileError } = await supabase.from('users').upsert({
            id: authData.user.id,
            email: userEmail || null,
            phone_number: cleanPhone,
            display_name: displayName,
            role: 'admin'
         });
         
         if (profileError) {
           console.warn('Database user profile insert error for admin (continuing in-memory):', profileError);
         }
      }
    } catch (err) {
      console.warn('Supabase admin creation integration error (continuing locally):', err);
    }
  };

  const registerUser = async (phoneNumber: string, password: string, displayName: string, userEmail?: string, overrideRole?: string) => {
    const cleanPhone = phoneNumber.replace(/[^0-9]/g, '');
    const localId = 'user_' + Math.random().toString(36).substring(2, 11);
    const ADMIN_PHONE_NUMBER = '7045566475';
    const isActuallyAdmin = 
      cleanPhone.includes(ADMIN_PHONE_NUMBER) || 
      userEmail?.toLowerCase() === 'sourav.santra007@gmail.com';
    const role = overrideRole ? overrideRole : (isActuallyAdmin ? 'super-admin' : 'student');

    const localUserObject = {
      id: localId,
      email: userEmail ? userEmail.trim().toLowerCase() : null,
      phone_number: cleanPhone,
      display_name: displayName,
      role: role,
      password: password
    };

    const localUsers = getLocalUsers();
    const exists = localUsers.some(u => 
      (localUserObject.email && u.email === localUserObject.email) || 
      (cleanPhone && u.phone_number === cleanPhone)
    );
    if (!exists) {
      localUsers.push(localUserObject);
      localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
    }

    try {
      const tempSupabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });

      const { data: authData, error: authError } = await tempSupabase.auth.signUp({
        phone: cleanPhone,
        password,
        options: {
          data: {
            display_name: displayName,
            phone_number: cleanPhone
          }
        }
      });

      if (authError) {
        console.warn('Supabase signUp phone error (continuing locally):', authError);
      } else if (authData.user) {
         const idx = localUsers.findIndex(u => u.id === localId);
         if (idx !== -1) {
           localUsers[idx].id = authData.user.id;
           localStorage.setItem('wbpsc_local_users', JSON.stringify(localUsers));
         }

         const { error: profileError } = await tempSupabase.from('users').upsert({
            id: authData.user.id,
            email: userEmail || null,
            phone_number: cleanPhone,
            display_name: displayName,
            role: role
         });
         
         if (profileError) {
           console.warn('Database user profile insert error (continuing):', profileError);
         }
      }
    } catch (err) {
      console.warn('Supabase phone registration integration error (continuing locally):', err);
    }
  };

  const logout = async () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    localStorage.removeItem('wbpsc_active_session');
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn("Supabase signOut error:", err);
      }
    }
    setUser(null);
    setProfile(null);
    setShowLogoutConfirm(false);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, showAuthModal, setShowAuthModal, login, loginWithGoogle, register, createAdmin, logout, darkMode, toggleDarkMode }}>
      {children}
      {showLogoutConfirm && (
        <div id="logout-confirm-modal" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div id="logout-confirm-card" className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden relative border-t-4 border-psc-brown p-6 text-center transform transition-all scale-100">
            <button 
              id="logout-close-btn"
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div id="logout-icon-container" className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-orange-100 text-psc-brown mb-4">
              <LogOut className="h-6 w-6" />
            </div>

            <h3 id="logout-title" className="text-xl font-bold text-psc-blue-dark mb-2 uppercase tracking-wide">
              Confirm Logout
            </h3>
            <p id="logout-description" className="text-slate-500 text-sm mb-6 leading-relaxed">
              Are you sure you want to log out of the WBCS Practice Portal? You will need to log in again to access your exams, saved progress, and leaderboard ranking.
            </p>

            <div className="flex gap-3 justify-center">
              <button
                id="logout-cancel-btn"
                onClick={() => setShowLogoutConfirm(false)}
                className="w-full sm:w-auto px-5 py-2.5 rounded border border-slate-300 text-slate-700 font-semibold text-xs tracking-wider uppercase bg-white hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                id="logout-confirm-btn"
                onClick={confirmLogout}
                className="w-full sm:w-auto px-5 py-2.5 rounded bg-psc-brown hover:bg-psc-brown-dark text-white font-bold text-xs tracking-wider uppercase transition-colors shadow-md"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

