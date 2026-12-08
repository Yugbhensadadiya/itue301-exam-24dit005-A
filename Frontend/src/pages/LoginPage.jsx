import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const [customerName, setCustomerName] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const { customer, token, role: currentRole, login, logout } = useAuth();
  const navigate = useNavigate();

  const isAuthenticated = Boolean(token && customer);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = customerName.trim();

    if (!trimmedName) {
      setError('Please enter your name or email.');
      return;
    }

    setError('');
    login({
      customer: trimmedName,
      token: `local-token-${role}`,
      role,
    });

    navigate(role === 'agent' ? '/agent' : '/my-parcels');
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>SwiftParcel Login</h1>
        <p className="page-subtitle">
          Sign in to book parcels, track shipments, or access agent tools.
        </p>

        {isAuthenticated ? (
          <div className="session-box">
            <p>
              Signed in as <strong>{customer}</strong> ({currentRole}).
            </p>
            <div className="button-group">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  navigate(currentRole === 'agent' ? '/agent' : '/my-parcels')
                }
              >
                Continue
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={logout}
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="customerName">Customer / User Name</label>
              <input
                id="customerName"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Aarav Patel"
              />
            </div>

            <div className="form-field">
              <label htmlFor="role">Role</label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="customer">Customer</option>
                <option value="agent">Agent</option>
              </select>
            </div>

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="btn btn-primary">
              Login
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default LoginPage;
