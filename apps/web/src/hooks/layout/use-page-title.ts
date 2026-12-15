'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

export type PageTitleContextValue = {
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

export const PageTitleContext = createContext<PageTitleContextValue>({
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

export function usePageTitle(): PageTitleContextValue {
  return useContext(PageTitleContext);
}

export function usePageTitleState(): PageTitleContextValue {
  const [title, setTitle] = useState('');
  const [meta, setMeta] = useState('');
  const [titleAction, setTitleAction] = useState<ReactNode>(null);
  const [titleNode, setTitleNode] = useState<ReactNode>(null);
  const [titleCenter, setTitleCenter] = useState<ReactNode>(null);
  return {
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
  };
}
