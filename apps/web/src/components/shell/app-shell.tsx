'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Button, StatePage, TABLET_MEDIA_QUERY, cn, useMediaQuery } from '@akari/ui';
import { useData, useDataRetry } from '../providers';
import { useCloud } from '../cloud-provider';
import {
  useClearNotifications,
  useMarkNotificationsSeen,
  useNotifications,
  useSettings,
} from '../../hooks';
import { PageTitleProvider, usePageTitle } from '../page-title';
import { backTargetFor, routeTitles } from '../nav';
import { resolveProfileName } from '../../lib/profile';
import { shouldRedirectToLogin } from '../../lib/session-gate';
import {
  DesktopHeader,
  HeaderNav,
  MobileNav,
  MobileTopBar,
  Sidebar,
} from './sidebar';
import { SearchDialog } from './search-dialog';
import { NotificationsPanel } from './notifications-panel';
import { useAutoRegisterPayments } from '../../hooks/screens/use-auto-register-payments';
import {
  useBootSequence,
  useIsMobile,
  useScrollFade,
  useSearchShortcut,
} from '../../hooks/screens/use-app-shell';
import { PageLoader } from '../page-loader';
import { LoadingScreen } from '../loading-screen';
import { MovementComposerProvider } from '../movement-composer';
import { ImportCsvProvider } from '../import-csv-composer';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <PageTitleProvider>
      <MovementComposerProvider>
        <ImportCsvProvider>
          <AppShellInner>{children}</AppShellInner>
        </ImportCsvProvider>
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
  const notifications = useNotifications();
  const markSeen = useMarkNotificationsSeen();
  const clearNotifications = useClearNotifications();
  useAutoRegisterPayments();
  const router = useRouter();
  const pathname = usePathname();
  const back = backTargetFor(pathname ?? '');
  const flushContent =
    pathname === '/' || /^\/cuentas\/[^/]+$/.test(pathname ?? '') || pathname === '/pagos';
  const { title, meta, titleAction, titleNode, titleCenter } = usePageTitle();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);

  const booting = !error && (!ready || !settings || !settings.onboardingCompleted);
  const { bootExpanded, bootLeaving, bootDone } = useBootSequence(booting);
  const isMobile = useIsMobile();
  // La sidebar se reserva a `lg`: entre 768 y 1023 px se usa la barra superior
  // del header, igual que en la variante `header` de escritorio.
  const isTablet = useMediaQuery(TABLET_MEDIA_QUERY);
  const { contentScrolled, setContentScrolled, contentAtEnd, setContentAtEnd } = useScrollFade({
    scrollRef,
    pathname,
  });
  const openSearch = useCallback(() => setSearchOpen(true), []);
  useSearchShortcut(openSearch);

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

  const headerShell = isTablet || settings?.shellMode === 'header';
  const sidebarMode = !headerShell;
  const showApp = ready && settings?.onboardingCompleted && cloud.sessionReady && !mustLogin;
  const showSplash = !error && !bootDone;
  const headerTitle = title || routeTitles[pathname ?? ''] || '';
  const displayName = resolveProfileName({
    displayName: settings?.displayName,
    demoLoaded: settings?.demoLoaded,
    email: cloud.user?.email,
  });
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
      onClose={() => setNotificationsOpen(false)}
      onClear={() => {
        if (!notifications) return;
        void clearNotifications(notifications.map((notification) => notification.id)).catch(
          () => undefined,
        );
      }}
    />
  ) : null;

  return (
    <>
      <div
        data-shell-frame
        aria-hidden={showSplash ? true : undefined}
        inert={showSplash ? true : undefined}
        className={cn(
          'h-screen bg-surface-canvas lg:p-4 lg:pb-0 lg:pr-0',
          // El loader tapa la app mientras arranca. Si el contenido se pinta
          // debajo, durante el fundido de salida se ve el logo de la cabecera
          // arriba a la vez que el logo centrado del loader: parece que el
          // logo salta. Se mantiene oculto hasta que el loader desaparece.
          showSplash && 'invisible',
        )}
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
                className={cn('hidden shrink-0 lg:block', sidebarPinned ? 'w-sidebar-expanded' : 'w-sidebar-collapsed')}
                aria-hidden="true"
              />
              <Sidebar
                pinned={sidebarPinned}
                onPinnedChange={setSidebarPinned}
                displayName={displayName}
              />
            </>
          ) : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {sidebarMode ? null : (
              <HeaderNav
                onOpenSearch={openSearch}
                displayName={displayName}
                onToggleNotifications={toggleNotifications}
                notificationCount={notificationCount}
                notificationsOpen={notificationsOpen}
                notificationsPanel={isMobile ? null : notificationsPanel}
              />
            )}
            <MobileTopBar
              onOpenSearch={openSearch}
              displayName={displayName}
              onToggleNotifications={toggleNotifications}
              notificationCount={notificationCount}
              notificationsOpen={notificationsOpen}
              notificationsPanel={isMobile ? notificationsPanel : null}
              scrolled={contentScrolled}
              back={back}
            />
            {sidebarMode ? (
              <DesktopHeader
                title={headerTitle}
                meta={meta}
                titleAction={titleAction}
                titleNode={titleNode}
                titleCenter={titleCenter}
                back={back}
                pinned={sidebarPinned}
                onOpenSearch={openSearch}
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
                sidebarMode && 'content-fade-mask-desktop',
                contentAtEnd && 'content-fade-mask-end',
                sidebarMode ? 'lg:pt-18' : flushContent ? 'lg:pt-0' : null,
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
        <MobileNav />
        {ready ? <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} /> : null}
      </div>
      {showSplash ? (
        <div className="fixed inset-0 z-[100]">
          <LoadingScreen fullscreen boot holdExpanded={bootExpanded} leaving={bootLeaving} />
        </div>
      ) : null}
    </>
  );
}
