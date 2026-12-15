'use client';

import { PageHeader } from '@akari/ui';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { useSettings } from '../hooks';
import { usePageTitle } from '../hooks/layout/use-page-title';

type Props = Omit<ComponentProps<typeof PageHeader>, 'hideTitleAtLg'> & {
  /** Nodo centrado en la cabecera de escritorio, como el selector de vistas. */
  titleCenter?: ReactNode;
};

export function PageHeaderResponsive({ titleAction, titleNode, titleCenter, ...props }: Props) {
  const settings = useSettings();
  const { setTitle, setMeta, setTitleAction, setTitleNode, setTitleCenter } = usePageTitle();
  const hideTitleAtLg = settings?.shellMode !== 'header';
  const meta = props.meta ?? props.description ?? '';
  useEffect(() => {
    setTitle(props.title);
    setMeta(meta);
  }, [props.title, meta, setTitle, setMeta]);
  useEffect(() => {
    setTitleAction(titleAction ?? null);
  }, [titleAction, setTitleAction]);
  useEffect(() => {
    setTitleNode(titleNode ?? null);
  }, [titleNode, setTitleNode]);
  useEffect(() => {
    setTitleCenter(titleCenter ?? null);
  }, [titleCenter, setTitleCenter]);
  useEffect(
    () => () => {
      setTitleAction(null);
      setTitleNode(null);
      setTitleCenter(null);
    },
    [setTitleAction, setTitleNode, setTitleCenter],
  );
  return (
    <PageHeader {...props} titleAction={titleAction} titleNode={titleNode} hideTitleAtLg={hideTitleAtLg} />
  );
}
