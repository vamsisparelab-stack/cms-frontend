"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import { ArrowRight, Search, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

export default function SearchSection() {
  const { search, layout } = useLanding();
  const searchTabs = search.searchTabs;
  const [activeTab, setActiveTab] = useState(searchTabs[0]);
  const [searchQuery, setSearchQuery] = useState(searchTabs[0].placeholder);
  const [searchMessage, setSearchMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function updateQuery(query: string) {
    setSearchQuery(query);
    setSearchMessage("");
  }

  function selectSearchMode(tab: (typeof searchTabs)[number]) {
    if (tab.id === activeTab.id) return;
    setActiveTab(tab);
    updateQuery("");
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();
    setSearchMessage(
      query
        ? search.resultsMessage.replace("{query}", () => query)
        : search.emptyMessage,
    );
  }

  return (
    <section data-section="search"
      className="search-section page-container relative z-[1]"
      data-cinematic-section
      id="services"
    >
      <div className="search-panel">
        <div className="search-panel-head">
          <div className="search-tabs" role="group" aria-label={search.tabListLabel}>
            {searchTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab.id === tab.id}
                className={
                  activeTab.id === tab.id
                    ? "search-tab search-tab--active"
                    : "search-tab"
                }
                onClick={() => selectSearchMode(tab)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <form
          className="search-form mt-[15px] flex gap-[9px] max-[520px]:flex-col"
          onSubmit={handleSearchSubmit}
        >
          <div className="search-field">
            <Search size={19} />
            <input
              ref={inputRef}
              aria-label={search.inputLabel}
              placeholder={activeTab.placeholder}
              value={searchQuery}
              onChange={(event) => updateQuery(event.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={search.clearLabel}
                onClick={() => {
                  updateQuery("");
                  inputRef.current?.focus();
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="button button--primary search-submit"
          >
            <Search size={16} /> {search.submitLabel}
          </button>
        </form>
        {searchMessage && (
          <p className="search-feedback" role="status">
            {searchMessage}
          </p>
        )}
        <div className="quick-filters">
          <span className="quick-label">{search.filtersLabel}</span>
          {search.quickFilters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => updateQuery(item)}
            >
              {item}
            </button>
          ))}
          <a href={layout.searchHref}>
            {search.requestLabel} <ArrowRight size={13} />
          </a>
        </div>
      </div>
    </section>
  );
}
