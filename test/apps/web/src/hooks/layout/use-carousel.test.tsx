import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCarousel } from '@web/hooks/layout/use-carousel';

function TestCarousel({ count = 3, onClick }: { count?: number; onClick?: () => void }) {
  const { ref, index, onScroll, onKeyDown } = useCarousel(count);
  return (
    <div>
      <div
        ref={ref}
        data-testid="carousel"
        role="group"
        aria-label="Carrusel de prueba"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: count }, (_, page) => (
          <div key={page} className="w-40 shrink-0">
            <button type="button" onClick={onClick}>
              Página {page}
            </button>
          </div>
        ))}
      </div>
      <p data-testid="index">{index}</p>
    </div>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCarousel', () => {
  it('pasa de página con el gesto horizontal y espera al siguiente gesto', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');

    expect(fireEvent.wheel(carousel, { deltaX: 120 })).toBe(false);
    expect(screen.getByTestId('index')).toHaveTextContent('1');

    vi.setSystemTime(100);
    expect(fireEvent.wheel(carousel, { deltaX: 120 })).toBe(false);
    expect(screen.getByTestId('index')).toHaveTextContent('1');

    vi.setSystemTime(1000);
    fireEvent.wheel(carousel, { deltaX: 120 });
    expect(screen.getByTestId('index')).toHaveTextContent('2');
  });

  it('avanza una sola página aunque el impulso del trackpad siga llegando', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');

    // Un gesto real llega como una ráfaga continua de deltas: el impulso de
    // macOS puede seguir varios cientos de milisegundos tras levantar los dedos.
    for (const time of [0, 80, 160, 240, 320, 400]) {
      vi.setSystemTime(time);
      fireEvent.wheel(carousel, { deltaX: 120 });
      expect(screen.getByTestId('index')).toHaveTextContent('1');
    }

    // Pasado el silencio, el siguiente gesto vuelve a mover una página.
    vi.setSystemTime(700);
    fireEvent.wheel(carousel, { deltaX: 120 });
    expect(screen.getByTestId('index')).toHaveTextContent('2');
  });

  it('libera el gesto horizontal en el último panel y no avanza más', () => {
    render(<TestCarousel count={1} />);
    const carousel = screen.getByTestId('carousel');

    // Con una sola página no hay gesto que capturar.
    expect(fireEvent.wheel(carousel, { deltaX: 120 })).toBe(true);
    expect(screen.getByTestId('index')).toHaveTextContent('0');
  });

  it('deja la rueda vertical a la página e ignora modificadores o gestos verticales', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');

    expect(fireEvent.wheel(carousel, { deltaY: 240 })).toBe(true);
    expect(screen.getByTestId('index')).toHaveTextContent('0');

    fireEvent.wheel(carousel, { deltaX: 120, ctrlKey: true });
    expect(screen.getByTestId('index')).toHaveTextContent('0');

    fireEvent.wheel(carousel, { deltaX: 40, deltaY: 200 });
    expect(screen.getByTestId('index')).toHaveTextContent('0');
  });

  it('recorre las páginas con las flechas del teclado', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');

    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    expect(screen.getByTestId('index')).toHaveTextContent('1');
    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    expect(screen.getByTestId('index')).toHaveTextContent('2');
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' });
    expect(screen.getByTestId('index')).toHaveTextContent('1');
  });

  it('no secuestra las flechas cuando el foco está en un control', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');
    const button = within(carousel).getByRole('button', { name: 'Página 0' });

    fireEvent.keyDown(button, { key: 'ArrowRight' });
    expect(screen.getByTestId('index')).toHaveTextContent('0');
  });

  it('arrastra con el ratón y suprime el clic posterior', () => {
    const onClick = vi.fn();
    render(<TestCarousel onClick={onClick} />);
    const carousel = screen.getByTestId('carousel');
    const button = within(carousel).getByRole('button', { name: 'Página 0' });

    fireEvent.pointerDown(carousel, {
      pointerType: 'mouse',
      button: 0,
      clientX: 200,
    });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 150 });
    fireEvent.pointerUp(window, { pointerType: 'mouse', clientX: 150 });

    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('mantiene el índice quieto y el snap apagado durante el arrastre', () => {
    render(<TestCarousel />);
    const carousel = screen.getByTestId('carousel');

    fireEvent.pointerDown(carousel, {
      pointerType: 'mouse',
      button: 0,
      clientX: 200,
    });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 120 });

    // El gesto manda: ni el índice ni el snap se recolocan a mitad de arrastre.
    expect(carousel.style.scrollSnapType).toBe('none');
    expect(screen.getByTestId('index')).toHaveTextContent('0');

    fireEvent.pointerUp(window, { pointerType: 'mouse', clientX: 120 });
    expect(carousel.style.scrollSnapType).toBe('');
  });

  it('mantiene el clic normal cuando no hay arrastre', () => {
    const onClick = vi.fn();
    render(<TestCarousel onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Página 0' });

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
