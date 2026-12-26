import { Navigate, useLocation } from 'react-router-dom';

// Consume the sign-in handoff once, even if the lookup timed out. A manual
// dashboard visit or a delayed response must not pull the learner away.
export default function ResumeEntry({ href, lang }) {
  const { pathname, state, search, hash } = useLocation();
  const handoff = (!search && state?.resumeLesson) || search === '?resume=1';
  if (!handoff || pathname !== '/dashboard' || hash) return null;
  const ui = href && ['ar', 'en'].includes(lang) ? (href.includes('?') ? '&' : '?') + 'ui=' + lang : '';
  return <Navigate replace to={href ? href + ui : pathname} />;
}
