'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { useAnchoredSelect } from './anchored-select.js';
import { Button } from './buttons.js';
import { cn } from './cn.js';
import { Calendar } from './calendar.js';
import {
  formatBusinessDateLong,
  formatBusinessRangeLabel,
  type BusinessDateRange,
} from './dates.js';
import { Modal } from './feedback.js';
import { useFieldHelpMode } from './field-help.js';
import { useFloatingPanel } from './floating.js';
import { IconCalendar, IconChevronDown, IconInfo, IconSearch } from './icons.js';
import { MOBILE_MEDIA_QUERY, useMediaQuery } from './media.js';

const controlClass =
  'w-full rounded-lg border border-border-subtle bg-surface-default px-3.5 text-ui-14 text-text-primary placeholder:text-text-placeholder transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:bg-surface-sunken disabled:text-text-disabled';

/**
 * Atenúa el fondo mientras un desplegable flotante está abierto. Captura el
 * clic para cerrar el menú sin activar el contenido que queda debajo.
 */
export function FloatingScrim({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      aria-hidden="true"
      data-floating-scrim
      className="fixed inset-0 z-40 bg-overlay-scrim/60 backdrop-blur-sm"
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDismiss();
      }}
    />
  );
}

type FieldShellProps = {
  id: string;
  label: string;
  help?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

export function FieldShell({
  id,
  label,
  help,
  error,
  required,
  children,
  className,
}: FieldShellProps) {
  const helpMode = useFieldHelpMode();
  const tooltipHelp = helpMode === 'tooltip' ? help : undefined;
  const helpId = `${id}-help`;
  const describedBy =
    [error ? `${id}-error` : null, help ? helpId : null].filter(Boolean).join(' ') || undefined;

  const labelNode = (
    <label id={`${id}-label`} htmlFor={id} className="text-ui-12-strong text-text-primary">
      {label}
      {required ? (
        <>
          <span aria-hidden="true" className="text-status-danger">
            {' '}
            *
          </span>
          <span className="sr-only"> (obligatorio)</span>
        </>
      ) : null}
    </label>
  );

  return (
    <div className={cn('flex flex-col gap-1.5', className)} data-describedby={describedBy}>
      {tooltipHelp ? (
        <div className="group relative flex min-h-5 items-center gap-1.5">
          {labelNode}
          <FieldHelpTooltip id={helpId} label={label} text={tooltipHelp} />
        </div>
      ) : (
        labelNode
      )}
      {children}
      {tooltipHelp ? (
        error ? (
          <div className="min-h-4 text-ui-11">
            <p id={`${id}-error`} role="alert" className="text-status-danger-text">
              {error}
            </p>
          </div>
        ) : null
      ) : (
        <div className="min-h-4 text-ui-11">
          {error ? (
            <p id={`${id}-error`} role="alert" className="text-status-danger-text">
              {error}
            </p>
          ) : help ? (
            <p id={helpId} className="text-text-secondary">
              {help}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function FieldHelpTooltip({ id, label, text }: { id: string; label: string; text: string }) {
  return (
    <>
      <button
        type="button"
        data-field-help={label}
        aria-label="Mostrar ayuda"
        aria-describedby={id}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-text-tertiary transition-colors duration-fast hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas"
      >
        <IconInfo size={16} />
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-30 mt-1 w-max max-w-56 rounded-lg bg-surface-default px-2.5 py-2 text-left text-ui-10 text-text-secondary opacity-0 shadow-sm ring-1 ring-border-subtle transition-opacity duration-fast group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
      >
        {text}
      </span>
    </>
  );
}

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string;
  help?: string;
  error?: string;
  id?: string;
  containerClassName?: string;
};

export function TextField({
  label,
  help,
  error,
  id,
  required,
  className,
  containerClassName,
  ...props
}: TextFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell
      id={fieldId}
      label={label}
      help={help}
      error={error}
      required={required}
      className={containerClassName}
    >
      <input
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : help ? `${fieldId}-help` : undefined}
        className={cn(
          controlClass,
          'text-control-touch h-12',
          error && 'border-status-danger',
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
}

export type TextareaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
  label: string;
  help?: string;
  error?: string;
  id?: string;
};

export function TextareaField({
  label,
  help,
  error,
  id,
  required,
  className,
  ...props
}: TextareaFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell id={fieldId} label={label} help={help} error={error} required={required}>
      <textarea
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : help ? `${fieldId}-help` : undefined}
        className={cn(
          controlClass,
          'text-control-touch min-h-28 py-3',
          error && 'border-status-danger',
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
}

export type DateFieldProps = {
  label: string;
  value?: string;
  onValueChange: (value: string) => void;
  help?: string;
  error?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

export function DateField({
  label,
  value,
  onValueChange,
  help,
  error,
  id,
  name,
  required,
  disabled,
  className,
}: DateFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const panelId = `${fieldId}-panel`;
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const anchored = useAnchoredSelect();
  const showPanel = open && (!isMobile || anchored);

  const close = useCallback((focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const position = useFloatingPanel({
    open: showPanel,
    anchorRef: triggerRef,
    panelRef,
    minWidth: 320,
    minHeight: 380,
    maxHeight: 460,
    preferredHeight: 460,
    onDismiss: () => close(false),
  });

  useEffect(() => {
    if (!showPanel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [showPanel, close]);

  const selectDate = (next: string) => {
    onValueChange(next);
    close();
  };

  const displayValue = value ? formatBusinessDateLong(value) : 'Elegir fecha';

  return (
    <FieldShell
      id={fieldId}
      label={label}
      help={help}
      error={error}
      required={required}
      className={className}
    >
      <button
        ref={triggerRef}
        id={fieldId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={showPanel ? panelId : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : help ? `${fieldId}-help` : undefined}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          controlClass,
          'flex h-12 items-center justify-between gap-2 pr-3.5 text-left',
          error && 'border-status-danger',
        )}
      >
        <span className={cn('truncate', !value && 'text-text-placeholder')}>{displayValue}</span>
        <IconCalendar size={16} className="shrink-0 text-text-secondary" />
      </button>
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
      {showPanel ? (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${fieldId}-label`}
          style={{
            position: 'fixed',
            left: position?.left,
            width: position?.width,
            top: position?.top,
            bottom: position?.bottom,
            maxHeight: position?.maxHeight,
            visibility: position ? 'visible' : 'hidden',
          }}
          className="z-50 overflow-y-auto overscroll-contain rounded-lg border border-border-subtle bg-surface-raised p-3 elevation-2"
        >
          <Calendar
            value={value || undefined}
            onSelect={selectDate}
            onCancel={() => close()}
            labelledBy={`${fieldId}-label`}
          />
        </div>
      ) : null}
      {open && isMobile && !anchored ? (
        <Modal open onClose={() => close()} title={label}>
          <Calendar
            value={value || undefined}
            onSelect={selectDate}
            onCancel={() => close()}
            labelledBy={`${fieldId}-label`}
          />
        </Modal>
      ) : null}
    </FieldShell>
  );
}

export type DateRangePreset = {
  value: string;
  label: string;
  range: BusinessDateRange;
};

export type DateRangeFieldProps = {
  label: string;
  value: BusinessDateRange;
  onValueChange: (value: BusinessDateRange) => void;
  presets?: DateRangePreset[];
  variant?: 'field' | 'pill';
  id?: string;
  disabled?: boolean;
  className?: string;
  /** Muestra el botón «Hoy» dentro del calendario. */
  showToday?: boolean;
  /** Muestra la pista del rango pendiente bajo el calendario. */
  showHint?: boolean;
};

function sameRange(a: BusinessDateRange, b: BusinessDateRange): boolean {
  return a.start === b.start && a.end === b.end;
}

export function DateRangeField({
  label,
  value,
  onValueChange,
  presets,
  variant = 'field',
  id,
  disabled,
  className,
  showToday = true,
  showHint = true,
}: DateRangeFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const panelId = `${fieldId}-panel`;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<BusinessDateRange>(value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const anchored = useAnchoredSelect();
  const showPanel = open && (!isMobile || anchored);

  const close = useCallback((focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const position = useFloatingPanel({
    open: showPanel,
    anchorRef: triggerRef,
    panelRef,
    minWidth: 320,
    minHeight: 360,
    maxHeight: 560,
    preferredHeight: 520,
    onDismiss: () => close(false),
  });

  useEffect(() => {
    if (!showPanel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [showPanel, close]);

  const openPanel = () => {
    if (disabled) return;
    setPending(value);
    setOpen(true);
  };

  const activePreset = presets?.find((preset) => sameRange(preset.range, value));
  const displayValue = activePreset?.label ?? formatBusinessRangeLabel(value);
  const canApply = Boolean(pending.start && pending.end);

  const apply = () => {
    if (!pending.start || !pending.end) return;
    onValueChange({ start: pending.start, end: pending.end });
    close();
  };

  const choosePreset = (preset: DateRangePreset) => {
    onValueChange(preset.range);
    close();
  };

  const clear = () => {
    onValueChange({});
    close();
  };

  const pendingLabel = canApply
    ? formatBusinessRangeLabel(pending)
    : !pending.start && !pending.end
      ? 'Elige la fecha inicial y la final'
      : !pending.start
        ? 'Elige la fecha inicial'
        : 'Elige la fecha final';

  const panelContent = (
    <>
      {presets && presets.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.value}
              variant={sameRange(preset.range, value) ? 'secondary' : 'tertiary'}
              size="sm"
              onClick={() => choosePreset(preset)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
      <Calendar
        range={pending}
        onRangeChange={setPending}
        onCancel={() => close()}
        labelledBy={variant === 'field' ? `${fieldId}-label` : undefined}
        showToday={showToday}
      />
      {showHint ? (
        <p aria-live="polite" className="text-ui-11 text-text-secondary">
          {pendingLabel}
        </p>
      ) : null}
    </>
  );

  const footer = (
    <>
      <Button variant="tertiary" size="sm" onClick={clear}>
        Limpiar
      </Button>
      <Button size="sm" onClick={apply} disabled={!canApply}>
        Aplicar
      </Button>
    </>
  );

  const trigger = (
    <button
      ref={triggerRef}
      id={variant === 'field' ? fieldId : undefined}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={showPanel ? panelId : undefined}
      aria-label={variant === 'pill' ? label : undefined}
      disabled={disabled}
      onClick={() => (open ? close() : openPanel())}
      className={cn(
        variant === 'field'
          ? cn(controlClass, 'flex h-12 items-center justify-between gap-2 pr-3.5 text-left')
          : 'flex h-8 items-center justify-between gap-2 rounded-full border border-border-subtle bg-surface-default px-3 text-left text-ui-10-strong text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:bg-surface-sunken disabled:text-text-disabled',
        variant === 'pill' && className,
      )}
    >
      <span className={cn('truncate', !value.start && !value.end && 'text-text-secondary')}>
        {displayValue}
      </span>
      <IconCalendar size={16} className="shrink-0 text-text-secondary" />
    </button>
  );

  const overlays = (
    <>
      {showPanel ? (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={variant === 'field' ? `${fieldId}-label` : undefined}
          aria-label={variant === 'pill' ? label : undefined}
          style={{
            position: 'fixed',
            left: position?.left,
            width: position?.width,
            top: position?.top,
            bottom: position?.bottom,
            maxHeight: position?.maxHeight,
            visibility: position ? 'visible' : 'hidden',
          }}
          className="z-50 flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface-raised p-3 elevation-2"
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain">
            {panelContent}
          </div>
          <div className="mt-3 flex justify-end gap-2">{footer}</div>
        </div>
      ) : null}
      {open && isMobile && !anchored ? (
        <Modal open onClose={() => close()} title={label} footer={footer}>
          <div className="flex flex-col gap-3 text-text-primary">{panelContent}</div>
        </Modal>
      ) : null}
    </>
  );

  return variant === 'field' ? (
    <FieldShell id={fieldId} label={label} className={className}>
      {trigger}
      {overlays}
    </FieldShell>
  ) : (
    <>
      {trigger}
      {overlays}
    </>
  );
}

export type SelectOption = { value: string; label: string; icon?: ReactNode };

const SELECT_TYPEAHEAD_TIMEOUT = 500;
const ANCHORED_PANEL_MAX_WIDTH = 600;
const ANCHORED_PANEL_VIEWPORT_MARGIN = 16;

type SelectControlProps = {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  listboxLabel: string;
  ariaLabel?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  variant: 'field' | 'pill' | 'bare' | 'inline';
  /** Texto del disparador cuando se selecciona la primera opción (sin filtro). */
  placeholder?: string;
  /** Acerca el icono a la etiqueta y lo dibuja sin caja, para puntos de color. */
  compactIcon?: boolean;
  className?: string;
};

function SelectControl({
  id,
  value,
  onValueChange,
  options,
  listboxLabel,
  ariaLabel,
  name,
  required,
  disabled,
  invalid,
  describedBy,
  variant,
  placeholder,
  compactIcon,
  className,
}: SelectControlProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const typeahead = useRef({ text: '', at: 0 });
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const anchored = useAnchoredSelect();
  const mobileMenu = isMobile && anchored;
  const showPanel = open && (!isMobile || anchored);
  const listboxId = `${id}-listbox`;
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const selectedLabel = placeholder && value === options[0]?.value ? placeholder : selected?.label;

  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const closePanel = useCallback((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const openPanel = useCallback(() => {
    if (options.length === 0) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }, [options.length, selectedIndex]);

  const position = useFloatingPanel({
    open: showPanel,
    anchorRef: triggerRef,
    panelRef,
    minWidth: variant === 'pill' || variant === 'inline' ? 192 : undefined,
    maxHeight: anchored ? Number.POSITIVE_INFINITY : mobileMenu ? 340 : undefined,
    expandWidth: anchored && isMobile,
    fitContent: anchored && !isMobile,
    maxWidth: anchored ? ANCHORED_PANEL_MAX_WIDTH : undefined,
    viewportMargin: anchored ? ANCHORED_PANEL_VIEWPORT_MARGIN : undefined,
    onDismiss: closePanel,
  });

  useEffect(() => {
    if (!showPanel || activeIndex < 0) return;
    const panel = panelRef.current;
    const option = optionRefs.current[activeIndex];
    if (!panel || !option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < panel.scrollTop) panel.scrollTop = top;
    else if (bottom > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = bottom - panel.clientHeight;
    }
  }, [showPanel, activeIndex]);

  const commit = (index: number) => {
    const option = options[index];
    if (!option) return;
    closePanel(true);
    if (option.value !== value) onValueChange(option.value);
  };

  const moveActive = (delta: number) => {
    if (options.length === 0) return;
    setActiveIndex((current) => {
      const start = current >= 0 ? current : 0;
      return (start + delta + options.length) % options.length;
    });
  };

  const handleTypeahead = (key: string) => {
    const now = Date.now();
    const previous = typeahead.current;
    const text = (
      now - previous.at > SELECT_TYPEAHEAD_TIMEOUT ? key : previous.text + key
    ).toLowerCase();
    typeahead.current = { text, at: now };
    const match = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
    if (match < 0) return;
    setActiveIndex(match);
    if (!open) setOpen(true);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const { key } = event;

    if (key === 'Tab') {
      if (open) closePanel();
      return;
    }

    if (key === 'Escape') {
      if (open) {
        event.preventDefault();
        closePanel(true);
      }
      return;
    }

    if (key === 'ArrowDown') {
      event.preventDefault();
      if (open) moveActive(1);
      else openPanel();
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      if (open) moveActive(-1);
      else openPanel();
      return;
    }

    if (key === 'Home' || key === 'End') {
      if (!open) return;
      event.preventDefault();
      setActiveIndex(key === 'Home' ? 0 : options.length - 1);
      return;
    }

    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (open && activeIndex >= 0) commit(activeIndex);
      else openPanel();
      return;
    }

    if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      handleTypeahead(key);
    }
  };

  const handleOptionKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePanel(true);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      commit(index);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const next = (index + delta + options.length) % options.length;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    }
  };

  const autofocusIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const renderOptions = (mobile: boolean) =>
    options.map((option, index) => (
      <div
        key={option.value}
        ref={(element) => {
          optionRefs.current[index] = element;
        }}
        id={optionId(index)}
        role="option"
        aria-selected={index === selectedIndex}
        data-autofocus={mobile && index === autofocusIndex ? true : undefined}
        tabIndex={mobile ? 0 : undefined}
        onKeyDown={mobile ? (event) => handleOptionKeyDown(event, index) : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={() => setActiveIndex(index)}
        onClick={() => commit(index)}
        className={cn(
          'flex cursor-pointer items-center rounded-md px-3 text-ui-13 text-text-primary',
          compactIcon ? 'gap-1' : 'gap-2',
          mobile ? 'min-h-11 py-3' : 'py-2',
          index === activeIndex && 'bg-surface-sunken',
          index === selectedIndex && 'text-ui-13-strong',
        )}
      >
        {option.icon ? (
          compactIcon ? (
            <span aria-hidden="true" className="inline-flex shrink-0 items-center">
              {option.icon}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center"
            >
              {option.icon}
            </span>
          )
        ) : null}
        <span className="min-w-0 flex-1 truncate">{option.label}</span>
      </div>
    ));

  return (
    <>
      <button
        type="button"
        role="combobox"
        id={id}
        ref={triggerRef}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-haspopup="listbox"
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        aria-required={required ? true : undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        data-value={value}
        onClick={() => {
          if (open) closePanel();
          else openPanel();
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          variant === 'field'
            ? cn(
                controlClass,
                'flex h-12 items-center justify-between gap-2 pr-3.5 text-left',
                invalid && 'border-status-danger',
              )
            : variant === 'bare'
              ? 'flex items-center justify-between gap-1 text-left text-ui-13-semibold-tall text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
              : variant === 'inline'
                ? 'inline-flex max-w-full items-center gap-0.5 rounded-sm text-left text-ui-11 font-normal text-text-secondary transition-colors duration-fast hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
                : 'flex h-8 items-center justify-between gap-2 rounded-full border border-border-subtle bg-surface-default px-3 text-left text-ui-10-strong text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:bg-surface-sunken disabled:text-text-disabled',
          open && 'relative z-50',
          className,
        )}
      >
        <span className={cn('flex min-w-0 items-center', compactIcon ? 'gap-1' : 'gap-2')}>
          {selected?.icon ? (
            compactIcon ? (
              <span aria-hidden="true" className="inline-flex shrink-0 items-center">
                {selected.icon}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center"
              >
                {selected.icon}
              </span>
            )
          ) : null}
          <span className="truncate">{selectedLabel ?? ''}</span>
        </span>
        <IconChevronDown
          size={16}
          className={cn(
            'shrink-0 text-text-secondary transition-transform duration-fast motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      {showPanel && anchored ? <FloatingScrim onDismiss={closePanel} /> : null}
      {showPanel ? (
        <div
          id={listboxId}
          ref={panelRef}
          role="listbox"
          aria-label={listboxLabel}
          style={{
            position: 'fixed',
            left: position?.left,
            width: position?.width,
            top: position?.top,
            bottom: position?.bottom,
            maxHeight: position?.maxHeight,
            visibility: position ? 'visible' : 'hidden',
          }}
          className="z-50 overflow-y-auto overscroll-contain rounded-lg border border-border-subtle bg-surface-raised p-1 elevation-2"
        >
          {renderOptions(mobileMenu)}
        </div>
      ) : null}
      {open && isMobile && !anchored ? (
        <Modal open onClose={() => closePanel(true)} title={ariaLabel ?? listboxLabel}>
          <div
            id={listboxId}
            role="listbox"
            aria-label={listboxLabel}
            className="flex flex-col gap-1"
          >
            {renderOptions(true)}
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export type SelectFieldProps = {
  label: string;
  help?: string;
  error?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  containerClassName?: string;
};

export function SelectField({
  label,
  help,
  error,
  id,
  name,
  required,
  disabled,
  options,
  value,
  onValueChange,
  className,
  containerClassName,
}: SelectFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldShell
      id={fieldId}
      label={label}
      help={help}
      error={error}
      required={required}
      className={containerClassName}
    >
      <SelectControl
        id={fieldId}
        listboxLabel={label}
        value={value}
        onValueChange={onValueChange}
        options={options}
        name={name}
        required={required}
        disabled={disabled}
        invalid={Boolean(error)}
        describedBy={error ? `${fieldId}-error` : help ? `${fieldId}-help` : undefined}
        variant="field"
        className={className}
      />
    </FieldShell>
  );
}

export function SelectPill({
  ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  className,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
}) {
  const generated = useId();
  return (
    <SelectControl
      id={`pill-${generated}`}
      listboxLabel={ariaLabel}
      ariaLabel={ariaLabel}
      value={value}
      onValueChange={onChange}
      options={options}
      variant="pill"
      placeholder={placeholder}
      className={className}
    />
  );
}

/** Selector de cuenta en línea, sin caja, para usar como etiqueta del saldo. */
export function SelectLabel({
  ariaLabel,
  value,
  onChange,
  options,
  className,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
}) {
  const generated = useId();
  return (
    <SelectControl
      id={`label-${generated}`}
      listboxLabel={ariaLabel}
      ariaLabel={ariaLabel}
      value={value}
      onValueChange={onChange}
      options={options}
      variant="bare"
      className={className}
    />
  );
}

/** Selector compacto en línea para editar un valor dentro de una fila. */
export function SelectInline({
  ariaLabel,
  value,
  onChange,
  options,
  compactIcon,
  className,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Acerca el icono a la etiqueta y lo dibuja sin caja, para puntos de color. */
  compactIcon?: boolean;
  className?: string;
}) {
  const generated = useId();
  return (
    <SelectControl
      id={`inline-${generated}`}
      listboxLabel={ariaLabel}
      ariaLabel={ariaLabel}
      value={value}
      onValueChange={onChange}
      options={options}
      variant="inline"
      compactIcon={compactIcon}
      className={className}
    />
  );
}

export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & {
  id?: string;
  /** Muestra el distintivo del atajo global; desactívalo si este campo no lo abre. */
  showShortcut?: boolean;
};

export function SearchField({ className, showShortcut = true, ...props }: SearchFieldProps) {
  const generated = useId();
  const fieldId = props.id ?? generated;
  return (
    <div className={cn('relative', className)}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary">
        <IconSearch size={16} />
      </span>
      <input
        id={fieldId}
        type="search"
        className={cn(
          'text-control-touch h-10 w-full rounded-full border border-border-subtle bg-surface-default pl-10 pr-12 text-ui-11 text-text-primary placeholder:text-text-tertiary',
          'focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        )}
        {...props}
      />
      {showShortcut ? (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded border border-border-subtle px-1 text-ui-9 text-text-tertiary">
          ⌘K
        </span>
      ) : null}
    </div>
  );
}

const CURRENCY_LOCALE: Record<string, string> = {
  EUR: 'es-ES',
  USD: 'en-US',
  GBP: 'en-GB',
  JPY: 'ja-JP',
};

function currencyPresentation(currency: string): { symbol: string; prefix: boolean } {
  const code = currency.toUpperCase();
  const locale = CURRENCY_LOCALE[code] ?? 'es-ES';
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
  }).formatToParts(0);
  const currencyIndex = parts.findIndex((part) => part.type === 'currency');
  const numberIndex = parts.findIndex((part) => part.type === 'integer');
  return {
    symbol: currencyIndex >= 0 ? (parts[currencyIndex]?.value ?? code) : code,
    prefix: currencyIndex >= 0 && numberIndex >= 0 ? currencyIndex < numberIndex : true,
  };
}

export type AmountFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'value'> & {
  label: string;
  value: string;
  currency: string;
  help?: string;
  error?: string;
  id?: string;
};

export function AmountField({
  label,
  value,
  currency,
  help,
  error,
  id,
  required,
  className,
  ...props
}: AmountFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const { symbol, prefix } = currencyPresentation(currency);
  return (
    <FieldShell id={fieldId} label={label} help={help} error={error} required={required}>
      <div className="relative">
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 -translate-y-1/2 text-ui-14-strong text-text-tertiary',
            prefix ? 'left-4' : 'right-4',
          )}
        >
          {symbol}
        </span>
        <input
          id={fieldId}
          inputMode="decimal"
          value={value}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : help ? `${fieldId}-help` : undefined}
          className={cn(
            controlClass,
            'h-16 text-right font-tabular text-ui-20-strong',
            prefix ? 'pl-12' : 'pr-12',
            error && 'border-status-danger',
            className,
          )}
          {...props}
        />
      </div>
    </FieldShell>
  );
}

export type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  help?: string;
  disabled?: boolean;
  id?: string;
  /** Mantiene la etiqueta accesible pero oculta el texto visible. */
  hideLabel?: boolean;
};

export function Switch({
  checked,
  onChange,
  label,
  help,
  disabled,
  id,
  hideLabel = false,
}: SwitchProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const helpMode = useFieldHelpMode();
  const tooltipHelp = helpMode === 'tooltip' && !hideLabel ? help : undefined;
  const helpId = `${fieldId}-help`;
  const labelClass = hideLabel ? 'sr-only' : 'text-ui-12-strong text-text-primary';
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        {tooltipHelp ? (
          <div className="group relative flex min-h-5 items-center gap-1.5">
            <label htmlFor={fieldId} className={labelClass}>
              {label}
            </label>
            <FieldHelpTooltip id={helpId} label={label} text={tooltipHelp} />
          </div>
        ) : (
          <label htmlFor={fieldId} className={labelClass}>
            {label}
          </label>
        )}
        {!tooltipHelp && help ? (
          <p id={helpId} className="text-ui-10 text-text-tertiary">
            {help}
          </p>
        ) : null}
      </div>
      <button
        id={fieldId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-describedby={help ? helpId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2',
          checked
            ? 'border-text-primary bg-text-primary'
            : 'border-border-strong bg-surface-sunken',
          disabled && 'opacity-50',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block h-5.5 w-5.5 rounded-full bg-surface-default shadow transition-transform duration-fast',
            checked ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </button>
    </div>
  );
}

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
};

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  const generated = useId();
  const fieldId = props.id ?? generated;
  return (
    <label
      htmlFor={fieldId}
      className={cn(
        'flex cursor-pointer items-center gap-3 text-ui-12 text-text-primary',
        className,
      )}
    >
      <input
        id={fieldId}
        type="checkbox"
        className="h-5 w-5 rounded-sm border-border-strong text-text-primary accent-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        {...props}
      />
      {label}
    </label>
  );
}
