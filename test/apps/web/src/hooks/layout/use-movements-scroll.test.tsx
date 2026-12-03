import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useRef } from 'react';
import { useMovementsScroll } from '@web/hooks/layout/use-movements-scroll';

type Group = { date: string; top: number; width?: number };

function rect({ top, width, bottom }: { top?: number; width?: number; bottom?: number }): DOMRect {
  const value = { top: top ?? 0, bottom: bottom ?? 0, width: width ?? 100, height: 40 };
  return {
    ...value,
    left: 0,
    right: value.width,
    x: 0,
    y: value.top,
    toJSON: () => value,
  } as DOMRect;
}

function Harness({
  isMobile,
  groups = [],
  balanceBottom,
}: {
  isMobile: boolean;
  groups?: Group[];
  balanceBottom: number;
}) {
  const balanceRef = useRef<HTMLDivElement>(null);
  const { compactBalance, visibleDate } = useMovementsScroll({ isMobile, balanceRef });

  return (
    <div data-shell-scroll data-testid="scroller">
      <div
        ref={(element) => {
          balanceRef.current = element;
          if (element) element.getBoundingClientRect = () => rect({ bottom: balanceBottom });
        }}
        data-testid="balance"
      />
      {groups.map((group) => (
        <div
          key={group.date}
          data-day-group
          data-date={group.date}
          ref={(element) => {
            if (element) {
              element.getBoundingClientRect = () =>
                rect({ top: group.top, width: group.width ?? 100 });
            }
          }}
        />
      ))}
      <span data-testid="compact">{String(compactBalance)}</span>
      <span data-testid="date">{visibleDate ?? 'none'}</span>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.compactBalance;
});

describe('useMovementsScroll', () => {
  it('compacta el saldo y muestra la fecha activa en móvil', () => {
    const { getByTestId } = render(
      <Harness
        isMobile
        balanceBottom={20}
        groups={[
          { date: '2026-12-01', top: 100 },
          { date: '2026-12-02', top: 200 },
          { date: '2026-12-03', top: 90, width: 0 },
        ]}
      />,
    );

    expect(getByTestId('compact')).toHaveTextContent('true');
    expect(getByTestId('date')).toHaveTextContent('2026-12-01');
    expect(document.documentElement.dataset.compactBalance).toBe('true');
  });

  it('usa el primer grupo si ninguno ha llegado al límite', () => {
    const { getByTestId } = render(
      <Harness
        isMobile
        balanceBottom={20}
        groups={[
          { date: '2026-12-04', top: 300 },
          { date: '2026-12-05', top: 400 },
        ]}
      />,
    );

    expect(getByTestId('date')).toHaveTextContent('2026-12-04');
  });

  it('no compacta con el saldo visible y limpia el dataset', () => {
    const { getByTestId } = render(<Harness isMobile balanceBottom={500} />);

    expect(getByTestId('compact')).toHaveTextContent('false');
    expect(getByTestId('date')).toHaveTextContent('none');
    expect(document.documentElement.dataset.compactBalance).toBeUndefined();
  });

  it('en escritorio no compacta y borra la marca previa', () => {
    document.documentElement.dataset.compactBalance = 'true';
    const { getByTestId } = render(
      <Harness isMobile={false} balanceBottom={0} groups={[{ date: '2026-12-01', top: 0 }]} />,
    );

    expect(getByTestId('compact')).toHaveTextContent('false');
    expect(getByTestId('date')).toHaveTextContent('none');
    expect(document.documentElement.dataset.compactBalance).toBeUndefined();
  });

  it('vuelve a evaluar al hacer scroll', async () => {
    const { getByTestId, rerender } = render(
      <Harness isMobile balanceBottom={500} groups={[{ date: '2026-12-01', top: 100 }]} />,
    );
    expect(getByTestId('compact')).toHaveTextContent('false');

    rerender(
      <Harness isMobile balanceBottom={10} groups={[{ date: '2026-12-01', top: 100 }]} />,
    );
    fireEvent.scroll(getByTestId('scroller'));

    await waitFor(() => expect(getByTestId('compact')).toHaveTextContent('true'));
    expect(getByTestId('date')).toHaveTextContent('2026-12-01');
  });
});
