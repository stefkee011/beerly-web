import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CountrySelect } from './CountrySelect';
import { errorKey } from '../errors';
import type { CreateResult } from '../lookups';

interface NewEntryPanelProps<T extends { id: number; name: string }> {
  title: string;
  submitLabel: string;
  initialName: string;
  withCountry?: boolean;
  submit: (name: string, country: string, confirmNew: boolean) => Promise<CreateResult<T>>;
  describe?: (item: T) => string;
  onDone: (item: T) => void;
  onCancel: () => void;
}

export function NewEntryPanel<T extends { id: number; name: string }>({
  title,
  submitLabel,
  initialName,
  withCountry,
  submit,
  describe,
  onDone,
  onCancel,
}: NewEntryPanelProps<T>) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [country, setCountry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<T[]>([]);

  async function send(confirmNew: boolean) {
    setError('');

    if (withCountry && !country) {
      setError(t(errorKey('country_required')));
      return;
    }

    setBusy(true);
    try {
      const result = await submit(name.trim(), country, confirmNew);

      if (result.kind === 'created' || result.kind === 'existing') {
        onDone(result.item);
      } else if (result.kind === 'similar') {
        setSuggestions(result.suggestions);
      } else {
        setSuggestions([]);
        setError(t(errorKey(result.code)));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl bg-neutral-900 p-4 ring-1 ring-neutral-800">
      <p className="text-sm font-medium text-neutral-300">{title}</p>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wide text-neutral-500">
          {t('addBeer.nameLabel')}
        </label>
        <input
          value={name}
          maxLength={100}
          onChange={(e) => {
            setName(e.target.value);
            setSuggestions([]);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault(); 
              void send(false);
            }
          }}
          className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-base outline-none ring-1 ring-neutral-700 focus:ring-neutral-500"
        />
      </div>

      {withCountry && (
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wide text-neutral-500">
            {t('addBeer.country')}
          </label>
          <CountrySelect value={country} onChange={setCountry} placeholder="—" className="w-full px-4 py-3" />
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-neutral-400">{t('addBeer.didYouMean')}</p>

          {suggestions.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-neutral-800 px-4 py-2.5">
              <span className="truncate">
                {item.name}
                {describe && <span className="ml-2 text-xs text-neutral-500">{describe(item)}</span>}
              </span>
              <button
                type="button"
                onClick={() => onDone(item)}
                className="shrink-0 text-sm text-neutral-100 underline"
              >
                {t('addBeer.useThis')}
              </button>
            </div>
          ))}

          <button
            type="button"
            disabled={busy}
            onClick={() => void send(true)}
            className="text-sm text-neutral-400 underline disabled:opacity-50"
          >
            {t('addBeer.differentOne')}
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void send(false)}
          className="rounded-xl bg-neutral-100 px-5 py-2.5 font-medium text-neutral-950 transition hover:bg-white disabled:opacity-50"
        >
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="text-sm text-neutral-400 hover:text-neutral-100">
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}