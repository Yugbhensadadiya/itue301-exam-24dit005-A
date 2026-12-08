import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AGENT_EMAIL_SUFFIX = '@agent.gmail.com';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function LoginPage() {
  const [activeTab, setActiveTab] = useState('signin');

  // Sign In state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [signInError, setSignInError] = useState('');
  const [signInSuccess, setSignInSuccess] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [accountType, setAccountType] = useState('customer');
  const [signUpError, setSignUpError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  const {
    customer,
    token,
    role: currentRole,
    login,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const isAuthenticated = Boolean(token && customer);
  const displayName = customer?.name || customer?.email || customer;

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSignInError('');
    setSignInSuccess('');
    setSignUpError('');
  };

  const handleSignInSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = signInEmail.trim();

    setSignInSuccess('');

    if (!trimmedEmail || !signInPassword) {
      setSignInError('Email and password are required.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setSignInError('Please enter a valid email address.');
      return;
    }

    setSignInError('');
    setIsSigningIn(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          password: signInPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setSignInError(data.message || 'Invalid email or password.');
        return;
      }

      const authenticatedRole = data.customer?.role;
      login(data.customer, data.token, authenticatedRole);
      navigate(authenticatedRole === 'agent' ? '/agent' : '/my-parcels');
    } catch {
      setSignInError('Unable to connect to the server. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignUpSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = signUpEmail.trim();
    const trimmedPhone = phone.trim();
    const normalizedEmail = trimmedEmail.toLowerCase();

    if (accountType === 'agent') {
      setSignUpError(
        'Agent accounts must be created by the administrator and cannot be publicly registered.'
      );
      return;
    }

    if (!trimmedName || !trimmedEmail || !signUpPassword || !confirmPassword) {
      setSignUpError('All required fields must be filled.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setSignUpError('Please enter a valid email address.');
      return;
    }

    if (signUpPassword !== confirmPassword) {
      setSignUpError('Password and Confirm Password must match.');
      return;
    }

    if (normalizedEmail.endsWith(AGENT_EMAIL_SUFFIX)) {
      setSignUpError(
        'Agent email addresses cannot be used for customer registration.'
      );
      return;
    }

    setSignUpError('');
    setIsRegistering(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password: signUpPassword,
          phone: trimmedPhone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setSignUpError(data.message || 'Registration failed.');
        return;
      }

      setFullName('');
      setSignUpEmail('');
      setPhone('');
      setSignUpPassword('');
      setConfirmPassword('');
      setActiveTab('signin');
      setSignInEmail(data.customer?.email || trimmedEmail);
      setSignInPassword('');
      setSignInError('');
      setSignInSuccess('Account created successfully. Please sign in.');
    } catch {
      setSignUpError('Unable to connect to the server. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand-badge">SwiftParcel</span>
          <h1>Courier Booking &amp; Tracking</h1>
          <p className="auth-subtitle">
            Sign in to your account or create a new customer profile.
          </p>
        </div>

        {isAuthenticated ? (
          <div className="session-box">
            <p>
              Signed in as <strong>{displayName}</strong> ({currentRole}).
            </p>
            <div className="button-group">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  navigate(currentRole === 'agent' ? '/agent' : '/my-parcels')
                }
              >
                Continue to Dashboard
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
          <>
            <div
              className="auth-tabs"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'signin'}
                className={`auth-tab ${activeTab === 'signin' ? 'active' : ''}`}
                onClick={() => switchTab('signin')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'signup'}
                className={`auth-tab ${activeTab === 'signup' ? 'active' : ''}`}
                onClick={() => switchTab('signup')}
              >
                Sign Up
              </button>
            </div>

            {activeTab === 'signin' ? (
              <form
                onSubmit={handleSignInSubmit}
                className="form-stack"
                autoComplete="off"
                noValidate
              >
                {signInSuccess && (
                  <p className="form-success" role="status">
                    {signInSuccess}
                  </p>
                )}

                <div className="form-field">
                  <label htmlFor="signInEmail">Email</label>
                  <input
                    id="signInEmail"
                    type="email"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="Enter email"
                    autoComplete="off"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signInPassword">Password</label>
                  <div className="password-input-wrapper">
                    <input
                      id="signInPassword"
                      type={showSignInPassword ? 'text' : 'password'}
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="Enter password"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="toggle-password-btn"
                      onClick={() => setShowSignInPassword((prev) => !prev)}
                      aria-label={
                        showSignInPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showSignInPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {signInError && (
                  <p className="form-error" role="alert">
                    {signInError}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={isSigningIn}
                >
                  {isSigningIn ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleSignUpSubmit}
                className="form-stack"
                autoComplete="off"
                noValidate
              >
                <div className="form-field">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    autoComplete="off"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signUpEmail">Email</label>
                  <input
                    id="signUpEmail"
                    type="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="Enter email"
                    autoComplete="off"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="phone">Phone</label>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter phone number"
                    autoComplete="off"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signUpPassword">Password</label>
                  <div className="password-input-wrapper">
                    <input
                      id="signUpPassword"
                      type={showSignUpPassword ? 'text' : 'password'}
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="Enter password"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="toggle-password-btn"
                      onClick={() => setShowSignUpPassword((prev) => !prev)}
                      aria-label={
                        showSignUpPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showSignUpPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    id="confirmPassword"
                    type={showSignUpPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="accountType">Account Type</label>
                  <select
                    id="accountType"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                  >
                    <option value="customer">Customer</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>

                {signUpError && (
                  <p className="form-error" role="alert">
                    {signUpError}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={isRegistering}
                >
                  {isRegistering ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default LoginPage;
