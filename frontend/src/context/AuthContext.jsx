import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from "../api/authApi";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isInitializing, setIsInitializing] = useState(() =>
    Boolean(getStoredToken())
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsInitializing(false);
      return;
    }

    let active = true;
    getCurrentUser()
      .then((profile) => {
        if (active) {
          setUser(profile);
          setSessionExpired(false);
        }
      })
      .catch((err) => {
        if (active) {
          clearStoredToken();
          setUser(null);
          if (err?.status === 401) {
            setSessionExpired(true);
          }
        }
      })
      .finally(() => {
        if (active) setIsInitializing(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setSessionExpired(true);
    };
    window.addEventListener("mailmate:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("mailmate:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = async (credentials) => {
    const res = await loginUser(credentials);
    setStoredToken(res.access_token);
    setUser(res.user);
    setSessionExpired(false);
    return res.user;
  };

  const register = async (payload) => {
    const res = await registerUser(payload);
    setStoredToken(res.access_token);
    setUser(res.user);
    setSessionExpired(false);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        sessionExpired,
        clearSessionExpired,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
