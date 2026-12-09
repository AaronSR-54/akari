'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type PageTitleContextValue = {
  title: string;
  meta: string;
  titleAction: ReactNode;
  titleNode: ReactNode;
  titleCenter: ReactNode;
  setTitle: (title: string) => void;
  setMeta: (meta: string) => void;
  setTitleAction: (action: ReactNode) => void;
  setTitleNode: (node: ReactNode) => void;
  setTitleCenter: (center: ReactNode) => void;
};

const PageTitleContext = createContext<PageTitleContextValue>({
  title: '',
  meta: '',
  titleAction: null,
  titleNode: null,
  titleCenter: null,
  setTitle: () => {},
  setMeta: () => {},
  setTitleAction: () => {},
  setTitleNode: () => {},
  setTitleCenter: () => {},
});

export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState('');
  const [meta, setMeta] = useState('');
  const [titleAction, setTitleAction] = useState<ReactNode>(null);
  const [titleNode, setTitleNode] = useState<ReactNode>(null);
  const [titleCenter, setTitleCenter] = useState<ReactNode>(null);
  return (
    <PageTitleContext.Provider
      value={{
        title,
        meta,
        titleAction,
        titleNode,
        titleCenter,
        setTitle,
        setMeta,
        setTitleAction,
        setTitleNode,
        setTitleCenter,
      }}
    >
      {children}
    </PageTitleContext.Provider>
  );
}

export function usePageTitle(): PageTitleContextValue {
  return useContext(PageTitleContext);
}

export function PageTitle({ title }: { title: string }) {
  const expected = `${title} · akari`;
  // React 19 eleva el <title> al head dentro del commit de la ruta. El observer
  // cubre el caso de que Next vuelva a aplicar su metadato después del commit
  // (hidratación o navegación lenta) sin esperar a otro render.
  useEffect(() => {
    const apply = () => {
      if (document.title !== expected) document.title = expected;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [expected]);
  return <title>{expected}</title>;
}
