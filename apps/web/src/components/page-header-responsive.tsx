'use client';

import { PageHeader } from '@akari/ui';
import { useEffect, type ComponentProps } from 'react';
import { useSettings } from './hooks';
import { usePageTitle } from './page-title';

type Props = Omit<ComponentProps<typeof PageHeader>, 'hideTitleAtLg'>;

export function PageHeaderResponsive({ titleAction, titleIcon, ...props }: Props) {
  const settings = useSettings();
  const { setTitle, setMeta, setTitleAction, setTitleIcon } = usePageTitle();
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
    setTitleIcon(titleIcon ?? null);
  }, [titleIcon, setTitleIcon]);
  useEffect(
    () => () => {
      setTitleAction(null);
      setTitleIcon(null);
    },
    [setTitleAction, setTitleIcon],
  );
  return (
    <PageHeader {...props} titleAction={titleAction} titleIcon={titleIcon} hideTitleAtLg={hideTitleAtLg} />
  );
}
