import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(token && customer);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <Link to="/" className="brand-link">
          SwiftParcel
        </Link>
      </div>

      <nav className="navbar-links" aria-label="Primary navigation">
        <Link to="/" className="nav-link">
          Login
        </Link>
        <Link to="/book" className="nav-link">
          Book Parcel
        </Link>
        <Link to="/my-parcels" className="nav-link">
          My Parcels
        </Link>
        <Link to="/agent" className="nav-link">
          Agent Panel
        </Link>
      </nav>

      <div className="navbar-user">
        {isAuthenticated ? (
          <>
            <span className="user-badge">
              {customer} ({role})
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <span className="user-guest">Guest</span>
        )}
      </div>
    </header>
  );
}

export default NavBar;
