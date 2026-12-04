import { render, screen } from '@testing-library/react';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { UI_SRC } from '@test/helpers/paths';
import { Card, DetailColumns, DetailField, FormActions, Grid, Inline, PageHeader, Stack } from '@ui/layout.js';

const here = UI_SRC;

describe('layout', () => {
  it('compone tarjetas, pilas y rejillas sin estilos literales de color', () => {
    const { container } = render(
      <Stack gap={4}>
        <Card padding="lg" variant="raised">
          <PageHeader title="Resumen" description="Contexto" />
        </Card>
        <Grid columns={2}>
          <Inline>Uno</Inline>
          <Inline>Dos</Inline>
        </Grid>
      </Stack>,
    );
    expect(screen.getByRole('heading', { name: 'Resumen' })).toBeInTheDocument();
    expect(container.querySelector('.bg-surface-raised')).toBeInTheDocument();
    expect(container.querySelector('.elevation-2')).toBeInTheDocument();
    expect(container.querySelector('.grid')).toBeInTheDocument();
  });

  it('compone el detalle en columnas y bloques de dato', () => {
    render(
      <DetailColumns aside={<span>Calendario</span>}>
        <DetailField label="Fecha" value="2 de enero de 2026" />
      </DetailColumns>,
    );
    expect(screen.getByText('Calendario')).toBeInTheDocument();
    const block = screen.getByText('2 de enero de 2026').closest('div');
    expect(block?.className).toContain('bg-surface-sunken');
    expect(screen.getByText('Fecha').className).toContain('text-text-secondary');
  });

  it('oculta el h1 en md cuando hideTitleAtMd es true y conserva meta y acciones', () => {
    const { unmount } = render(
      <PageHeader title="Movimientos" meta="3 movimientos" actions={<button>Añadir</button>} hideTitleAtMd />,
    );
    const heading = screen.getByRole('heading', { name: 'Movimientos' });
    expect(heading.className).toContain('md:hidden');
    expect(screen.getByText('3 movimientos').className).toContain('md:hidden');
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeInTheDocument();
    unmount();
  });

  it('muestra el h1 sin ocultar cuando hideTitleAtMd es falso', () => {
    render(<PageHeader title="Movimientos" />);
    expect(screen.getByRole('heading', { name: 'Movimientos' }).className).not.toContain('md:hidden');
  });

  it('agrupa las acciones de formulario con el padding por defecto', () => {
    const { container } = render(
      <FormActions>
        <button type="button">Cancelar</button>
        <button type="submit">Guardar</button>
      </FormActions>,
    );
    const actions = container.firstElementChild as HTMLElement;
    expect(actions.className).toContain('flex');
    expect(actions.className).toContain('flex-wrap');
    expect(actions.className).toContain('justify-end');
    expect(actions.className).toContain('gap-2');
    expect(actions.className).toContain('pt-2');
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
  });

  it('omite el padding superior cuando se pide', () => {
    const { container } = render(<FormActions padded={false}>Cancelar</FormActions>);
    const actions = container.firstElementChild as HTMLElement;
    expect(actions.className).not.toContain('pt-2');
    expect(actions.className).toContain('justify-end');
  });

  it('los componentes de UI no contienen colores hexadecimales', () => {    const files = readdirSync(here).filter((file) => file.endsWith('.tsx'));
    for (const file of files) {
      const source = readFileSync(path.join(here, file), 'utf8');
      expect(source, `${file} contiene un color hexadecimal`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});
