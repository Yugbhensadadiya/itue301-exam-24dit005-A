import { createContext, useContext, useState } from 'react';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    customer: null,
    token: null,
    role: null,
  });

  const login = (credentials) => {
    if (!credentials) return;

    const { customer, token = 'session-token', role = 'customer' } = credentials;
    setAuth({
      customer: customer ?? null,
      token: token ?? null,
      role: role ?? 'customer',
    });
  };

  const logout = () => {
    setAuth({
      customer: null,
      token: null,
      role: null,
    });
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
