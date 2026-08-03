"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  Bookmark,
  BookmarkCheck,
  TrendingUp,
  Sparkles,
  Loader2,
  Trash2,
  ExternalLink,
  Globe,
  Wand2,
  ArrowRight,
  Shield,
  BarChart2,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
interface DomainResult {
  id: string;
  name: string;
  tld: string;
  price: string | null;
  priceLabel: string;
  status: "available" | "taken" | "premium";
  registrar?: string;
}

interface WatchlistItem {
  domain: string;
  price: string;
  type: "buy" | "offer" | "premium";
}

// ── Static Data ───────────────────────────────────────────────────────────────
const TLD_OPTIONS = [".ai", ".io", ".com", ".tech", ".app", ".co", ".dev", ".xyz"];

const CATEGORIES = ["All", "AI & ML", "SaaS", "Creative", "Finance", "Education", "Healthcare", "E-commerce"];

const INITIAL_WATCHLIST: WatchlistItem[] = [
  { domain: "ai-canvas.io", price: "$39/yr", type: "buy" },
  { domain: "promptly.com", price: "$2,400 (Offer)", type: "offer" },
  { domain: "forge.ai", price: "$12,000 (Premium)", type: "premium" },
];

const MOCK_RESULTS: DomainResult[] = [
  { id: "1", name: "promptforge", tld: ".ai", price: "$49", priceLabel: "$49/yr", status: "available", registrar: "Namecheap" },
  { id: "2", name: "forgeflow", tld: ".io", price: "$32", priceLabel: "$32/yr", status: "available", registrar: "GoDaddy" },
  { id: "3", name: "prompt", tld: ".ai", price: null, priceLabel: "Premium", status: "taken" },
  { id: "4", name: "neuralforge", tld: ".tech", price: "$12", priceLabel: "$12/yr", status: "available", registrar: "Namecheap" },
  { id: "5", name: "promptspark", tld: ".com", price: "$14", priceLabel: "$14/yr", status: "available", registrar: "Cloudflare" },
  { id: "6", name: "aiforge", tld: ".io", price: null, priceLabel: "Premium", status: "premium" },
];

const AI_BRAINSTORM_RESULTS: DomainResult[] = [
  { id: "b1", name: "promptcraft", tld: ".ai", price: "$49", priceLabel: "$49/yr", status: "available" },
  { id: "b2", name: "nexusforge", tld: ".io", price: "$38", priceLabel: "$38/yr", status: "available" },
  { id: "b3", name: "mindforge", tld: ".app", price: "$22", priceLabel: "$22/yr", status: "available" },
  { id: "b4", name: "promptlabs", tld: ".co", price: null, priceLabel: "Premium", status: "taken" },
  { id: "b5", name: "ailaunch", tld: ".com", price: "$18", priceLabel: "$18/yr", status: "available" },
  { id: "b6", name: "buildprompt", tld: ".dev", price: "$15", priceLabel: "$15/yr", status: "available" },
];

const MARKET_TRENDS = [
  { label: "ai extensions", value: 12.4, color: "#5b42f3" },
  { label: "LLM related names", value: 8.1, color: "#7b6ef6" },
  { label: ".io domains", value: 5.3, color: "#a89af9" },
];

