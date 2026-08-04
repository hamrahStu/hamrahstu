/**
 * components/ui/MultiCombobox.jsx
 *
 * Client Component: Searchable Multi-Select Combobox dropdown.
 *
 * Allows users to:
 * 1. Click to view full list of options.
 * 2. Type text in the input to dynamically search & filter options in real time.
 * 3. Select multiple options — each appears as a chip inside the input.
 * 4. Remove individual chips with the × button or remove the last chip with Backspace.
 * 5. Navigate using keyboard (ArrowUp, ArrowDown, Enter, Escape).
 *
 * Value: comma-separated string (e.g. "Turkish,English") for URL compat.
 */

'use client';

import { useState, useRef, useEffect, useMemo, useId } from 'react';

/**
 * @param {Object} props
 * @param {string} props.id - HTML element id
 * @param {string} props.value - Comma-separated selected values
 * @param {Function} props.onChange - Callback `(val: string) => void`  (comma-joined or '')
 * @param {Array<string>} props.options - Array of string options
 * @param {string} props.placeholder - Input placeholder text
 * @param {string} [props.className] - Additional wrapper class
 */
export function MultiCombobox({
  id,
  value = '',
  onChange,
  options = [],
  placeholder = 'Select or type to search...',
  className = '',
}) {
  const uid = useId();
  const listboxId = `${id ?? uid}-listbox`;

  // Parse current values from the comma-separated string
  const selectedValues = useMemo(
    () => (value ? value.split(',').map((v) => v.trim()).filter(Boolean) : []),
    [value]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Filter options based on typed query, exclude already selected
  const filteredOptions = useMemo(() => {
    const lower = query.toLowerCase().trim();
    return options.filter(
      (opt) => opt && (!lower || opt.toLowerCase().includes(lower))
    );
  }, [options, query]);

  const MAX_VISIBLE = 150;
  const visibleOptions = useMemo(
    () =>
      filteredOptions.length > MAX_VISIBLE && !query
        ? filteredOptions.slice(0, MAX_VISIBLE)
        : filteredOptions,
    [filteredOptions, query]
  );
  const isTruncated = !query && filteredOptions.length > MAX_VISIBLE;

  // Reset highlight index when visible options change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [visibleOptions]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = (opt) => {
    const next = selectedValues.includes(opt)
      ? selectedValues.filter((v) => v !== opt)
      : [...selectedValues, opt];
    onChange?.(next.join(','));
    setQuery('');
    inputRef.current?.focus();
  };

  const handleRemoveChip = (e, opt) => {
    e.stopPropagation();
    const next = selectedValues.filter((v) => v !== opt);
    onChange?.(next.join(','));
  };

  const handleClearAll = (e) => {
    e.stopPropagation();
    setQuery('');
    setIsOpen(false);
    onChange?.('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Backspace' && !query && selectedValues.length > 0) {
      // Remove last chip
      const next = selectedValues.slice(0, -1);
      onChange?.(next.join(','));
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev < visibleOptions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : visibleOptions.length - 1
        );
      }
    } else if (e.key === 'Enter') {
      if (isOpen && visibleOptions.length > 0) {
        e.preventDefault();
        handleToggle(visibleOptions[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery('');
    }
  };

  const activeDescendantId =
    isOpen && visibleOptions.length > 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  const hasSelections = selectedValues.length > 0;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Input + chips */}
      <div
        className={`flex flex-wrap items-center gap-1 min-h-[38px] rounded-2xl border bg-white/60 backdrop-blur-md px-2.5 py-1.5 text-xs font-semibold shadow-2xs transition-all cursor-text ${
          isOpen
            ? 'border-rose-600 bg-white/95 ring-2 ring-rose-500/20'
            : 'border-slate-200/90 hover:border-slate-300'
        }`}
        onClick={() => {
          setIsOpen(true);
          inputRef.current?.focus();
        }}
      >
        {/* Chips */}
        {selectedValues.map((val) => (
          <span
            key={val}
            className="inline-flex items-center gap-1 bg-rose-600 text-white rounded-lg px-2 py-0.5 text-[10px] font-bold leading-tight max-w-[140px] flex-shrink-0"
          >
            <span className="truncate">{val}</span>
            <button
              type="button"
              onClick={(e) => handleRemoveChip(e, val)}
              aria-label={`Remove ${val}`}
              className="flex-shrink-0 rounded-full hover:bg-rose-800/60 transition-colors p-0.5"
            >
              <svg className="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        ))}

        {/* Invisible text input */}
        <input
          id={id}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={activeDescendantId}
          aria-haspopup="listbox"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={hasSelections ? '' : placeholder}
          className="flex-1 min-w-[80px] bg-transparent outline-none text-slate-800 placeholder:text-slate-400 py-0.5"
          autoComplete="off"
        />

        {/* Clear all / dropdown arrow */}
        <div className="flex-shrink-0 flex items-center">
          {hasSelections ? (
            <button
              type="button"
              onClick={handleClearAll}
              aria-label="Clear all selections"
              className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
            >
              <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setIsOpen((prev) => !prev); }}
              aria-label="Open options"
              aria-expanded={isOpen}
              tabIndex={-1}
              className="text-slate-400 hover:text-slate-700 transition-colors"
            >
              <svg
                aria-hidden="true"
                className={`h-3.5 w-3.5 transform transition-transform duration-200 ${isOpen ? 'rotate-180 text-rose-600' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Options Dropdown list */}
      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          aria-label={placeholder}
          className="absolute z-40 mt-1.5 max-h-60 w-full overflow-auto rounded-2xl border border-white/80 bg-white/90 backdrop-blur-2xl py-1 text-xs shadow-xl ring-1 ring-slate-900/5 focus:outline-none scrollbar-thin"
        >
          {/* Clear all option */}
          <li
            id={`${listboxId}-opt-clear`}
            role="option"
            aria-selected={!hasSelections}
            onClick={() => { onChange?.(''); setQuery(''); setIsOpen(false); }}
            className={`cursor-pointer px-3.5 py-2 font-bold transition-colors border-b border-slate-100 ${
              !hasSelections ? 'bg-rose-50/90 text-rose-800 border-l-2 border-rose-600' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            All {id ? id.replace('filter-', '') : 'options'}
          </li>

          {filteredOptions.length === 0 ? (
            <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-center text-slate-400 font-medium">
              No matching options found
            </li>
          ) : (
            <>
              {visibleOptions.map((opt, idx) => {
                const isSelected = selectedValues.includes(opt);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={opt}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleToggle(opt)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`cursor-pointer px-3.5 py-2 transition-colors flex items-center gap-2 font-medium ${
                      isSelected
                        ? 'bg-rose-50/90 text-rose-900 font-bold border-l-2 border-rose-600'
                        : isHighlighted
                        ? 'bg-slate-100/80 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {/* Checkbox indicator */}
                    <span
                      className={`flex-shrink-0 h-3.5 w-3.5 rounded border flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-rose-600 border-rose-600'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && (
                        <svg className="h-2.5 w-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </span>
                    <span className="truncate">{opt}</span>
                  </li>
                );
              })}
              {isTruncated && (
                <li role="option" aria-selected={false} aria-disabled="true" className="px-3.5 py-2 text-center text-[10px] text-slate-400 font-semibold border-t border-slate-100 bg-slate-50/60">
                  Showing {MAX_VISIBLE} of {filteredOptions.length} — type to search
                </li>
              )}
            </>
          )}
        </ul>
      )}
    </div>
  );
}
