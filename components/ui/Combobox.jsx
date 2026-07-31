/**
 * components/ui/Combobox.js
 *
 * Client Component: Searchable Combobox dropdown.
 *
 * Allows users to:
 * 1. Click to view full list of options.
 * 2. Type text in the input to dynamically search & filter options in real time.
 * 3. Clear current selection with a single click.
 * 4. Navigate using keyboard (ArrowUp, ArrowDown, Enter, Escape).
 *
 * Accessibility: implements WAI-ARIA Combobox pattern
 * https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
 */

'use client';

import { useState, useRef, useEffect, useMemo, useId } from 'react';

/**
 * @param {Object} props
 * @param {string} props.id - HTML element id
 * @param {string} props.value - Currently selected string value
 * @param {Function} props.onChange - Callback `(val: string) => void`
 * @param {Array<string>} props.options - Array of string options
 * @param {string} props.placeholder - Input placeholder text
 * @param {string} [props.className] - Additional wrapper class
 */
export function Combobox({
  id,
  value = '',
  onChange,
  options = [],
  placeholder = 'Select or type to search...',
  className = '',
}) {
  const uid = useId();
  const listboxId = `${id ?? uid}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Sync internal search input query when prop value changes
  useEffect(() => {
    setQuery(value ?? '');
  }, [value]);

  // Filter options based on typed query
  const filteredOptions = useMemo(() => {
    if (!query) return options;
    const lower = query.toLowerCase().trim();
    return options.filter((opt) => opt && opt.toLowerCase().includes(lower));
  }, [options, query]);

  // Cap the rendered list to avoid painting thousands of DOM nodes.
  // When the user types a query the full filtered set is shown; unfiltered
  // large lists are capped so the initial open is instant.
  const MAX_VISIBLE = 150;
  const visibleOptions = useMemo(
    () => (filteredOptions.length > MAX_VISIBLE && !query ? filteredOptions.slice(0, MAX_VISIBLE) : filteredOptions),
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
        // Revert query text to current value if not matching
        setQuery(value ?? '');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value]);

  const handleSelect = (selectedVal) => {
    setQuery(selectedVal);
    setIsOpen(false);
    if (onChange) {
      onChange(selectedVal);
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setQuery('');
    setIsOpen(false);
    if (onChange) {
      onChange('');
    }
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
      }
    } else if (e.key === 'Enter') {
      if (isOpen && visibleOptions.length > 0) {
        e.preventDefault();
        handleSelect(visibleOptions[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery(value ?? '');
    }
  };

  // The id of the currently highlighted option, for aria-activedescendant
  const activeDescendantId =
    isOpen && visibleOptions.length > 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative">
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
          placeholder={placeholder}
          className="block w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md py-2.5 pl-3.5 pr-8 text-xs font-semibold text-slate-800 shadow-2xs focus:border-rose-600 focus:bg-white/95 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all placeholder:text-slate-400"
          autoComplete="off"
        />

        {/* Action icons: Clear button or Dropdown Arrow */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
            >
              <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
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
          aria-label={placeholder}
          className="absolute z-40 mt-1.5 max-h-60 w-full overflow-auto rounded-2xl border border-white/80 bg-white/90 backdrop-blur-2xl py-1 text-xs shadow-xl ring-1 ring-slate-900/5 focus:outline-none scrollbar-thin"
        >
          {/* Option to clear / select all */}
          <li
            id={`${listboxId}-opt-clear`}
            role="option"
            aria-selected={!value}
            onClick={() => handleSelect('')}
            className={`cursor-pointer px-3.5 py-2 font-bold transition-colors border-b border-slate-100 ${
              !value ? 'bg-rose-50/90 text-rose-800 border-l-2 border-rose-600' : 'text-slate-500 hover:bg-slate-50'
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
                const isSelected = value === opt;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={opt}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`cursor-pointer px-3.5 py-2 transition-colors flex items-center justify-between font-medium ${
                      isSelected
                        ? 'bg-rose-50/90 text-rose-900 font-bold border-l-2 border-rose-600'
                        : isHighlighted
                        ? 'bg-slate-100/80 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && (
                      <svg aria-hidden="true" className="h-3.5 w-3.5 text-rose-600 flex-shrink-0 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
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
