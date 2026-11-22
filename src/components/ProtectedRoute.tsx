import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    // While loading, render nothing or a loading indicator
    return null;
  }

  // If user is authenticated, render the protected route's content
  return user ? <Outlet /> : <Navigate to="/" />;
}