// ── Main Component ─────────────────────────────────────────────────────────────
export default function DomainsPage() {
  const [activeTab, setActiveTab] = useState<"direct" | "brainstorm">("direct");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTLD, setSelectedTLD] = useState(".ai");
  const [tldOpen, setTldOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [results, setResults] = useState<DomainResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [brainstormIdea, setBrainstormIdea] = useState("");
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(INITIAL_WATCHLIST);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [showWatchlistAll, setShowWatchlistAll] = useState(false);
  const tldRef = useRef<HTMLDivElement>(null);

  // Close TLD dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (tldRef.current && !tldRef.current.contains(e.target as Node)) {
        setTldOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = activeTab === "direct" ? searchQuery : brainstormIdea;
    if (!query.trim()) return;

    setIsSearching(true);
    setHasSearched(false);

    setTimeout(() => {
      const data = activeTab === "brainstorm" ? AI_BRAINSTORM_RESULTS : MOCK_RESULTS;
      setResults(data);
      setIsSearching(false);
      setHasSearched(true);
    }, 1400);
  };

  const toggleSave = (result: DomainResult) => {
    const domainStr = `${result.name}${result.tld}`;
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(result.id)) {
        next.delete(result.id);
        setWatchlist((wl) => wl.filter((w) => w.domain !== domainStr));
      } else {
        next.add(result.id);
        setWatchlist((wl) => [
          { domain: domainStr, price: result.priceLabel, type: result.status === "taken" ? "offer" : "buy" },
          ...wl,
        ]);
      }
      return next;
    });
  };

  const removeFromWatchlist = (domain: string) => {
    setWatchlist((wl) => wl.filter((w) => w.domain !== domain));
  };

  const filteredResults =
    activeCategory === "All"
      ? results
      : results.slice(0, 4); // Mock filtering

  const visibleWatchlist = showWatchlistAll ? watchlist : watchlist.slice(0, 3);

  return (
    <div className={styles.pageWrapper}>
      {/* ── Left / Main ────────────────────────────────────────────── */}
      <div className={styles.mainCol}>
        {/* Header */}
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Domain Discovery</h1>
          <p className={styles.pageSubtitle}>
            Find the perfect home for your AI-powered project.
          </p>
        </div>

        {/* Tabs */}
        <div className={styles.tabs} role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === "direct"}
            className={`${styles.tab} ${activeTab === "direct" ? styles.tabActive : ""}`}
            onClick={() => { setActiveTab("direct"); setHasSearched(false); setResults([]); }}
          >
            <Search size={14} />
            Direct Search
          </button>
          <button
            role="tab"
            aria-selected={activeTab === "brainstorm"}
            className={`${styles.tab} ${activeTab === "brainstorm" ? styles.tabActive : ""}`}
            onClick={() => { setActiveTab("brainstorm"); setHasSearched(false); setResults([]); }}
          >
            <Wand2 size={14} />
            AI Brainstorm
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className={styles.searchForm}>
          <AnimatePresence mode="wait">
            {activeTab === "direct" ? (
              <motion.div
                key="direct"
                className={styles.searchBar}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <input
                  id="domain-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter your domain name..."
                  className={styles.searchInput}
                  autoComplete="off"
                />
                {/* TLD picker */}
                <div className={styles.tldWrapper} ref={tldRef}>
                  <button
                    type="button"
                    className={styles.tldButton}
                    onClick={() => setTldOpen((o) => !o)}
                    aria-label="Select TLD"
                    aria-expanded={tldOpen}
                  >
                    <span className={styles.tldText}>{selectedTLD}</span>
                    <ChevronDown size={14} className={tldOpen ? styles.chevronOpen : ""} />
                  </button>
                  <AnimatePresence>
                    {tldOpen && (
                      <motion.ul
                        className={styles.tldDropdown}
                        initial={{ opacity: 0, y: -4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        role="listbox"
                      >
                        {TLD_OPTIONS.map((tld) => (
                          <li
                            key={tld}
                            role="option"
                            aria-selected={selectedTLD === tld}
                            className={`${styles.tldOption} ${selectedTLD === tld ? styles.tldOptionActive : ""}`}
                            onClick={() => { setSelectedTLD(tld); setTldOpen(false); }}
                          >
                            {tld}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
                <div className={styles.searchDivider} />
                <button type="submit" className={styles.searchBtn} disabled={isSearching || !searchQuery.trim()}>
                  {isSearching ? <Loader2 size={16} className={styles.spin} /> : <Search size={16} />}
                  <span>Search</span>
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="brainstorm"
                className={styles.searchBar}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <Sparkles size={16} className={styles.brainstormIcon} />
                <input
                  id="brainstorm-search-input"
                  type="text"
                  value={brainstormIdea}
                  onChange={(e) => setBrainstormIdea(e.target.value)}
                  placeholder="Describe your project idea (e.g. AI writing assistant for marketers)..."
                  className={styles.searchInput}
                  autoComplete="off"
                />
                <div className={styles.searchDivider} />
                <button type="submit" className={styles.searchBtn} disabled={isSearching || !brainstormIdea.trim()}>
                  {isSearching ? <Loader2 size={16} className={styles.spin} /> : <Wand2 size={16} />}
                  <span>Generate</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Category Filters */}
        <div className={styles.filtersRow}>
          <span className={styles.filterLabel}>Filter by:</span>
          <div className={styles.filterChips} role="group" aria-label="Category filters">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`${styles.filterChip} ${activeCategory === cat ? styles.filterChipActive : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className={styles.resultsSection}>
          {isSearching && (
            <div className={styles.searchingState}>
              <Loader2 size={28} className={styles.spin} />
              <p>{activeTab === "brainstorm" ? "AI is brainstorming domain ideas…" : "Checking domain availability…"}</p>
            </div>
          )}

          {!isSearching && !hasSearched && (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <Globe size={32} />
              </div>
              <h2 className={styles.emptyTitle}>
                {activeTab === "brainstorm"
                  ? "Describe your project and let AI find the perfect domain"
                  : "Search for your perfect domain name"}
              </h2>
              <p className={styles.emptyDesc}>
                {activeTab === "brainstorm"
                  ? "Enter a brief description of your idea and we'll generate creative, available domain names tailored to your project."
                  : "Enter a name above and choose your preferred TLD to check availability instantly."}
              </p>
            </div>
          )}

          {!isSearching && hasSearched && (
            <AnimatePresence>
              <motion.div
                className={styles.resultsGrid}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {filteredResults.map((result, index) => (
                  <DomainCard
                    key={result.id}
                    result={result}
                    isSaved={savedIds.has(result.id)}
                    onSave={() => toggleSave(result)}
                    index={index}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* ── Right Sidebar ─────────────────────────────────────────── */}
      <aside className={styles.sidebar}>
        {/* Watchlist */}
        <div className={styles.sideCard}>
          <div className={styles.sideCardHeader}>
            <div className={styles.sideCardTitleRow}>
              <Bookmark size={15} className={styles.sideCardIcon} />
              <h3 className={styles.sideCardTitle}>My Watchlist</h3>
            </div>
            <span className={styles.watchlistBadge}>{watchlist.length} saved</span>
          </div>

          <div className={styles.watchlistItems}>
            <AnimatePresence initial={false}>
              {visibleWatchlist.map((item) => (
                <motion.div
                  key={item.domain}
                  className={styles.watchlistItem}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className={styles.watchlistItemLeft}>
                    <span className={styles.watchlistDomain}>{item.domain}</span>
                    <span className={`${styles.watchlistPrice} ${
                      item.type === "premium" ? styles.pricePremium :
                      item.type === "offer" ? styles.priceOffer : styles.priceBuy
                    }`}>{item.price}</span>
                  </div>
                  <button
                    className={styles.watchlistRemove}
                    onClick={() => removeFromWatchlist(item.domain)}
                    aria-label={`Remove ${item.domain} from watchlist`}
                  >
                    <Trash2 size={13} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>

            {watchlist.length === 0 && (
              <p className={styles.watchlistEmpty}>No domains saved yet.</p>
            )}
          </div>

          {watchlist.length > 3 && (
            <button
              className={styles.viewAllBtn}
              onClick={() => setShowWatchlistAll((v) => !v)}
            >
              {showWatchlistAll ? "Show Less" : `View All Saved`}
              <ArrowRight size={13} className={showWatchlistAll ? styles.arrowUp : ""} />
            </button>
          )}
        </div>

        {/* Feature Banner */}
        <div className={styles.featureBanner}>
          <span className={styles.featureBannerLabel}>NEW FEATURE</span>
          <p className={styles.featureBannerTitle}>
            Domain Privacy included for life.
          </p>
          <button className={styles.featureLearnMore}>
            Learn more <ArrowRight size={13} />
          </button>
        </div>

        {/* Market Trends */}
        <div className={styles.sideCard}>
          <div className={styles.sideCardHeader}>
            <div className={styles.sideCardTitleRow}>
              <TrendingUp size={15} className={styles.sideCardIcon} />
              <h3 className={styles.sideCardTitle}>Market Trends</h3>
            </div>
          </div>
          <div className={styles.trendsBody}>
            {MARKET_TRENDS.map((trend) => (
              <div key={trend.label} className={styles.trendRow}>
                <div className={styles.trendMeta}>
                  <span className={styles.trendLabel}>{trend.label}</span>
                  <span className={styles.trendValue}>+{trend.value}%</span>
                </div>
                <div className={styles.trendBarTrack}>
                  <motion.div
                    className={styles.trendBarFill}
                    style={{ background: trend.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(trend.value * 6, 100)}%` }}
                    transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pro Tip */}
        <div className={styles.proTipCard}>
          <div className={styles.proTipHeader}>
            <Shield size={14} />
            <span>Pro Tip</span>
          </div>
          <p className={styles.proTipText}>
            Register multiple TLD variants of your name to protect your brand and prevent cybersquatting.
          </p>
        </div>
      </aside>
    </div>
  );
}

// ── Domain Card Component ──────────────────────────────────────────────────────
function DomainCard({
  result,
  isSaved,
  onSave,
  index,
}: {
  result: DomainResult;
  isSaved: boolean;
  onSave: () => void;
  index: number;
}) {
  const isAvailable = result.status === "available";
  const isTaken = result.status === "taken";
  const isPremium = result.status === "premium";

  return (
    <motion.div
      className={`${styles.domainCard} ${isTaken ? styles.domainCardTaken : ""} ${isPremium ? styles.domainCardPremium : ""}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Card Top */}
      <div className={styles.cardTop}>
        <div className={styles.cardNameRow}>
          <span className={`${styles.statusDot} ${
            isAvailable ? styles.dotAvailable : isTaken ? styles.dotTaken : styles.dotPremium
          }`} />
          <div className={styles.domainName}>
            <span className={styles.domainBase}>{result.name}</span>
            <span className={styles.domainTld}>{result.tld}</span>
          </div>
          {isPremium && (
            <span className={styles.premiumBadge}>Premium</span>
          )}
        </div>
        <div className={styles.cardMeta}>
          <span className={`${styles.statusLabel} ${
            isAvailable ? styles.statusAvailable : isTaken ? styles.statusTaken : styles.statusPremiumLabel
          }`}>
            {isAvailable ? "Available" : isTaken ? "Taken" : "Available (Premium)"}
          </span>
          <span className={styles.priceTag}>{result.priceLabel}</span>
        </div>
      </div>

      {/* Card Actions */}
      <div className={styles.cardActions}>
        {isAvailable && (
          <button className={styles.registerBtn}>
            Register
          </button>
        )}
        {isTaken && (
          <button className={styles.offerBtn}>
            Make Offer
          </button>
        )}
        {isPremium && (
          <button className={styles.registerBtn}>
            <ExternalLink size={13} />
            Buy Domain
          </button>
        )}
        <button
          className={`${styles.saveBtn} ${isSaved ? styles.saveBtnSaved : ""}`}
          onClick={onSave}
          aria-label={isSaved ? "Remove from watchlist" : "Add to watchlist"}
          title={isSaved ? "Remove from watchlist" : "Save to watchlist"}
        >
          {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        </button>
      </div>
    </motion.div>
  );
}
