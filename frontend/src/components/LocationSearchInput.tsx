import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { workspaceApi, type LocationOption } from "../api/client";

export function LocationSearchInput({
  value,
  onChange,
  label = "City / Location",
}: {
  value: string;
  onChange: (next: string) => void;
  label?: string;
}) {
  const [results, setResults] = useState<LocationOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [searching, setSearching] = useState(false);

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeDropdown = () => {
    setIsOpen(false);
    setActiveIdx(-1);
  };

  useEffect(() => {
    const handleOutside = (e: PointerEvent | MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown();
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("mousedown", handleOutside);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("mousedown", handleOutside);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const selectOption = (item: LocationOption) => {
    requestSeqRef.current += 1;
    if (timerRef.current) clearTimeout(timerRef.current);
    setSearching(false);
    setResults([]);
    closeDropdown();
    onChange(item.name);
  };

  const handleInputChange = (query: string) => {
    onChange(query);
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      requestSeqRef.current += 1;
      setSearching(false);
      setResults([]);
      closeDropdown();
      return;
    }

    const seq = ++requestSeqRef.current;
    setSearching(true);
    timerRef.current = setTimeout(async () => {
      try {
        const rows = await workspaceApi.searchLocations(trimmed);
        if (requestSeqRef.current !== seq) return;
        setResults(rows);
        setActiveIdx(-1);
        setIsOpen(rows.length > 0);
      } catch {
        if (requestSeqRef.current !== seq) return;
        setResults([]);
        closeDropdown();
      } finally {
        if (requestSeqRef.current === seq) {
          setSearching(false);
        }
      }
    }, 200);
  };

  const showDropdown = isOpen && results.length > 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showDropdown) {
        e.preventDefault();
        closeDropdown();
      }
      return;
    }
    if (!showDropdown) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIdx >= 0 && results[activeIdx]) {
      e.preventDefault();
      selectOption(results[activeIdx]);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative text-xs space-y-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          closeDropdown();
        }
      }}
    >
      <label className="block space-y-1">
        <span style={{ color: "var(--st-text-muted)" }}>{label}</span>
        <div className="relative">
          <input
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={
              showDropdown && activeIdx >= 0 ? `${listboxId}-opt-${activeIdx}` : undefined
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => {
              if (results.length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search city..."
            className="w-full rounded-lg border border-[var(--st-glass-border)] py-2 pl-3 pr-8 text-sm min-h-[44px]"
            style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text)" }}
          />
          <Search className="h-4 w-4 absolute right-2.5 top-3.5" style={{ color: "var(--st-text-muted)" }} aria-hidden="true" />
        </div>
      </label>
      {searching && (
        <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
          Searching locations...
        </p>
      )}
      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 right-0 z-50 mt-1 w-full rounded-lg border border-[var(--st-glass-border)] max-h-48 overflow-y-auto shadow-xl"
          style={{ backgroundColor: "var(--st-surface-solid)" }}
        >
          {results.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <li
                key={`${item.name}-${item.country}-${idx}`}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isActive}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => selectOption(item)}
                  className="w-full text-left px-3 py-2.5 min-h-[44px] text-xs flex justify-between items-center gap-2 transition-colors"
                  style={{
                    backgroundColor: isActive ? "var(--st-bg-elevated)" : "transparent",
                    color: "var(--st-text)",
                  }}
                >
                  <div className="min-w-0">
                    <span className="font-medium block truncate">
                      {item.hierarchy_path || `${item.name}${item.country ? `, ${item.country}` : ""}`}
                    </span>
                    {item.latitude != null && item.longitude != null && (
                      <span className="text-[10px] tabular-nums" style={{ color: "var(--st-text-muted)" }}>
                        {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <span
                    className="shrink-0 font-medium"
                    style={{ color: item.has_rate ? "var(--st-ok)" : "var(--st-text-muted)" }}
                  >
                    {item.rate_status || (item.has_rate ? "Rated" : "No rate data")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
