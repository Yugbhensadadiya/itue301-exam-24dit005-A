import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(token && customer);
  const displayName = customer?.name || customer?.email || customer;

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

      {isAuthenticated && (
        <>
          <nav className="navbar-links" aria-label="Primary navigation">
            {role === 'customer' && (
              <>
                <NavLink
                  to="/book"
                  className={({ isActive }) =>
                    isActive ? 'nav-link active' : 'nav-link'
                  }
                >
                  Book Parcel
                </NavLink>
                <NavLink
                  to="/my-parcels"
                  className={({ isActive }) =>
                    isActive ? 'nav-link active' : 'nav-link'
                  }
                >
                  My Parcels
                </NavLink>
              </>
            )}

            {role === 'agent' && (
              <NavLink
                to="/agent"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                Agent Panel
              </NavLink>
            )}
          </nav>

          <div className="navbar-user">
            <span className="user-badge">
              {displayName} ({role})
            </span>
            <button
              type="button"
              className="btn btn-nav-logout"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </>
      )}
    </header>
  );
}

export default NavBar;
