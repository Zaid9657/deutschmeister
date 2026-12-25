import { useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ProtectedRoute from './ProtectedRoute';

/**
 * The guard of /schreiben. A visitor without an account reads the task and
 * writes; the page keeps the text on the device and asks for the account when
 * the text is to be assessed (SchreibenPage, WritingAccountAsk). Everybody else
 * goes through ProtectedRoute as before: while the session is being read, signed
 * in, and when a session ended on this page (that person has an account and
 * goes to the log-in).
 */
export default function WritingRoute({ children }) {
  const { user, loading } = useAuth();
  const wasSignedIn = useRef(false);
  if (user) wasSignedIn.current = true;
  if (!user && !loading && !wasSignedIn.current) return children;
  return <ProtectedRoute>{children}</ProtectedRoute>;
}
