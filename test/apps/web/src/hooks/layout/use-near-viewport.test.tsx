import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNearViewport } from '@web/hooks/layout/use-near-viewport';

class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];
  readonly callback: IntersectionObserverCallback;
  readonly observed: Element[] = [];
  disconnected = false;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instances.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  takeRecords() {
    return [];
  }
}

function Harness({ enabled = true }: { enabled?: boolean }) {
  const { ref, visible } = useNearViewport<HTMLDivElement>({ enabled });
  return <div ref={ref}>{visible ? 'visible' : 'hidden'}</div>;
}

beforeEach(() => {
  IntersectionObserverStub.instances = [];
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useNearViewport', () => {
  it('monta el contenido cuando el bloque entra en el margen', () => {
    render(<Harness />);
    expect(screen.getByText('hidden')).toBeInTheDocument();

    const observer = IntersectionObserverStub.instances[0]!;
    expect(observer.observed).toHaveLength(1);

    act(() =>
      observer.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        observer as unknown as IntersectionObserver,
      ),
    );

    expect(screen.getByText('visible')).toBeInTheDocument();
    expect(observer.disconnected).toBe(true);
  });

  it('sigue oculto mientras no intersecta', () => {
    render(<Harness />);
    const observer = IntersectionObserverStub.instances[0]!;

    act(() =>
      observer.callback(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        observer as unknown as IntersectionObserver,
      ),
    );

    expect(screen.getByText('hidden')).toBeInTheDocument();
    expect(observer.disconnected).toBe(false);
  });

  it('monta siempre si la prioridad lo desactiva', () => {
    render(<Harness enabled={false} />);

    expect(screen.getByText('visible')).toBeInTheDocument();
    expect(IntersectionObserverStub.instances).toHaveLength(0);
  });

  it('monta siempre si el navegador no tiene IntersectionObserver', () => {
    vi.unstubAllGlobals();
    render(<Harness />);

    expect(screen.getByText('visible')).toBeInTheDocument();
  });
});
