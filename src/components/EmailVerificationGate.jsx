import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { buyIntentFromSearch } from '../lib/buyIntent.js';

const EmailVerificationGate = ({ children }) => {
  const { user, isEmailVerified } = useAuth();
  const location = useLocation();
  const buy = buyIntentFromSearch(location.search);

  if (user && !isEmailVerified) {
    return <Navigate to={buy ? `/verify-email?buy=${encodeURIComponent(buy)}` : '/verify-email'} replace />;
  }

  return children;
};

export default EmailVerificationGate;
