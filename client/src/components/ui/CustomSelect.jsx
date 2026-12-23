import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search } from 'lucide-react';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pilih...',
  className = '',
  size = 'md', // 'sm' | 'md'
  searchable = false,
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState({ top: 'auto', bottom: 'auto', left: 0, width: 180 });
  const [activeIdx, setActiveIdx] = useState(-1);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? { value: opt.value, label: opt.label ?? String(opt.value), sublabel: opt.sublabel || '' }
          : { value: opt, label: String(opt), sublabel: '' }
      ),
    [options]
  );

  const selectedOption = useMemo(
    () => normalizedOptions.find((o) => String(o.value) === String(value ?? '')),
    [normalizedOptions, value]
  );

  const showSearch = searchable || normalizedOptions.length >= 9;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter(
      (o) => o.label.toLowerCase().includes(q) || o.sublabel.toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuEstHeight = Math.min(280, Math.max(96, normalizedOptions.length * 38 + (showSearch ? 46 : 12)));
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuEstHeight + 12 && rect.top > menuEstHeight;
    setCoords({
      top: openUp ? 'auto' : Math.max(8, rect.bottom + 4),
      bottom: openUp ? Math.max(8, window.innerHeight - rect.top + 4) : 'auto',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - 8)),
      width: Math.max(rect.width, 150)
    });
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    updatePosition();
    const curIdx = filteredOptions.findIndex((o) => String(o.value) === String(value ?? ''));
    setActiveIdx(curIdx >= 0 ? curIdx : 0);

    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onScrollOrResize = (e) => {
      if (menuRef.current && e.target && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  const handleSelect = (opt) => {
    onChange?.(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filteredOptions.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && filteredOptions[activeIdx]) {
      e.preventDefault();
      handleSelect(filteredOptions[activeIdx]);
    }
  };

  const sizeCls =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`msa-input flex items-center justify-between gap-2 text-left select-none ${sizeCls} ${
          open ? 'border-[#F7A600] ring-2 ring-[#F7A600]/20' : ''
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-[#F7A600]/65'} ${className}`}
      >
        <span className={`truncate ${selectedOption ? 'text-[#F8F6FF] font-semibold' : 'text-white/45'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#F7A600] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width
            }}
            className="z-[120] bg-[#0f1520] border border-slate-700 rounded-lg shadow-[0_18px_40px_rgba(0,0,0,0.65)] msa-pop-in overflow-hidden"
          >
            {showSearch && (
              <div className="p-2 border-b border-white/10 bg-[#0B0714] relative">
                <Search className="w-3.5 h-3.5 text-[#F7A600] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIdx(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Cari opsi..."
                  className="w-full pl-7 pr-2 py-1 text-xs msa-input"
                />
              </div>
            )}

            <div className="max-h-64 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-3 text-xs text-white/45 text-center">Tidak ada opsi cocok.</div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = String(opt.value) === String(value ?? '');
                  const isActive = idx === activeIdx;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => handleSelect(opt)}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 border-l-2 transition ${
                        isSelected
                          ? 'bg-amber-500/15 border-l-amber-400 text-amber-300 font-semibold'
                          : isActive
                          ? 'bg-slate-800/70 border-l-slate-500 text-white'
                          : 'border-l-transparent text-slate-300 hover:bg-slate-800/45 hover:text-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-[10px] text-white/50 truncate">{opt.sublabel}</div>
                        )}
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#FFD447] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
