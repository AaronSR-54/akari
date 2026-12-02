'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Button, StatePage, cn } from '@akari/ui';
import { useData, useDataRetry } from '../providers';
import { useCloud } from '../cloud-provider';
import { useAccounts, useMarkNotificationsSeen, useNotifications, useSettings } from '../hooks';
import { PageTitleProvider, usePageTitle } from '../page-title';
import { resolveAccountsHref, routeTitles } from '../nav';
import { resolveProfileName } from '../../lib/profile';
import { shouldRedirectToLogin } from '../../lib/session-gate';
import {
  DesktopHeader,
  HeaderNav,
  MobileNav,
  MobileTopBar,
  Sidebar,
  TabletHeader,
} from './sidebar';
import { SearchDialog } from './search-dialog';
import { NotificationsPanel } from './notifications-panel';
import { useNotificationPayments } from './use-notification-payments';
import { useAutoRegisterPayments } from './use-auto-register-payments';
import { PageLoader } from '../page-loader';
import { LoadingScreen } from '../loading-screen';
import { MovementComposerProvider } from '../movement-composer';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <PageTitleProvider>
      <MovementComposerProvider>
        <AppShellInner>{children}</AppShellInner>
      </MovementComposerProvider>
    </PageTitleProvider>
  );
}

function AppShellInner({ children }: { children: ReactNode }) {
  const { ready, error } = useData();
  const retry = useDataRetry();
  const cloud = useCloud();
  const dataResolved = ready || Boolean(error);
  const mustLogin =
    dataResolved &&
    !error &&
    shouldRedirectToLogin({
      sessionReady: cloud.sessionReady,
      demoMode: cloud.demoMode,
      hasUser: cloud.hasUser,
    });
  const settings = useSettings();
  const accounts = useAccounts();
  const notifications = useNotifications();
  const markSeen = useMarkNotificationsSeen();
  const { pay, busyId } = useNotificationPayments();
  useAutoRegisterPayments();
  const router = useRouter();
  const pathname = usePathname();
  const flushContent =
    pathname === '/' || /^\/cuentas\/[^/]+$/.test(pathname ?? '') || pathname === '/pagos';
  const { title, meta, titleAction, titleNode } = usePageTitle();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [contentScrolled, setContentScrolled] = useState(false);
  const [contentAtEnd, setContentAtEnd] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [bootElapsed, setBootElapsed] = useState(false);
  const [bootLeaving, setBootLeaving] = useState(false);
  const [bootDone, setBootDone] = useState(false);

  const booting = !error && (!ready || !settings || !settings.onboardingCompleted);

  useEffect(() => {
    const timer = window.setTimeout(() => setBootElapsed(true), 1350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (booting) {
      setBootLeaving(false);
      return;
    }
    if (!bootElapsed || bootDone) return;
    setBootLeaving(true);
    const timer = window.setTimeout(() => setBootDone(true), 160);
    return () => window.clearTimeout(timer);
  }, [booting, bootElapsed, bootDone]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (!dataResolved || error || !cloud.sessionReady) return;
    if (
      shouldRedirectToLogin({
        sessionReady: cloud.sessionReady,
        demoMode: cloud.demoMode,
        hasUser: cloud.hasUser,
      })
    ) {
      router.replace('/entrar');
      return;
    }
    if (settings && !settings.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [cloud.sessionReady, cloud.demoMode, cloud.hasUser, dataResolved, error, settings, router]);

  useEffect(() => {
    setContentScrolled(false);
  }, [pathname]);

  // El desvanecido inferior solo tiene sentido mientras quede contenido por
  // debajo; al llegar al final se retira para no atenuar el último widget.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    let frame = 0;
    const sync = () => {
      const atEnd = element.scrollHeight - element.scrollTop - element.clientHeight <= 2;
      setContentAtEnd((current) => (current === atEnd ? current : atEnd));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    sync();
    schedule();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(element);
    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(element, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [pathname]);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const sidebarMode = settings?.shellMode !== 'header';
  const showApp = ready && settings?.onboardingCompleted && cloud.sessionReady && !mustLogin;
  const showSplash = !error && !bootDone;
  const headerTitle = title || routeTitles[pathname ?? ''] || '';
  const displayName = resolveProfileName({
    displayName: settings?.displayName,
    demoLoaded: settings?.demoLoaded,
    email: cloud.user?.email,
  });
  const accountsHref = resolveAccountsHref(accounts);
  const notificationCount = notifications?.filter((notification) => !notification.seen).length ?? 0;
  const toggleNotifications = () => {
    const willOpen = !notificationsOpen;
    setNotificationsOpen(willOpen);
    if (willOpen && notifications) {
      const unseen = notifications
        .filter((notification) => !notification.seen)
        .map((notification) => notification.id);
      if (unseen.length > 0) void markSeen(unseen).catch(() => undefined);
    }
  };
  const notificationsPanel = notificationsOpen ? (
    <NotificationsPanel
      notifications={notifications}
      busyId={busyId}
      onPay={pay}
      onClose={() => setNotificationsOpen(false)}
    />
  ) : null;

  return (
    <>
      <div
        data-shell-frame
        aria-hidden={showSplash ? true : undefined}
        inert={showSplash ? true : undefined}
        className="h-screen bg-surface-canvas lg:p-4 lg:pb-0 lg:pr-0"
      >
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-accent-default focus:px-4 focus:py-2 focus:text-ui-12-strong focus:text-accent-ink"
        >
          Saltar al contenido
        </a>
        <div className="flex h-full gap-4 lg:min-h-0">
          {sidebarMode ? (
            <>
              <div
                className={cn('hidden shrink-0 lg:block', sidebarPinned ? 'w-60' : 'w-[76px]')}
                aria-hidden="true"
              />
              <Sidebar
                pinned={sidebarPinned}
                onPinnedChange={setSidebarPinned}
                displayName={displayName}
                accountsHref={accountsHref}
              />
            </>
          ) : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {sidebarMode ? null : (
              <HeaderNav
                onOpenSearch={() => setSearchOpen(true)}
                displayName={displayName}
                accountsHref={accountsHref}
                onToggleNotifications={toggleNotifications}
                notificationCount={notificationCount}
                notificationsOpen={notificationsOpen}
                notificationsPanel={isMobile ? null : notificationsPanel}
              />
            )}
            <TabletHeader displayName={displayName} accountsHref={accountsHref} />
            <MobileTopBar
              onOpenSearch={() => setSearchOpen(true)}
              displayName={displayName}
              onToggleNotifications={toggleNotifications}
              notificationCount={notificationCount}
              notificationsOpen={notificationsOpen}
              notificationsPanel={isMobile ? notificationsPanel : null}
              scrolled={contentScrolled}
            />
            {sidebarMode ? (
              <DesktopHeader
                title={headerTitle}
                meta={meta}
                titleAction={titleAction}
                titleNode={titleNode}
                pinned={sidebarPinned}
                onOpenSearch={() => setSearchOpen(true)}
                onToggleNotifications={toggleNotifications}
                notificationCount={notificationCount}
                notificationsOpen={notificationsOpen}
                notificationsPanel={isMobile ? null : notificationsPanel}
              />
            ) : null}
            <main
              id="contenido"
              ref={scrollRef}
              data-shell-scroll
              onScroll={(event) => {
                const element = event.currentTarget;
                setContentScrolled(element.scrollTop > 8);
                const atEnd =
                  element.scrollHeight - element.scrollTop - element.clientHeight <= 2;
                setContentAtEnd((current) => (current === atEnd ? current : atEnd));
              }}
              className={cn(
                'content-fade-mask safe-bottom-content min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-24 pt-20 md:px-6 md:pb-8 md:pt-6 lg:px-8',
                contentAtEnd && 'content-fade-mask-end',
                sidebarMode
                  ? flushContent
                    ? 'lg:pt-[56px]'
                    : 'lg:pt-[80px]'
                  : flushContent
                    ? 'lg:pt-0'
                    : null,
                pathname === '/' ? 'lg:pb-8' : flushContent ? 'lg:pb-0' : null,
              )}
            >
              {error ? (
                <StatePage
                  layout="panel"
                  type="error"
                  title="No se puede abrir el almacenamiento local"
                  description={error}
                  primaryAction={<Button onClick={retry}>Reintentar</Button>}
                />
              ) : !showApp ? (
                <PageLoader />
              ) : (
                children
              )}
            </main>
          </div>
        </div>
        <MobileNav accountsHref={accountsHref} />
        {ready ? <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} /> : null}
      </div>
      {showSplash ? (
        <div className="fixed inset-0 z-[100]">
          <LoadingScreen fullscreen leaving={bootLeaving} />
        </div>
      ) : null}
    </>
  );
}
