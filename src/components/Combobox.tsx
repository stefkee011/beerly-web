import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface ComboboxProps<T> {
  label: string;
  value: T | null;
  onChange: (item: T | null) => void;
  search: (query: string) => Promise<T[]>;
  getKey: (item: T) => number;
  getLabel: (item: T) => string;
  renderMeta?: (item: T) => ReactNode;
  placeholder: string;
  noResultsText: string;
  addNewText?: string;
  onAddNew?: (typed: string) => void;
}

export function Combobox<T>({
  label,
  value,
  onChange,
  search,
  getKey,
  getLabel,
  renderMeta,
  placeholder,
  noResultsText,
  addNewText,
  onAddNew,
}: ComboboxProps<T>) {
  const { t } = useTranslation();
  const id = useId();
  const [query, setQuery] = useState(value ? getLabel(value) : '');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [openUp, setOpenUp] = useState(false);
  const latest = useRef(0);


  useEffect(() => {
    if (value) setQuery(getLabel(value));
  }, [value]);


  useEffect(() => {
    if (!open) return;

    const current = ++latest.current;
    setLoading(true);

    const timer = setTimeout(() => {
      search(query.trim())
        .then((results) => {
          if (current !== latest.current) return;
          setItems(results);
          setActive(0);
        })
        .catch(() => {
          if (current === latest.current) setItems([]);
        })
        .finally(() => {
          if (current === latest.current) setLoading(false);
        });
    }, 200);

    return () => clearTimeout(timer);
  }, [query, open]);

  // Open towards whichever side of the field has more room
  useEffect(() => {
    if (!open || !inputRef.current) return;

    const rect = inputRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setOpenUp(below < 300 && rect.top > below);
  }, [open]);

  const rowCount = items.length + (onAddNew ? 1 : 0);

  function select(item: T) {
    onChange(item);
    setQuery(getLabel(item));
    setOpen(false);
  }

  function addNew() {
    setOpen(false);
    onAddNew?.(query.trim());
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(rowCount - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (active < items.length) select(items[active]);
      else if (onAddNew) addNew();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="mb-1.5 block text-xs uppercase tracking-wide text-neutral-500">
        {label}
      </label>

      <input
        ref={inputRef}
        id={`${id}-input`}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        value={query}
        placeholder={placeholder}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKey}
        className="w-full rounded-xl bg-neutral-900 px-4 py-3 text-base outline-none ring-1 ring-neutral-800 focus:ring-neutral-600"
      />

      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className={`absolute z-20 w-full max-h-72 overflow-auto rounded-xl bg-neutral-900 py-1 shadow-lg ring-1 ring-neutral-700 ${
            openUp ? 'bottom-full mb-2' : 'mt-2'
          }`}
        >
          {loading && items.length === 0 && (
            <li className="px-4 py-3 text-sm text-neutral-500">{t('common.loading')}</li>
          )}
          {!loading && items.length === 0 && (
            <li className="px-4 py-3 text-sm text-neutral-500">{noResultsText}</li>
          )}

          {items.map((item, index) => (
            <li
              key={getKey(item)}
              id={`${id}-opt-${index}`}
              role="option"
              aria-selected={value !== null && getKey(value) === getKey(item)}
              onMouseDown={(e) => {
                e.preventDefault(); 
                select(item);
              }}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center justify-between px-4 py-2.5 ${
                active === index ? 'bg-neutral-800' : ''
              }`}
            >
              <span className="truncate">{getLabel(item)}</span>
              {renderMeta?.(item)}
            </li>
          ))}

          {onAddNew && addNewText && (
            <li
              id={`${id}-opt-${items.length}`}
              role="option"
              aria-selected={false}
              onMouseDown={(e) => {
                e.preventDefault();
                addNew();
              }}
              onMouseEnter={() => setActive(items.length)}
              className={`cursor-pointer border-t border-neutral-800 px-4 py-3 text-sm text-neutral-300 ${
                active === items.length ? 'bg-neutral-800' : ''
              }`}
            >
              {addNewText}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}