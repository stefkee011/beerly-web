import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { API_URL } from '../config';
import { useAuth } from '../auth';
import { imageSrc } from '../images';
import { countryName } from '../countries';
import { errorKey } from '../errors';
import { Combobox } from '../components/Combobox';
import { NewEntryPanel } from '../components/NewEntryPanel';
import { createBrewery, createStyle, searchBreweries, searchStyles } from '../lookups';
import type { BeerStyle, Brewery } from '../types';

const inputStyle =
  'w-full rounded-xl bg-neutral-900 px-4 py-3 text-base outline-none ring-1 ring-neutral-800 focus:ring-neutral-600';
const labelStyle = 'mb-1.5 block text-xs uppercase tracking-wide text-neutral-500';

const rejectMessages: Record<string, string> = {
  not_beer: 'addBeer.notBeer',
  person: 'addBeer.person',
  watermark: 'addBeer.watermark',
  poor_quality: 'addBeer.poorQuality',
};

function AddBeer() {
  const { t, i18n } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [brewery, setBrewery] = useState<Brewery | null>(null);
  const [style, setStyle] = useState<BeerStyle | null>(null);
  const [abv, setAbv] = useState('');
  const [imagePath, setImagePath] = useState('');
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [existingBeerId, setExistingBeerId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [addingBrewery, setAddingBrewery] = useState<string | null>(null);
  const [addingStyle, setAddingStyle] = useState<string | null>(null);

  const language = i18n.resolvedLanguage ?? 'en';

  if (!token) {
    return (
      <p className="text-neutral-500">
        <Trans
          i18nKey="addBeer.loginPrompt"
          components={{ loginLink: <Link to="/login" className="text-neutral-300 underline" /> }}
        />
      </p>
    );
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');
    setUploading(true);

    try {
      const body = new FormData();
      body.append('file', file);

      const res = await fetch(`${API_URL}/api/images`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (res.ok) {
        const data = await res.json();
        setImagePath(data.imageUrl);
      } else if (res.status === 401) {
        setPhotoError(t('common.sessionExpired'));
      } else if (res.status === 422) {
        const data = await res.json().catch(() => null);
        setPhotoError(t(rejectMessages[data?.code] ?? 'addBeer.photoRejected'));
      } else if (res.status === 400) {
        const data = await res.json().catch(() => null);
        setPhotoError(
          data?.code === 'too_small'
            ? t('addBeer.tooSmall', { min: data.min })
            : t('addBeer.photoRejected'),
        );
      } else if (res.status === 429) {
        setPhotoError(t('addBeer.tooManyUploads'));
      } else if (res.status === 503) {
        setPhotoError(t('addBeer.unavailable'));
      } else {
        setPhotoError(t('addBeer.photoRejected'));
      }
    } catch {
      setPhotoError(t('common.serverError'));
    } finally {
      setUploading(false);
      e.target.value = ''; // lets the same file be picked again
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setExistingBeerId(null);

    if (!brewery || !style || !imagePath) {
      setError(t('addBeer.invalid'));
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/beers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          breweryId: brewery.id,
          styleId: style.id,
          abvPercentage: Number(abv),
          imageUrl: imagePath,
        }),
      });

      if (res.status === 201) {
        const beer = await res.json();
        navigate(`/beers/${beer.id}`);
        return;
      }

      if (res.status === 401) {
        setError(t('common.sessionExpired'));
        return;
      }

      const data = await res.json().catch(() => null);

      if (res.status === 409 && data?.code === 'beer_exists') {
        setExistingBeerId(data.beerId);
      }

      setError(data?.code ? t(errorKey(data.code)) : t('addBeer.invalid'));
    } catch {
      setError(t('common.serverError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold tracking-tight">{t('addBeer.title')}</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label className={labelStyle}>{t('addBeer.photo')}</label>

          <label className="block size-48 cursor-pointer overflow-hidden rounded-2xl bg-neutral-900 ring-1 ring-neutral-800 transition hover:bg-neutral-800">
            {imagePath ? (
              <img src={imageSrc(imagePath)} alt="" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center p-4 text-center text-sm text-neutral-500">
                {uploading ? t('addBeer.uploading') : t('addBeer.choosePhoto')}
              </span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              disabled={uploading}
              className="hidden"
            />
          </label>

          {photoError && <p className="mt-2 text-sm text-red-400">{photoError}</p>}
        </div>

        <div>
          <label className={labelStyle}>{t('addBeer.name')}</label>
          <input
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            required
            className={inputStyle}
          />
        </div>

        <Combobox<Brewery>
          label={t('addBeer.brewery')}
          value={brewery}
          onChange={setBrewery}
          search={searchBreweries}
          getKey={(b) => b.id}
          getLabel={(b) => b.name}
          renderMeta={(b) => (
            <span className="ml-3 shrink-0 text-xs text-neutral-500">
              {countryName(b.country, language)}
              {!b.verified && ` · ${t('addBeer.isNew')}`}
            </span>
          )}
          placeholder={t('addBeer.searchBrewery')}
          noResultsText={t('addBeer.noResults')}
          addNewText={t('addBeer.addBrewery')}
          onAddNew={(typed) => setAddingBrewery(typed)}
        />

        {addingBrewery !== null && (
          <NewEntryPanel<Brewery>
            title={t('addBeer.newBreweryTitle')}
            submitLabel={t('addBeer.submitBrewery')}
            initialName={addingBrewery}
            withCountry
            submit={(entryName, country, confirmNew) => createBrewery(token, entryName, country, confirmNew)}
            describe={(b) => countryName(b.country, language)}
            onDone={(item) => {
              setBrewery(item);
              setAddingBrewery(null);
            }}
            onCancel={() => setAddingBrewery(null)}
          />
        )}

        {brewery && (
          <p className="-mt-2 text-sm text-neutral-500">
            {t('addBeer.country')}: {countryName(brewery.country, language)}
          </p>
        )}

        <Combobox<BeerStyle>
          label={t('addBeer.style')}
          value={style}
          onChange={setStyle}
          search={searchStyles}
          getKey={(s) => s.id}
          getLabel={(s) => s.name}
          renderMeta={(s) => (
            <span className="ml-3 shrink-0 text-xs text-neutral-500">
              {s.verified ? s.family : t('addBeer.isNew')}
            </span>
          )}
          placeholder={t('addBeer.searchStyle')}
          noResultsText={t('addBeer.noResults')}
          addNewText={t('addBeer.addStyle')}
          onAddNew={(typed) => setAddingStyle(typed)}
        />

        {addingStyle !== null && (
          <NewEntryPanel<BeerStyle>
            title={t('addBeer.newStyleTitle')}
            submitLabel={t('addBeer.submitStyle')}
            initialName={addingStyle}
            submit={(entryName, _country, confirmNew) => createStyle(token, entryName, confirmNew)}
            onDone={(item) => {
              setStyle(item);
              setAddingStyle(null);
            }}
            onCancel={() => setAddingStyle(null)}
          />
        )}

        <div>
          <label className={labelStyle}>{t('addBeer.abv')}</label>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="0"
            max="70"
            value={abv}
            onChange={(e) => setAbv(e.target.value)}
            required
            className={inputStyle}
          />
        </div>

        {error && (
          <p className="text-sm text-red-400">
            {error}
            {existingBeerId && (
              <>
                {' '}
                <Link to={`/beers/${existingBeerId}`} className="underline">
                  {t('addBeer.viewExisting')}
                </Link>
              </>
            )}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-neutral-100 py-3 font-medium text-neutral-950 transition hover:bg-white disabled:opacity-50"
        >
          {submitting ? t('addBeer.submitting') : t('addBeer.submit')}
        </button>
      </form>
    </div>
  );
}

export default AddBeer;