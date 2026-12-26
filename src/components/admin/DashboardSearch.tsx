import { useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { searchDashboard, type SearchHit } from "@/lib/cms/search";
import type { DraftContent } from "@/lib/cms/types";

export default function DashboardSearch({
  content,
  demo,
  onSelect,
}: {
  content: DraftContent;
  demo: boolean;
  onSelect: (hit: SearchHit) => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => searchDashboard(content, query, demo),
    [content, query, demo],
  );
  function clear() {
    setQuery("");
    input.current?.focus();
  }
  function choose(hit: SearchHit) {
    setQuery("");
    onSelect(hit);
  }
  return (
    <div
      className="dashboard-search"
      role="search"
      onKeyDown={(event) => {
        if (event.key === "Escape") clear();
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const items = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "input, .search-matches button",
            ),
          );
          const index = items.indexOf(event.target as HTMLElement);
          if (index < 0) return;
          event.preventDefault();
          items
            .at((index + (event.key === "ArrowDown" ? 1 : -1)) % items.length)
            ?.focus();
        }
      }}
    >
      <div className="rail-query">
        <Search size={16} aria-hidden />
        <input
          ref={input}
          type="search"
          placeholder="Search dashboard"
          aria-label="Search sections and settings"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(30);
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              results.length &&
              !e.nativeEvent.isComposing
            )
              choose(results[0]);
          }}
        />
        {query && (
          <button aria-label="Clear search" onClick={clear}>
            <X size={15} />
          </button>
        )}
      </div>
      {query.trim() && (
        <div className="search-matches">
          <p role="status">
            {results.length
              ? results.length + (results.length === 1 ? " result" : " results")
              : "No matches. Try a section or setting name."}
          </p>
          {results.slice(0, limit).map((hit) => (
            <button
              key={[hit.area, hit.panel, hit.id].join(":")}
              onClick={() => choose(hit)}
            >
              <strong>{hit.title}</strong>
              <small>{hit.context}</small>
            </button>
          ))}
          {results.length > limit && (
            <button onClick={() => setLimit(limit + 30)}>Show more</button>
          )}
        </div>
      )}
    </div>
  );
}
