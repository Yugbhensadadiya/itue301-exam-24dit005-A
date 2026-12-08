import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, requiredRole }) {
  const { customer, token, role } = useAuth();
  const isAuthenticated = Boolean(token && customer);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}

export default ProtectedRoute;
