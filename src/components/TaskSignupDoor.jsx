import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { enterTaskDoor, taskDoor } from '../lib/taskReturn.js';

/** Remembers the task, once, and hands the visitor to the sign-up page. */
function ToSignup({ from }) {
  const navigate = useNavigate();
  useEffect(() => {
    // The task is what they chose last: a checkout they left earlier must not
    // take its place on the sign-up page or after it.
    clearBuyIntent();
    enterTaskDoor(from);
    navigate('/signup', { replace: true, state: { from } });
  }, [from, navigate]);
  return null;
}

/**
 * Stands before the routes and acts on the practice-test overview only. Most
 * visitors without a session arrive there from an exam page or a guide and have
 * no account yet, so they meet the sign-up page that names the overview (with
 * "Log in" on it) instead of a bare log-in form. It opens nothing: whoever is
 * signed in goes on to the route's guard, which decides as before. The writing
 * tasks need no door: they open without an account (WritingRoute.jsx).
 */
export default function TaskSignupDoor({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  // Somebody whose session ended while the app was open has an account: the guard sends them to /login.
  const wasSignedIn = useRef(false);
  if (user) wasSignedIn.current = true;

  if (!loading && !user && !wasSignedIn.current && taskDoor(location)?.kind === 'tests') {
    return <ToSignup from={location} />;
  }
  return children;
}
