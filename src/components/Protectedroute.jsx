import { Navigate } from 'react-router-dom';

// Component untuk protect route yang butuh login
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  
  // Kalau tidak ada token, redirect ke login
  if (!token) {
    return <Navigate to="/" replace />;
  }
  
  // Kalau ada token, tampilkan component
  return children;
};

export default ProtectedRoute;