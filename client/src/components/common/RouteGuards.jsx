import { Navigate, useLocation } from 'react-router-dom';
import { HOME_BY_ROLE, useAuth } from '../../store/auth.store';
import { PageLoader, EmptyState, Button } from '../ui';
import { WifiOff } from 'lucide-react';

/** Shown when the server cannot be reached at all — keeps the student on the page instead of bouncing them to login. */
function Unreachable() {
  const bootstrap = useAuth((s) => s.bootstrap);
  return (
    <EmptyState icon={WifiOff} title="We can't reach CareerSaathi right now" action={<Button variant="primary" onClick={bootstrap}>Try again</Button>}>
      Your internet may be down or the server is restarting. You are still signed in — just try again in a moment.
    </EmptyState>
  );
}

/** Protects a route tree; redirects guests to login and wrong roles to their own home. */
export function RequireAuth({ roles, children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoader label="Checking your session…" />;
  if (status === 'unreachable') return <Unreachable />;
  if (status !== 'authenticated') {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  return children;
}

/** Login/register pages: signed-in users go straight to their dashboard. */
export function GuestOnly({ children }) {
  const { status, user } = useAuth();
  if (status === 'loading') return <PageLoader />;
  if (status === 'unreachable') return children; // let people still see the login form while the server is down
  if (status === 'authenticated') return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  return children;
}

/** "/messages" from notifications resolves to the right inbox for each role. */
export function MessagesRedirect() {
  const user = useAuth((s) => s.user);
  const to = { mentor: '/mentor/messages', admin: '/admin', organization: '/organizations' }[user?.role] || '/app/connect';
  return <Navigate to={to} replace />;
}

/** Safe post-login redirect: only same-site relative paths are honoured (no open redirects). */
export function safeNext(next, role) {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
    const area = next.split('/')[1];
    const shared = ['meet', 'roadmaps', 'organizations', 'challenges', 'projects', 'submissions', 'reviews', 'portfolios', 'industry-pulse', 'tags', 'ai-agents'];
    const tools = ['admission', 'academic', 'performance', 'resume', 'career', 'learning', 'interview'];
    const allowed = {
      student: ['app', ...shared, ...tools],
      mentor: ['mentor', ...shared, 'performance', 'academic', 'admission'],
      admin: ['admin', ...shared, ...tools],
      organization: shared,
    }[role] || [];
    if (allowed.includes(area)) return next;
  }
  return HOME_BY_ROLE[role] || '/';
}
