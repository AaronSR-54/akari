import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLayoutEffect, useRef } from 'react';
import { useAccountDetailLayout } from '@web/hooks/layout/use-account-detail-layout';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function rect({ top = 0, bottom = 0 }: { top?: number; bottom?: number }): DOMRect {
  return {
    top,
    bottom,
    left: 0,
    right: 0,
    width: 0,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

let desktop = true;

function Harness({ enabled = true }: { enabled?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const balanceRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const rightPadRef = useRef<HTMLDivElement>(null);

  // Prepara la geometría antes de que el hook mida.
  useLayoutEffect(() => {
    const scroll = scrollRef.current!;
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 600 });
    rowRef.current!.getBoundingClientRect = () => rect({ top: 100, bottom: 300 });
    Object.defineProperty(leftRef.current!, 'offsetHeight', { configurable: true, value: 400 });
    Object.defineProperty(balanceRef.current!, 'offsetHeight', { configurable: true, value: 100 });
    Object.defineProperty(detailsRef.current!, 'offsetHeight', { configurable: true, value: 50 });
  }, []);

  useAccountDetailLayout({
    leftRef,
    chartRef,
    heroRef,
    balanceRef,
    detailsRef,
    rowRef,
    rightRef,
    rightPadRef,
    enabled,
  });

  return (
    <div ref={scrollRef} data-shell-scroll data-testid="scroll">
      <div ref={rowRef} data-testid="row">
        <div ref={leftRef} data-testid="left" />
        <div ref={chartRef} data-testid="chart" />
        <div ref={heroRef} data-testid="hero" />
        <div ref={balanceRef} data-testid="balance" />
        <section ref={detailsRef} data-testid="details" />
        <div ref={rightRef} data-testid="right" />
        <div ref={rightPadRef} data-testid="pad" />
      </div>
    </div>
  );
}

beforeEach(() => {
  desktop = true;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useAccountDetailLayout', () => {
  it('fija topes y calcula la altura de la gráfica en escritorio', () => {
    render(<Harness />);

    expect(screen.getByTestId('left').style.top).toBe('100px');
    expect(screen.getByTestId('hero').style.top).toBe('100px');
    expect(screen.getByTestId('chart').style.height).toBe('318px');
  });

  it('limpia los estilos en móvil', () => {
    desktop = false;
    render(<Harness />);

    expect(screen.getByTestId('left').style.top).toBe('');
    expect(screen.getByTestId('hero').style.top).toBe('');
    expect(screen.getByTestId('chart').style.height).toBe('');
  });

  it('no hace nada si está desactivado', () => {
    render(<Harness enabled={false} />);

    expect(screen.getByTestId('left').style.top).toBe('');
    expect(screen.getByTestId('chart').style.height).toBe('');
  });
});
