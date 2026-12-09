import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useRef } from 'react';
import { usePaymentsScroll } from '@web/hooks/layout/use-payments-scroll';

type Row = { date: string; top: number; width?: number };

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
  rows = [],
  calendarBottom,
  compactHeaderBottom,
}: {
  isMobile: boolean;
  rows?: Row[];
  calendarBottom: number;
  compactHeaderBottom?: number;
}) {
  const calendarRef = useRef<HTMLDivElement>(null);
  const { compactCalendar, visibleDate } = usePaymentsScroll({ isMobile, calendarRef });

  return (
    <div data-shell-scroll data-testid="scroller">
      <div
        ref={(element) => {
          calendarRef.current = element;
          if (element) element.getBoundingClientRect = () => rect({ bottom: calendarBottom });
        }}
        data-testid="calendar"
      />
      {compactHeaderBottom !== undefined ? (
        <div
          data-payments-compact
          ref={(element) => {
            if (element)
              element.getBoundingClientRect = () => rect({ top: 0, bottom: compactHeaderBottom });
          }}
        />
      ) : null}
      <div data-payment-month="2026-12">
        {rows.map((row) => (
          <div
            key={`${row.date}-${row.top}`}
            data-payment-date={row.date}
            ref={(element) => {
              if (element) {
                element.getBoundingClientRect = () =>
                  rect({ top: row.top, bottom: row.top + 69, width: row.width ?? 100 });
              }
            }}
          />
        ))}
      </div>
      <span data-testid="compact">{String(compactCalendar)}</span>
      <span data-testid="date">{visibleDate ?? 'none'}</span>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.compactPayments;
});

describe('usePaymentsScroll', () => {
  it('compacta cuando el calendario grande sale y marca el pago visible', () => {
    const { getByTestId } = render(
      <Harness
        isMobile
        calendarBottom={20}
        compactHeaderBottom={92}
        rows={[
          { date: '2026-12-09', top: 20 },
          { date: '2026-12-10', top: 100 },
          { date: '2026-12-20', top: 300 },
          { date: '2026-11-30', top: 90, width: 0 },
        ]}
      />,
    );

    expect(getByTestId('compact')).toHaveTextContent('true');
    expect(getByTestId('date')).toHaveTextContent('2026-12-10');
    expect(document.documentElement.dataset.compactPayments).toBe('true');
  });

  it('elige la primera fila parcialmente visible por debajo de la cabecera', () => {
    const { getByTestId } = render(
      <Harness
        isMobile
        calendarBottom={20}
        compactHeaderBottom={92}
        rows={[
          { date: '2026-12-09', top: 60 },
          { date: '2026-12-10', top: 140 },
        ]}
      />,
    );

    expect(getByTestId('date')).toHaveTextContent('2026-12-09');
  });

  it('usa el primer pago si ninguno ha llegado al límite', () => {
    const { getByTestId } = render(
      <Harness
        isMobile
        calendarBottom={20}
        rows={[
          { date: '2026-12-15', top: 300 },
          { date: '2026-12-20', top: 400 },
        ]}
      />,
    );

    expect(getByTestId('date')).toHaveTextContent('2026-12-15');
  });

  it('no compacta mientras el calendario sigue visible', () => {
    const { getByTestId } = render(<Harness isMobile calendarBottom={500} />);

    expect(getByTestId('compact')).toHaveTextContent('false');
    expect(getByTestId('date')).toHaveTextContent('none');
    expect(document.documentElement.dataset.compactPayments).toBeUndefined();
  });

  it('en escritorio no compacta y borra la marca previa', () => {
    document.documentElement.dataset.compactPayments = 'true';
    const { getByTestId } = render(
      <Harness
        isMobile={false}
        calendarBottom={0}
        rows={[{ date: '2026-12-10', top: 0 }]}
      />,
    );

    expect(getByTestId('compact')).toHaveTextContent('false');
    expect(getByTestId('date')).toHaveTextContent('none');
    expect(document.documentElement.dataset.compactPayments).toBeUndefined();
  });

  it('vuelve a evaluar al hacer scroll', async () => {
    const { getByTestId, rerender } = render(
      <Harness
        isMobile
        calendarBottom={500}
        rows={[{ date: '2026-12-10', top: 100 }]}
      />,
    );
    expect(getByTestId('compact')).toHaveTextContent('false');

    rerender(
      <Harness
        isMobile
        calendarBottom={10}
        rows={[{ date: '2026-12-10', top: 100 }]}
      />,
    );
    fireEvent.scroll(getByTestId('scroller'));

    await waitFor(() => expect(getByTestId('compact')).toHaveTextContent('true'));
    expect(getByTestId('date')).toHaveTextContent('2026-12-10');
  });
});
