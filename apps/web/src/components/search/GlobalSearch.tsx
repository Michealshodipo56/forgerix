"use client";

import { Search, Filter, X, FileText, User, Settings, Command } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { useDebounce } from "@/hooks/useDebounce";
import { useLocalStorage } from "@/hooks/useLocalStorage";

import styles from "./GlobalSearch.module.css";

interface SearchResult {
  id: string;
  type: "project" | "document" | "user" | "setting";
  title: string;
  subtitle?: string;
  description?: string;
  url: string;
  score: number;
}

interface SearchFilter {
  type?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  tags?: string[];
  author?: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearch({ isOpen, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useLocalStorage<SearchFilter>("search-filters", {});
  const [recentSearches, setRecentSearches] = useLocalStorage<string[]>("recent-searches", []);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (debouncedQuery.trim()) {
      performSearch(debouncedQuery);
    } else {
      setResults([]);
    }
  }, [debouncedQuery, filters]);

  const performSearch = async (searchQuery: string) => {
    setLoading(true);
    try {
      // Simulate API search - replace with actual search implementation
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const mockResults = [
        {
          id: "1",
          type: "project" as const,
          title: `E-commerce Platform`,
          subtitle: "React + Node.js",
          description: "Modern e-commerce solution with advanced features",
          url: "/dashboard/projects/1",
          score: 0.95,
        },
        {
          id: "2",
          type: "document" as const,
          title: "Business Analysis",
          subtitle: "E-commerce Platform",
          description: "Comprehensive market analysis and business requirements",
          url: "/dashboard/projects/1/documents/business-analysis",
          score: 0.87,
        },
        {
          id: "3",
          type: "project" as const,
          title: "Mobile App Backend",
          subtitle: "API + Database",
          description: "Scalable backend infrastructure for mobile applications",
          url: "/dashboard/projects/2",
          score: 0.73,
        },
      ].filter(result => {
        const matchesQuery = result.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           result.description?.toLowerCase().includes(searchQuery.toLowerCase());
        
        const matchesFilter = !filters.type || filters.type.includes(result.type);
        
        return matchesQuery && matchesFilter;
      });
      
      setResults(mockResults);
    } catch (error) {
      console.error("Search failed:", error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (results[selectedIndex]) {
          handleResultSelect(results[selectedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        onClose();
        break;
    }
  };

  const handleResultSelect = (result: SearchResult) => {
    // Add to recent searches
    const newRecentSearches = [query, ...recentSearches.filter(s => s !== query)].slice(0, 10);
    setRecentSearches(newRecentSearches);
    
    // Navigate to result
    window.location.href = result.url;
    onClose();
  };

  const getResultIcon = (type: string) => {
    switch (type) {
      case "project":
        return <FileText size={16} />;
      case "document":
        return <FileText size={16} />;
      case "user":
        return <User size={16} />;
      case "setting":
        return <Settings size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setSelectedIndex(0);
  };

  const toggleFilter = (type: string) => {
    const currentTypes = filters.type || [];
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter(t => t !== type)
      : [...currentTypes, type];
    
    setFilters({ ...filters, type: newTypes });
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.container} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchHeader}>
          <div className={styles.searchInputContainer}>
            <Search size={20} className={styles.searchIcon} />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search projects, documents, and more..."
              className={styles.searchInput}
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearSearch}
                className={styles.clearButton}
              >
                <X size={16} />
              </Button>
            )}
          </div>
          
          <div className={styles.searchActions}>
            <Button
              variant={showFilters ? "primary" : "ghost"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={styles.filterButton}
            >
              <Filter size={16} />
              Filters
            </Button>
            
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={16} />
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className={styles.filtersContainer}>
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Type:</span>
              <div className={styles.filterOptions}>
                {["project", "document", "user", "setting"].map((type) => (
                  <Badge
                    key={type}
                    variant={filters.type?.includes(type) ? "primary" : "default"}
                    className={styles.filterBadge}
                    onClick={() => toggleFilter(type)}
                  >
                    {type}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className={styles.searchContent}>
          {!query && recentSearches.length > 0 && (
            <div className={styles.recentSearches}>
              <h4 className={styles.sectionTitle}>Recent Searches</h4>
              <div className={styles.recentList}>
                {recentSearches.map((search, index) => (
                  <button
                    key={index}
                    className={styles.recentItem}
                    onClick={() => setQuery(search)}
                  >
                    <Search size={14} />
                    {search}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className={styles.loading}>
              <div className={styles.loadingSpinner} />
              Searching...
            </div>
          )}

          {results.length > 0 && (
            <div className={styles.results} ref={resultsRef}>
              <h4 className={styles.sectionTitle}>
                {results.length} result{results.length !== 1 ? "s" : ""} for "{query}"
              </h4>
              <div className={styles.resultsList}>
                {results.map((result, index) => (
                  <button
                    key={result.id}
                    className={`${styles.resultItem} ${
                      index === selectedIndex ? styles.selected : ""
                    }`}
                    onClick={() => handleResultSelect(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <div className={styles.resultIcon}>
                      {getResultIcon(result.type)}
                    </div>
                    <div className={styles.resultContent}>
                      <div className={styles.resultTitle}>
                        {result.title}
                        {result.subtitle && (
                          <span className={styles.resultSubtitle}> • {result.subtitle}</span>
                        )}
                      </div>
                      {result.description && (
                        <div className={styles.resultDescription}>
                          {result.description}
                        </div>
                      )}
                    </div>
                    <Badge variant="default" className={styles.resultType}>
                      {result.type}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query && !loading && results.length === 0 && (
            <div className={styles.noResults}>
              <Search size={32} />
              <h4>No results found</h4>
              <p>Try adjusting your search terms or filters</p>
            </div>
          )}
        </div>

        <div className={styles.searchFooter}>
          <div className={styles.shortcuts}>
            <span className={styles.shortcut}>
              <kbd><Command size={12} /></kbd> + <kbd>K</kbd> to search
            </span>
            <span className={styles.shortcut}>
              <kbd>↑</kbd><kbd>↓</kbd> to navigate
            </span>
            <span className={styles.shortcut}>
              <kbd>↵</kbd> to select
            </span>
            <span className={styles.shortcut}>
              <kbd>Esc</kbd> to close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}