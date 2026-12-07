import { lazy, Suspense } from 'react'
import { useSelector } from 'react-redux'
import { CallProvider } from '@/features/interviews/call/CallProvider.jsx'
import ScrollToTop from './ScrollToTop.jsx'

// Perf 2026-12-07: both serve signed-in accounts only, so a signed-out visitor (the landing page) never downloads them.
// A celebration queued while they load waits in the store and shows once they are in.
const CelebrationHost = lazy(() => import('@/features/celebrations/CelebrationHost.jsx'))
const NotificationToasts = lazy(() => import('@/features/notifications/components/NotificationToasts.jsx'))

/**
 * The router's root: every page, plus the success modals that can follow any page (2026-11-17) and the interview
 * call, which goes on (in a small window) while the person opens other pages, and pop-ups for new interview and
 * document notifications (2026-12-02).
 */
export default function Root() {
  const signedIn = useSelector((state) => state.session.signedIn)
  return (
    <CallProvider>
      <ScrollToTop />
      {signedIn && (
        <Suspense fallback={null}>
          <CelebrationHost />
          <NotificationToasts />
        </Suspense>
      )}
    </CallProvider>
  )
}
