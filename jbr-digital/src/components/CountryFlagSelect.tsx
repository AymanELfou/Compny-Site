import React, { useState, useRef, useEffect, useMemo } from 'react'
import { ChevronDown, Search, Check } from 'lucide-react'
import { ALL_COUNTRIES, type CountryOption } from '../data/countries'

interface CountryFlagSelectProps {
  value: string
  onChange: (code: string) => void
  isRTL: boolean
  hasError?: boolean
}

const FlagImg: React.FC<{ country: CountryOption; className?: string }> = ({ country, className = 'w-6 h-4' }) => {
  const [imgError, setImgError] = useState(false)

  if (imgError) {
    return (
      <span className="inline-flex items-center justify-center text-xs font-bold leading-none">
        {country.flag}
      </span>
    )
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${country.code.toLowerCase()}.png`}
      srcSet={`https://flagcdn.com/w80/${country.code.toLowerCase()}.png 2x`}
      alt={country.nameEn}
      loading="lazy"
      onError={() => setImgError(true)}
      className={`${className} object-cover rounded-[2px] border border-white/15 shrink-0`}
    />
  )
}

export const CountryFlagSelect: React.FC<CountryFlagSelectProps> = ({
  value,
  onChange,
  isRTL,
  hasError = false,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const selectedCountry = useMemo(
    () => ALL_COUNTRIES.find((c) => c.code === value) || ALL_COUNTRIES.find((c) => c.code === 'QA') || ALL_COUNTRIES[0],
    [value]
  )

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase()
    const isLatinQuery = /^[a-z]/i.test(q)
    const sortByName = (a: CountryOption, b: CountryOption) =>
      isLatinQuery || !isRTL
        ? a.nameEn.localeCompare(b.nameEn, 'en')
        : a.nameAr.localeCompare(b.nameAr, 'ar')

    if (!q) {
      return [...ALL_COUNTRIES].sort(sortByName)
    }

    if (/^[+\d]/.test(q)) {
      return ALL_COUNTRIES.filter((c) => c.dialCode.toLowerCase().includes(q)).sort(sortByName)
    }

    const startsWithMatches = ALL_COUNTRIES.filter(
      (c) =>
        c.nameEn.toLowerCase().startsWith(q) ||
        c.nameAr.toLowerCase().startsWith(q) ||
        c.nameAr.replace(/^ال/, '').toLowerCase().startsWith(q)
    ).sort(sortByName)

    if (startsWithMatches.length > 0 || q.length === 1) {
      return startsWithMatches
    }

    return ALL_COUNTRIES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameAr.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q
    ).sort(sortByName)
  }, [search, isRTL])

  useEffect(() => {
    setHighlightedIndex(0)
  }, [search])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })
    }
  }, [isOpen])

  const handleSelect = (code: string) => {
    onChange(code)
    setIsOpen(false)
    setSearch('')
  }

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsOpen(true)
      return
    }
    if (e.key === 'Escape') {
      setIsOpen(false)
      return
    }
    // Typing a letter directly on the focused flag button opens dropdown and filters by that letter
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      setSearch(e.key)
      setIsOpen(true)
    }
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      setSearch('')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => Math.min(prev + 1, Math.max(0, filteredCountries.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const target = filteredCountries[highlightedIndex]
      if (target) {
        handleSelect(target.code)
      }
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      {/* Compact Trigger Button: Flag Icon Only */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={isRTL ? `رمز الدولة: ${selectedCountry.nameAr}` : `Country: ${selectedCountry.nameEn}`}
        title={`${isRTL ? selectedCountry.nameAr : selectedCountry.nameEn} (${selectedCountry.dialCode})`}
        className={`form-input !w-[74px] !px-2.5 h-full flex items-center justify-between gap-1.5 cursor-pointer select-none ${
          hasError ? 'border-[#EF4444]' : ''
        }`}
      >
        <FlagImg country={selectedCountry} className="w-6 h-4" />
        <ChevronDown
          size={14}
          className={`text-[var(--text-muted)] transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown List with Letter Filter */}
      {isOpen && (
        <div
          dir={isRTL ? 'rtl' : 'ltr'}
          className="absolute z-50 mt-1.5 left-0 w-72 rounded-xl border shadow-2xl overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-elevated)',
          }}
        >
          {/* Search / Letter Filter Input */}
          <div className="p-2 border-b border-[var(--border-color)] flex items-center gap-2 bg-[var(--bg-primary)]">
            <Search size={14} className="text-[var(--text-muted)] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={isRTL ? 'اكتب حرفاً للبحث (مثلاً M)...' : 'Type a letter (e.g. M)...'}
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          {/* Options */}
          <ul role="listbox" className="max-h-60 overflow-y-auto py-1">
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                {isRTL ? 'لا توجد دولة مطابقة' : 'No matching country found'}
              </li>
            ) : (
              filteredCountries.map((country, idx) => {
                const isSelected = country.code === selectedCountry.code
                const isHighlighted = idx === highlightedIndex
                return (
                  <li key={country.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(country.code)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0055FF]/15 text-[var(--text-primary)] font-semibold'
                          : isHighlighted
                          ? 'bg-[var(--bg-primary)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FlagImg country={country} className="w-5 h-3.5" />
                        <span className="truncate">{isRTL ? country.nameAr : country.nameEn}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                        <span dir="ltr">{country.dialCode}</span>
                        {isSelected && <Check size={13} className="text-[#00A3FF]" />}
                      </span>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

export default CountryFlagSelect
