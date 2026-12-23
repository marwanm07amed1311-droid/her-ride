import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Icon } from './Icons.jsx';

/**
 * Address field with real type-ahead search (Nominatim through our server).
 * A place is only ever set by picking a real search result.
 */
export default function PlaceInput({ label, icon, value, onChange, placeholder, tone = 'magenta' }) {
  const [text, setText] = useState(value?.label || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const timer = useRef(null);
  const abort = useRef(null);
  const boxRef = useRef(null);
  const skipNextSearch = useRef(false);

  // Keep the field in sync when the place is set from outside (favorite, reset).
  useEffect(() => {
    if (value?.label && value.label !== text) setText(value.label);
    if (!value && text) setText('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  function runSearch(q) {
    if (abort.current) abort.current.abort();
    const controller = new AbortController();
    abort.current = controller;
    setLoading(true);
    setError('');
    api
      .searchPlaces(q, controller.signal)
      .then(({ places }) => {
        setResults(places);
        setOpen(true);
        setActive(-1);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setResults([]);
        setOpen(true);
      })
      .finally(() => setLoading(false));
  }

  function handleChange(e) {
    const q = e.target.value;
    setText(q);
    if (value) onChange(null);
    clearTimeout(timer.current);
    if (q.trim().length < 3) {
      setResults([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    timer.current = setTimeout(() => runSearch(q.trim()), 350);
  }

  function pick(place) {
    skipNextSearch.current = true;
    setText(place.label);
    setResults([]);
    setOpen(false);
    setActive(-1);
    onChange(place);
  }

  function clear() {
    setText('');
    setResults([]);
    setOpen(false);
    onChange(null);
  }

  function onKeyDown(e) {
    if (!open || !results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="place" ref={boxRef}>
      <div className={`place-field tone-${tone}`}>
        <span className="place-icon">
          <Icon name={icon} size={19} />
        </span>
        <div className="place-body">
          <span className="place-label">{label}</span>
          <input
            value={text}
            onChange={handleChange}
            onKeyDown={onKeyDown}
            onFocus={() => results.length && setOpen(true)}
            placeholder={placeholder}
            spellCheck="false"
            autoComplete="off"
            aria-label={label}
          />
        </div>
        {loading && <span className="spinner" />}
        {!loading && text && (
          <button type="button" className="icon-btn subtle" onClick={clear} aria-label={`Clear ${label}`}>
            <Icon name="x" size={15} />
          </button>
        )}
      </div>

      {open && (
        <div className="suggestions">
          {error && <div className="suggestion-error">{error}</div>}
          {!error && !results.length && !loading && (
            <div className="suggestion-empty">No places found. Try a street or area name in Cairo.</div>
          )}
          {results.map((place, i) => (
            <button
              type="button"
              key={place.id}
              className={`suggestion ${i === active ? 'active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(place)}
            >
              <Icon name="pin" size={17} />
              <span>
                <strong>{place.label}</strong>
                <em>{place.address}</em>
              </span>
            </button>
          ))}
          {results.length > 0 && <div className="suggestion-foot">Results from OpenStreetMap</div>}
        </div>
      )}
    </div>
  );
}
