import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ViewportSync } from '@web/components/viewport-sync';

function createViewport(height: number, offsetTop = 0) {
  return Object.assign(new EventTarget(), { height, offsetTop });
}

describe('ViewportSync', () => {
  const originalViewport = window.visualViewport;

  afterEach(() => {
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: originalViewport,
    });
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-keyboard-open');
    document.documentElement.style.removeProperty('--akari-viewport-height');
    document.documentElement.style.removeProperty('--akari-viewport-offset-top');
    document.documentElement.style.removeProperty('--akari-keyboard-inset');
  });

  it('publica el viewport visual y marca el teclado abierto', () => {
    const viewport = createViewport(400, 12);
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(844);

    render(<ViewportSync />);

    const root = document.documentElement;
    expect(root.style.getPropertyValue('--akari-viewport-height')).toBe('400px');
    expect(root.style.getPropertyValue('--akari-viewport-offset-top')).toBe('12px');
    expect(root.style.getPropertyValue('--akari-keyboard-inset')).toBe('432px');
    expect(root.hasAttribute('data-keyboard-open')).toBe(true);

    act(() => {
      viewport.height = 820;
      viewport.offsetTop = 0;
      viewport.dispatchEvent(new Event('resize'));
    });

    expect(root.style.getPropertyValue('--akari-viewport-height')).toBe('820px');
    expect(root.style.getPropertyValue('--akari-keyboard-inset')).toBe('24px');
    expect(root.hasAttribute('data-keyboard-open')).toBe(false);
  });

  it('limpia las variables al desmontarse', () => {
    const viewport = createViewport(400);
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(844);

    const { unmount } = render(<ViewportSync />);
    expect(document.documentElement.hasAttribute('data-keyboard-open')).toBe(true);

    unmount();

    expect(document.documentElement.style.getPropertyValue('--akari-viewport-height')).toBe('');
    expect(document.documentElement.hasAttribute('data-keyboard-open')).toBe(false);
  });
});
