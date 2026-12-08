import { createContext, useContext, useState } from 'react';

const AUTH_STORAGE_KEY = 'swiftparcel_auth';

const loadStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.customer) {
      return {
        customer: parsed.customer,
        token: parsed.token,
        role: parsed.role || parsed.customer.role || null,
      };
    }
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
  return { customer: null, token: null, role: null };
};

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStoredAuth);

  const login = (customerOrPayload, tokenArg, roleArg) => {
    let nextAuth;

    if (
      customerOrPayload &&
      typeof customerOrPayload === 'object' &&
      tokenArg === undefined &&
      'token' in customerOrPayload
    ) {
      nextAuth = {
        customer: customerOrPayload.customer ?? null,
        token: customerOrPayload.token ?? null,
        role: customerOrPayload.role ?? customerOrPayload.customer?.role ?? null,
      };
    } else {
      nextAuth = {
        customer: customerOrPayload ?? null,
        token: tokenArg ?? null,
        role: roleArg ?? customerOrPayload?.role ?? null,
      };
    }

    setAuth(nextAuth);

    if (nextAuth.token && nextAuth.customer) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const logout = () => {
    setAuth({
      customer: null,
      token: null,
      role: null,
    });
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
