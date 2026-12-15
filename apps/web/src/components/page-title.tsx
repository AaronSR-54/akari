'use client';

import type { ReactNode } from 'react';
import { PageTitleContext, usePageTitleState } from '../hooks/layout/use-page-title';
import { useDocumentTitle } from '../hooks/layout/use-document-title';

export function PageTitleProvider({ children }: { children: ReactNode }) {
  const value = usePageTitleState();
  return <PageTitleContext.Provider value={value}>{children}</PageTitleContext.Provider>;
}

export function PageTitle({ title }: { title: string }) {
  const expected = `${title} · akari`;
  useDocumentTitle(expected);
  return <title>{expected}</title>;
}
