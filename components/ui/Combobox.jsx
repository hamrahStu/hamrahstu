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
 */

'use client';

import { useState, useRef, useEffect, useMemo } from 'react';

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

  // Reset highlight index when filtered options change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredOptions]);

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
      if (isOpen && filteredOptions.length > 0) {
        e.preventDefault();
        handleSelect(filteredOptions[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery(value ?? '');
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="block w-full rounded-2xl border border-gray-200/80 bg-white/50 backdrop-blur-md py-2.5 pl-3.5 pr-8 text-xs font-medium text-gray-800 shadow-2xs focus:border-red-600 focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all placeholder:text-gray-400"
          autoComplete="off"
        />

        {/* Action icons: Clear button or Dropdown Arrow */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-full p-0.5 text-gray-400 hover:bg-gray-200/50 hover:text-gray-600 transition-colors"
              title="Clear option"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg
                className={`h-3.5 w-3.5 transform transition-transform duration-200 ${isOpen ? 'rotate-180 text-red-600' : ''}`}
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
        <ul className="absolute z-40 mt-1.5 max-h-60 w-full overflow-auto rounded-2xl border border-white/70 bg-white/85 backdrop-blur-2xl py-1 text-xs shadow-2xl ring-1 ring-black/5 focus:outline-none scrollbar-thin">
          {/* Option to clear / select all */}
          <li
            onClick={() => handleSelect('')}
            className={`cursor-pointer px-3.5 py-2 font-semibold transition-colors border-b border-gray-100/60 ${
              !value ? 'bg-red-50/80 text-red-700' : 'text-gray-500 hover:bg-white/60'
            }`}
          >
            All {id ? id.replace('filter-', '') : 'options'}
          </li>

          {filteredOptions.length === 0 ? (
            <li className="px-3 py-3 text-center text-gray-400 font-medium">
              No matching options found
            </li>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected = value === opt;
              const isHighlighted = idx === highlightedIndex;

              return (
                <li
                  key={opt}
                  onClick={() => handleSelect(opt)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`cursor-pointer px-3 py-2 transition-colors flex items-center justify-between font-medium ${
                    isSelected
                      ? 'bg-red-50 text-red-800 font-semibold'
                      : isHighlighted
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {isSelected && (
                    <svg className="h-3.5 w-3.5 text-red-600 flex-shrink-0 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
