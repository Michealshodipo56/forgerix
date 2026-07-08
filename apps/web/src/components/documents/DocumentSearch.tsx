"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import React from "react";

import { Button } from "@/components/foundation/Button";

import styles from "./DocumentSearch.module.css";

interface DocumentSearchProps {
  query: string;
  matchCount: number;
  currentMatch: number;
  onQueryChange: (query: string) => void;
  onNext: () => void;
  onPrevious: () => void;
  onClear: () => void;
}

export function DocumentSearch({
  query,
  matchCount,
  currentMatch,
  onQueryChange,
  onNext,
  onPrevious,
  onClear,
}: DocumentSearchProps) {
  return (
    <div className={styles.searchBar}>
      <Search size={16} className={styles.icon} />
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search in document..."
        className={styles.input}
        aria-label="Search in document"
      />
      {query && (
        <>
          <span className={styles.count} aria-live="polite">
            {matchCount === 0
              ? "No matches"
              : `${currentMatch} of ${matchCount}`}
          </span>
          <div className={styles.nav}>
            <Button
              variant="ghost"
              size="sm"
              onClick={onPrevious}
              disabled={matchCount === 0}
              aria-label="Previous match"
            >
              <ChevronUp size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onNext}
              disabled={matchCount === 0}
              aria-label="Next match"
            >
              <ChevronDown size={16} />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            aria-label="Clear search"
          >
            <X size={16} />
          </Button>
        </>
      )}
    </div>
  );
}
