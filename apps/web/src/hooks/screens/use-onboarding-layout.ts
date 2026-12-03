'use client';

import { useEffect, useRef, useState } from 'react';
import type { OnboardingStep } from '../../lib/onboarding';

/** Alturas animadas del contenido y del texto lateral del onboarding. */
export function useOnboardingLayout({
  step,
  error,
}: {
  step: OnboardingStep;
  error: string | null;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLParagraphElement>(null);
  const [contentHeight, setContentHeight] = useState<number>();
  const [asideHeight, setAsideHeight] = useState<number>();

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    const measure = () => setContentHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [step, error]);

  useEffect(() => {
    const element = asideRef.current;
    if (!element) return;
    const measure = () => setAsideHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [step]);

  return { contentRef, asideRef, contentHeight, asideHeight };
}
