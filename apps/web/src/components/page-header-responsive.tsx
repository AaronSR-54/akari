'use client';

import { PageHeader } from '@akari/ui';
import { useEffect, type ComponentProps } from 'react';
import { useSettings } from '../hooks';
import { usePageTitle } from './page-title';

type Props = Omit<ComponentProps<typeof PageHeader>, 'hideTitleAtMd'>;

export function PageHeaderResponsive({ titleAction, titleNode, ...props }: Props) {
  const settings = useSettings();
  const { setTitle, setMeta, setTitleAction, setTitleNode } = usePageTitle();
  const hideTitleAtMd = settings?.shellMode !== 'header';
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
  useEffect(
    () => () => {
      setTitleAction(null);
      setTitleNode(null);
    },
    [setTitleAction, setTitleNode],
  );
  return (
    <PageHeader {...props} titleAction={titleAction} titleNode={titleNode} hideTitleAtMd={hideTitleAtMd} />
  );
}
