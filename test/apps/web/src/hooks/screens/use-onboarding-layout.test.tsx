import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOnboardingLayout } from '@web/hooks/screens/use-onboarding-layout';

let observers: Array<() => void> = [];
let disconnects = 0;

class ResizeObserverStub {
  private callback: () => void;
  constructor(callback: () => void) {
    this.callback = callback;
    observers.push(callback);
  }
  observe() {}
  unobserve() {}
  disconnect() {
    disconnects += 1;
    observers = observers.filter((callback) => callback !== this.callback);
  }
}

function Harness({ step, error }: { step: 'name' | 'currency'; error: string | null }) {
  const { contentRef, asideRef, contentHeight, asideHeight } = useOnboardingLayout({
    step,
    error,
  });
  return (
    <div>
      <div ref={contentRef} data-testid="content" />
      <p ref={asideRef} data-testid="aside" />
      <span data-testid="content-height">{contentHeight ?? 'none'}</span>
      <span data-testid="aside-height">{asideHeight ?? 'none'}</span>
    </div>
  );
}

beforeEach(() => {
  observers = [];
  disconnects = 0;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useOnboardingLayout', () => {
  it('mide el contenido y el texto lateral', () => {
    const { getByTestId } = render(<Harness step="name" error={null} />);
    Object.defineProperty(getByTestId('content'), 'offsetHeight', {
      configurable: true,
      value: 240,
    });
    Object.defineProperty(getByTestId('aside'), 'offsetHeight', {
      configurable: true,
      value: 80,
    });

    act(() => observers.forEach((callback) => callback()));

    expect(getByTestId('content-height')).toHaveTextContent('240');
    expect(getByTestId('aside-height')).toHaveTextContent('80');
  });

  it('vuelve a medir al cambiar de paso o de error', () => {
    const { getByTestId, rerender } = render(<Harness step="name" error={null} />);
    Object.defineProperty(getByTestId('content'), 'offsetHeight', {
      configurable: true,
      value: 100,
    });

    rerender(<Harness step="currency" error={null} />);
    expect(getByTestId('content-height')).toHaveTextContent('100');

    Object.defineProperty(getByTestId('content'), 'offsetHeight', {
      configurable: true,
      value: 180,
    });
    rerender(<Harness step="currency" error="Error" />);
    expect(getByTestId('content-height')).toHaveTextContent('180');
  });

  it('desconecta los observadores al desmontar', () => {
    const { unmount } = render(<Harness step="name" error={null} />);
    expect(observers).toHaveLength(2);

    unmount();
    expect(disconnects).toBe(2);
    expect(observers).toHaveLength(0);
  });
});
