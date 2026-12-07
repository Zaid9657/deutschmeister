import { useState } from 'react';
import { useSubscription } from '../contexts/SubscriptionContext';
import Button from './ui/Button.jsx';

// A failed account read should never take a learner to a checkout or a free
// fallback. Retrying in place preserves the requested route and lesson.
export default function CourseAccessRetry({ inline = false, de = false }) {
  const { refreshSubscription } = useSubscription();
  const [checking, setChecking] = useState(false);
  const retry = async () => {
    setChecking(true);
    try {
      await refreshSubscription();
    } finally {
      setChecking(false);
    }
  };
  const Heading = inline ? 'h2' : 'h1';
  return (
    <div className={inline ? 'mt-4 rounded-clay border border-rule bg-white p-4' : 'mx-auto min-h-screen max-w-2xl px-5 pt-28'}>
      <Heading className={inline ? 'font-bold text-ink' : 'font-display text-3xl font-semibold text-ink'}>
        {de ? 'Wir konnten Ihren Kurszugang nicht prüfen' : 'We couldn’t check your courses'}
      </Heading>
      <p role="status" className="my-4 text-graphite">
        {checking
          ? (de ? 'Wir prüfen Ihren Zugang…' : 'Checking your access…')
          : (de ? 'Versuchen Sie es erneut, um Ihre Kurse zu sehen.' : 'Try again to see the courses you own.')}
      </p>
      <Button disabled={checking} onClick={retry}>{de ? 'Erneut versuchen' : 'Try again'}</Button>
    </div>
  );
}
