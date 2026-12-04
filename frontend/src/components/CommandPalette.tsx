import { useState } from "react";
import { Search } from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  category: string;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [query, setQuery] = useState("");

  if (!open) return null;

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const filtered = items.filter((item) =>
    `${item.category} ${item.label}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-20" onClick={handleClose}>
      <div
        role="dialog"
        aria-label="Command palette"
        className="st-glass w-full max-w-lg p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--st-glass-border)] pb-2">
          <Search className="h-4 w-4" style={{ color: "var(--st-accent)" }} aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to tool or switch project..."
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--st-text)" }}
          />
          <button type="button" onClick={handleClose} className="text-xs px-2 py-0.5 rounded border border-[var(--st-glass-border)]" style={{ color: "var(--st-text-muted)" }}>
            Esc
          </button>
        </div>
        <ul className="max-h-64 overflow-y-auto space-y-1">
          {filtered.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  item.onSelect();
                  handleClose();
                }}
                className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5"
              >
                <span>{item.label}</span>
                <span className="text-[11px] uppercase tracking-wider" style={{ color: "var(--st-brass)" }}>
                  {item.category}
                </span>
              </button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="py-4 text-center text-xs" style={{ color: "var(--st-text-muted)" }}>
              No matching command.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
