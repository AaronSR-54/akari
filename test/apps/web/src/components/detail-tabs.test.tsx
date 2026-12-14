'use client';

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { SegmentedOption } from '@akari/ui';
import { DetailTabs } from '@web/components/detail-tabs';

type Tab = 'datos' | 'historial' | 'contexto';

const allOptions: Array<SegmentedOption<Tab>> = [
  { value: 'datos', label: 'Datos' },
  { value: 'historial', label: 'Historial' },
  { value: 'contexto', label: 'Contexto' },
];

function Harness({ options = allOptions }: { options?: Array<SegmentedOption<Tab>> }) {
  const [value, setValue] = useState<Tab>(options[0]!.value);

  return (
    <DetailTabs ariaLabel="Vistas del detalle" options={options} value={value} onChange={setValue}>
      {value === 'datos' ? <p>Contenido de datos</p> : null}
      {value === 'historial' ? <p>Contenido de historial</p> : null}
      {value === 'contexto' ? <p>Contenido de contexto</p> : null}
    </DetailTabs>
  );
}

describe('DetailTabs', () => {
  it('muestra solo la pestaña activa y anuncia el panel', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole('tab', { name: 'Datos' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: 'Datos' })).toHaveTextContent('Contenido de datos');
    expect(screen.queryByText('Contenido de historial')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Historial' }));

    expect(screen.getByRole('tab', { name: 'Historial' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByRole('tabpanel', { name: 'Historial' })).toHaveTextContent(
      'Contenido de historial',
    );
    expect(screen.queryByText('Contenido de datos')).toBeNull();
  });

  it('solo renderiza las opciones que recibe', () => {
    render(<Harness options={allOptions.filter((option) => option.value !== 'historial')} />);

    expect(screen.getByRole('tab', { name: 'Datos' })).not.toBeNull();
    expect(screen.getByRole('tab', { name: 'Contexto' })).not.toBeNull();
    expect(screen.queryByRole('tab', { name: 'Historial' })).toBeNull();
  });

  it('permite cambiar de pestaña con el teclado', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    screen.getByRole('tab', { name: 'Datos' }).focus();
    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'Historial' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByRole('tabpanel', { name: 'Historial' })).toHaveTextContent(
      'Contenido de historial',
    );
  });

  it('envuelve el contenido en un contenedor de altura animada', () => {
    render(<Harness />);

    const animated = document.querySelector('[data-animated-height]');
    expect(animated?.className).toContain('transition-[height]');
    expect(animated?.className).toContain('duration-slow');
    expect(animated?.className).toContain('motion-reduce:transition-none');
    expect(document.querySelector('[data-detail-tabs]')).not.toBeNull();
  });
});
