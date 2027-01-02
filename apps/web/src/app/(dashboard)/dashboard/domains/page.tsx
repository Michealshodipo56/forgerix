"use client";

import { useAuth } from "@/lib/auth";
import { readAccountValue, writeAccountValue } from "@/lib/accountStorage";
import { parseDirectDomainSearch, SEARCH_TLDS as TLD_OPTIONS } from "@/lib/directDomainSearch";
import { useAvailableModels } from "@/hooks/useAvailableModels";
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
  ArrowLeft,
  Shield,
  Check,
  Heart,
  Settings,
  X,
  HelpCircle,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import { useToast } from "@/components/feedback/Toast";
import { domainsApi, type DomainCheckResult } from "@/lib/api/domains";
import { namingApi, type NameCandidate, type NameStyle, type Randomness } from "@/lib/api/naming";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
interface DomainResult {
  id: string;
  name: string;
  tld: string;
  price: string | null;
  priceLabel: string;
  status: "available" | "taken" | "unverified";
}

interface WatchlistItem {
  domain: string;
  price: string;
  type: "buy" | "offer" | "unverified";
}

// ── Static Data ───────────────────────────────────────────────────────────────


const MARKET_TRENDS = [
  { label: "ai extensions", value: 12.4, color: "#5b42f3" },
  { label: "LLM related names", value: 8.1, color: "#7b6ef6" },
  { label: ".io domains", value: 5.3, color: "#a89af9" },
];

const STYLE_OPTIONS: { id: NameStyle; label: string; example: string; badge?: string }[] = [
  { id: "Auto", label: "Auto", example: "All styles", badge: "new" },
  { id: "Brandable", label: "Brandable names", example: "like Google and Rolex" },
  { id: "Evocative", label: "Evocative", example: "like RedBull and Forever21" },
  { id: "Short phrase", label: "Short phrase", example: "like Dollar shave club" },
  { id: "Compound", label: "Compound words", example: "like FedEx and Microsoft" },
  { id: "Alternate spelling", label: "Alternate spelling", example: "like Lyft and Fiverr" },
  { id: "Non-English", label: "Non-English words", example: "like Toyota and Audi" },
  { id: "Real words", label: "Real words", example: "like Apple and Amazon" },
];

const RANDOMNESS_OPTIONS: { id: Randomness; label: string; desc: string }[] = [
  { id: "Low", label: "Low", desc: "Less random. The most direct name ideas" },
  { id: "Medium", label: "Medium", desc: "Balanced. More creative results" },
  { id: "High", label: "High", desc: "Random ideas. More varied results" },
];

const RESULT_COUNT_OPTIONS = [8, 12, 16, 20];

// ── Watchlist persistence ────────────────────────────────────────────────────
const WATCHLIST_KEY = "promptforge_domain_watchlist";

function loadWatchlist(accountId: string | undefined): WatchlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = readAccountValue("local", WATCHLIST_KEY, accountId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WatchlistItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistWatchlist(accountId: string | undefined, list: WatchlistItem[]) {
  try {
    writeAccountValue("local", WATCHLIST_KEY, accountId, JSON.stringify(list));
  } catch {
    /* storage unavailable — skip */
  }
}

// ── Deterministic per-card visual style (Namelix-style typography variety) ──
function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const CARD_PALETTES: { bg: string; color: string }[] = [
  { bg: "#4a4437", color: "#e8dcc8" },
  { bg: "#0f3d5c", color: "#5ec8f0" },
  { bg: "#e8622c", color: "#1a1408" },
  { bg: "#1a1a1a", color: "#ffffff" },
  { bg: "#eef0f2", color: "#20242c" },
  { bg: "#171730", color: "#b39ffb" },
  { bg: "#5c6470", color: "#ffffff" },
  { bg: "#d8c3a5", color: "#3d2b1f" },
  { bg: "#1f3d3a", color: "#5ee6c8" },
  { bg: "#5c1a2e", color: "#f0c9d6" },
  { bg: "#ffffff", color: "#1a1a1a" },
  { bg: "#0a2540", color: "#66d9ef" },
];

const CARD_FONTS: React.CSSProperties[] = [
  { fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontWeight: 400 },
  { fontFamily: "var(--landing-unbounded, sans-serif)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.02em" },
  { fontFamily: "ui-monospace, 'SF Mono', 'Courier New', monospace", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" },
  { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 700 },
  { fontFamily: "system-ui, sans-serif", fontWeight: 800, textTransform: "uppercase", letterSpacing: "-0.01em" },
  { fontFamily: "system-ui, sans-serif", fontWeight: 400, letterSpacing: "0.02em" },
  { fontFamily: "ui-monospace, 'SF Mono', 'Courier New', monospace", fontWeight: 700, textTransform: "uppercase" },
  { fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontWeight: 600 },
];

function getCardVisual(name: string) {
  const h = stableHash(name);
  const palette = CARD_PALETTES[h % CARD_PALETTES.length];
  const font = CARD_FONTS[Math.floor(h / CARD_PALETTES.length) % CARD_FONTS.length];
  return { palette, font };
}

function namecheapUrl(domain: string): string {
  return `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(domain)}`;
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function DomainsPage() {
  const accountId = useAuth().user?.id;
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"direct" | "brainstorm">("direct");

  // Watchlist (shared by both tabs)
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [watchlistLoaded, setWatchlistLoaded] = useState(false);
  const [showWatchlistAll, setShowWatchlistAll] = useState(false);

  useEffect(() => {
    setWatchlist(loadWatchlist(accountId));
    setWatchlistLoaded(true);
  }, [accountId]);

  useEffect(() => {
    if (watchlistLoaded) persistWatchlist(accountId, watchlist);
  }, [watchlist, watchlistLoaded, accountId]);

  const isSaved = (domain: string) => watchlist.some((w) => w.domain === domain);

  const toggleWatchlist = (domain: string, priceLabel: string, type: WatchlistItem["type"] = "buy") => {
    setWatchlist((prev) => {
      if (prev.some((w) => w.domain === domain)) {
        return prev.filter((w) => w.domain !== domain);
      }
      return [{ domain, price: priceLabel, type }, ...prev];
    });
  };

  const removeFromWatchlist = (domain: string) => {
    setWatchlist((prev) => prev.filter((w) => w.domain !== domain));
  };

  // ── Direct Search state ──
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTLD, setSelectedTLD] = useState(".com");
  const [tldOpen, setTldOpen] = useState(false);
  const [results, setResults] = useState<DomainResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const tldRef = useRef<HTMLDivElement>(null);

  // ── AI Brainstorm wizard state ──
  const [wizardStep, setWizardStep] = useState<"style" | "randomness" | "brand">("brand");
  const [selectedStyle, setSelectedStyle] = useState<NameStyle>("Auto");
  const [selectedRandomness, setSelectedRandomness] = useState<Randomness>("Medium");
  const [brainstormIdea, setBrainstormIdea] = useState("");
  const { models: availableModels } = useAvailableModels();
  const [selectedModel, setSelectedModel] = useState("");
  useEffect(() => { setSelectedModel(current => availableModels.some(m => m.id === current) ? current : availableModels[0]?.id || ""); }, [availableModels]);
  const [resultCount, setResultCount] = useState(8);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const [isBrainstorming, setIsBrainstorming] = useState(false);
  const [hasBrainstormed, setHasBrainstormed] = useState(false);
  const [brainstormResults, setBrainstormResults] = useState<NameCandidate[]>([]);
  const [brainstormAvailability, setBrainstormAvailability] = useState<Record<string, DomainCheckResult>>({});
  const [brainstormError, setBrainstormError] = useState<string | null>(null);

  const [previewCandidate, setPreviewCandidate] = useState<NameCandidate | null>(null);
  const [previewDomains, setPreviewDomains] = useState<DomainCheckResult[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (tldRef.current && !tldRef.current.contains(e.target as Node)) setTldOpen(false);
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) setSettingsOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Direct Search handlers ──
  const handleDirectSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching) return;
    const search = parseDirectDomainSearch(searchQuery, selectedTLD);
    if (!search) {
      setHasSearched(false);
      setSearchError("Enter a valid name or complete domain using a supported extension (for example, example.com).");
      return;
    }
    const { base, tld, domains } = search;
    setSelectedTLD(tld);
    setSearchQuery(base);
    setIsSearching(true);
    setSearchError(null);
    setHasSearched(false);

    try {
      const { data } = await domainsApi.check(domains);
      const mapped: DomainResult[] = data.map((d) => ({
        id: d.domain,
        name: base,
        tld: `.${d.tld}`,
        price: d.price,
        priceLabel:
          d.available === true
            ? d.price ? "~" + d.price + " typical" : "See price at registrar"
            : d.available === false
              ? "Taken"
              : "Not directly verifiable",
        status: d.available === true ? "available" : d.available === false ? "taken" : "unverified",
      }));

      setResults(mapped);
      setHasSearched(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to check domain availability.";
      setSearchError(message);
      showToast(message, "error");
    } finally {
      setIsSearching(false);
    }
  };

  // ── Brainstorm handlers ──
  const handleBrainstormGenerate = async () => {
    if (brainstormIdea.trim().length < 10 || isBrainstorming) return;
    if (!selectedModel) { showToast("No available AI models.", "error"); return; }

    setIsBrainstorming(true);
    setBrainstormError(null);
    setBrainstormResults([]);
    setBrainstormAvailability({});

    try {
      const { data } = await namingApi.suggest({
        idea: brainstormIdea.trim(),
        aiModel: selectedModel,
        style: selectedStyle,
        randomness: selectedRandomness,
        candidateCount: resultCount,
      });

      setBrainstormResults(data.candidates);
      setHasBrainstormed(true);

      const topDomains = data.candidates.map((c) => c.domains[0]).filter(Boolean);
      if (topDomains.length > 0) {
        try {
          const { data: checks } = await domainsApi.check(topDomains);
          const map: Record<string, DomainCheckResult> = {};
          checks.forEach((c) => {
            map[c.domain] = c;
          });
          setBrainstormAvailability(map);
        } catch (err) {
          // Availability checkmarks are a nice-to-have on top of the real
          // names — never fail the whole brainstorm over this.
          console.error("Failed to check domain availability:", err);
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      const message = raw && !/\bdocument\b/i.test(raw)
        ? raw
        : "Couldn’t generate names. Try again or choose another model in Brainstorm settings.";
      setBrainstormError(message);
      showToast(message, "error");
    } finally {
      setIsBrainstorming(false);
    }
  };

  const openPreview = async (candidate: NameCandidate) => {
    setPreviewCandidate(candidate);
    setPreviewDomains([]);
    setPreviewLoading(true);
    try {
      const { data } = await domainsApi.check(candidate.domains);
      setPreviewDomains(data);
    } catch (err) {
      console.error("Failed to check candidate domains:", err);
    } finally {
      setPreviewLoading(false);
    }
  };

  const resetWizard = () => {
    setWizardStep("brand");
    setHasBrainstormed(false);
    setBrainstormResults([]);
    setBrainstormAvailability({});
    setBrainstormError(null);
  };

  const wizardCanAdvance = wizardStep !== "brand" || brainstormIdea.trim().length >= 10;

  const handleWizardNext = () => {
    if (wizardStep === "brand") setWizardStep("style");
    else if (wizardStep === "style") setWizardStep("randomness");
    else void handleBrainstormGenerate();
  };

  const visibleWatchlist = showWatchlistAll ? watchlist : watchlist.slice(0, 3);

  return (
    <div className={styles.pageWrapper}>
      {/* ── Left / Main ────────────────────────────────────────────── */}
      <div className={styles.mainCol}>
        {/* Header */}
        <div className={styles.pageHeader}>
          <span className={styles.workspaceKicker}>WORKSPACE / BRAND IDENTITY</span>
          <h1 className={styles.pageTitle}>Domain Discovery</h1>
          <p className={styles.pageSubtitle}>Explore available domains, generate brand names and build your shortlist.</p>
        </div>

        {/* Tabs */}
        <div className={styles.tabs} role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === "direct"}
            className={`${styles.tab} ${activeTab === "direct" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("direct")}
          >
            <Search size={14} />
            Direct Search
          </button>
          <button
            role="tab"
            aria-selected={activeTab === "brainstorm"}
            className={`${styles.tab} ${activeTab === "brainstorm" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("brainstorm")}
          >
            <Wand2 size={14} />
            AI Brainstorm
          </button>
        </div>

        {activeTab === "direct" ? (
          <>
            {/* Search Bar */}
            <form onSubmit={handleDirectSearch} className={styles.searchForm}>
              <motion.div
                className={styles.searchBar}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <input
                  id="domain-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter your domain name..."
                  className={styles.searchInput}
                  aria-label="Domain name"
                  autoComplete="off"
                />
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
                            onClick={() => {
                              setSelectedTLD(tld);
                              setTldOpen(false);
                            }}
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
            </form>

            {/* Results */}
            <div className={styles.resultsSection}>
              {isSearching && (
                <div className={styles.searchingState}>
                  <Loader2 size={28} className={styles.spin} />
                  <p>Checking domain availability…</p>
                </div>
              )}

              {!isSearching && searchError && !hasSearched && (
                <div className={styles.errorBanner}>
                  <HelpCircle size={16} />
                  <span>{searchError}</span>
                </div>
              )}

              {!isSearching && !hasSearched && !searchError && (
                <div className={styles.emptyState}>
                  <div className={styles.dnsIllustration} aria-hidden="true"><svg viewBox="0 0 320 154" fill="none"><path d="M160 78H52M160 78h108M160 78V22M160 78v55" stroke="currentColor" strokeDasharray="4 5"/><circle cx="160" cy="78" r="42" stroke="currentColor" opacity=".16"/><circle cx="160" cy="78" r="27" stroke="currentColor" opacity=".35"/><ellipse cx="160" cy="78" rx="12" ry="27" stroke="currentColor"/><path d="M133 78h54M139 64h42M139 92h42" stroke="currentColor"/>{[{x:52,y:78,t:".com"},{x:268,y:78,t:".io"},{x:160,y:22,t:".ai"},{x:160,y:133,t:".dev"}].map(n=><g key={n.t}><rect x={n.x-25} y={n.y-13} width="50" height="26" rx="5" fill="#fff" stroke="currentColor" strokeOpacity=".3"/><text x={n.x} y={n.y+4} textAnchor="middle" fill="currentColor" fontSize="12" fontFamily="monospace">{n.t}</text></g>)}</svg></div>
                  <h2 className={styles.emptyTitle}>Search for your perfect domain name</h2>
                  <p className={styles.emptyDesc}>
                    Enter a name above and choose your preferred TLD — we check real availability via RDAP, plus a
                    few alternate TLDs automatically.
                  </p>
                </div>
              )}

              {!isSearching && hasSearched && (
                <AnimatePresence>
                  <motion.div className={styles.availabilitySummary} initial={{opacity:0}} animate={{opacity:1}}><div><strong>{results.filter(r=>r.status==="available").length}</strong><span>Unregistered</span></div><div><strong>{results.filter(r=>r.status==="taken").length}</strong><span>Taken</span></div><div><strong>{results.filter(r=>r.status==="unverified").length}</strong><span>Unverified</span></div></motion.div>
                  <motion.div
                    className={styles.resultsGrid}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {results.map((result, index) => (
                      <DomainCard
                        key={result.id}
                        result={result}
                        isSaved={isSaved(`${result.name}${result.tld}`)}
                        onSave={() =>
                          toggleWatchlist(
                            `${result.name}${result.tld}`,
                            result.priceLabel,
                            result.status === "unverified" ? "unverified" : "buy",
                          )
                        }
                        index={index}
                      />
                    ))}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </>
        ) : (
          <BrainstormSection
            wizardStep={wizardStep}
            setWizardStep={setWizardStep}
            selectedStyle={selectedStyle}
            setSelectedStyle={setSelectedStyle}
            selectedRandomness={selectedRandomness}
            setSelectedRandomness={setSelectedRandomness}
            modelSelector={<label className={styles.settingsLabel}>AI model<select className={styles.settingsSelect} value={selectedModel} onChange={e => setSelectedModel(e.target.value)}><option value="" disabled>No model selected</option>{availableModels.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}</select></label>}
            brainstormIdea={brainstormIdea}
            setBrainstormIdea={setBrainstormIdea}
            resultCount={resultCount}
            setResultCount={setResultCount}
            settingsOpen={settingsOpen}
            setSettingsOpen={setSettingsOpen}
            settingsRef={settingsRef}
            wizardCanAdvance={wizardCanAdvance}
            onNext={handleWizardNext}
            isBrainstorming={isBrainstorming}
            hasBrainstormed={hasBrainstormed}
            brainstormResults={brainstormResults}
            brainstormAvailability={brainstormAvailability}
            brainstormError={brainstormError}
            onReset={resetWizard}
            isSaved={isSaved}
            onToggleSave={(domain, price) => toggleWatchlist(domain, price, "buy")}
            onPreview={openPreview}
          />
        )}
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
                    <span
                      className={`${styles.watchlistPrice} ${
                        item.type === "unverified" ? styles.priceOffer : styles.priceBuy
                      }`}
                    >
                      {item.price}
                    </span>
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

            {watchlist.length === 0 && <p className={styles.watchlistEmpty}>No domains saved yet.</p>}
          </div>

          {watchlist.length > 3 && (
            <button className={styles.viewAllBtn} onClick={() => setShowWatchlistAll((v) => !v)}>
              {showWatchlistAll ? "Show Less" : "View All Saved"}
              <ArrowRight size={13} className={showWatchlistAll ? styles.arrowUp : ""} />
            </button>
          )}
        </div>

        {/* Feature Banner */}
        <div className={styles.featureBanner}>
          <span className={styles.featureBannerLabel}>HOW PRICING WORKS</span>
          <p className={styles.featureBannerTitle}>Registry status, reference pricing.</p>
          <p className={styles.featureBannerSub}>
            RDAP checks whether a name has a registry record. Unregistered names may still be reserved or restricted; confirm eligibility and the exact price at the registrar.
          </p>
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

      {/* ── Candidate Preview Modal ─────────────────────────────────── */}
      <AnimatePresence>
        {previewCandidate && (
          <CandidatePreviewModal
            candidate={previewCandidate}
            domains={previewDomains}
            loading={previewLoading}
            isSaved={isSaved}
            onToggleSave={(domain, price) => toggleWatchlist(domain, price, "buy")}
            onClose={() => setPreviewCandidate(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Domain Card Component (Direct Search) ──────────────────────────────────────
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
  const isUnverified = result.status === "unverified";
  const fullDomain = `${result.name}${result.tld}`;

  return (
    <motion.div
      className={`${styles.domainCard} ${isTaken ? styles.domainCardTaken : ""} ${
        isUnverified ? styles.domainCardUnverified : ""
      }`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={styles.cardTop}>
        <div className={styles.cardNameRow}>
          <span
            className={`${styles.statusDot} ${
              isAvailable ? styles.dotAvailable : isTaken ? styles.dotTaken : styles.dotUnverified
            }`}
          />
          <div className={styles.domainName}>
            <span className={styles.domainBase}>{result.name}</span>
            <span className={styles.domainTld}>{result.tld}</span>
          </div>
        </div>
        <div className={styles.cardMeta}>
          <span
            className={`${styles.statusLabel} ${
              isAvailable ? styles.statusAvailable : isTaken ? styles.statusTaken : styles.statusUnverified
            }`}
          >
            {isAvailable ? "Unregistered" : isTaken ? "Taken" : "Not verified"}
          </span>
          <span className={styles.priceTag}>{result.priceLabel}</span>
        </div>
      </div>

      <div className={styles.cardActions}>
        {isAvailable && (
          <a href={namecheapUrl(fullDomain)} target="_blank" rel="noopener noreferrer" className={styles.registerBtn}>
            Register
          </a>
        )}
        {isTaken && (
          <a href={namecheapUrl(fullDomain)} target="_blank" rel="noopener noreferrer" className={styles.offerBtn}>
            Check details
          </a>
        )}
        {isUnverified && (
          <a href={namecheapUrl(fullDomain)} target="_blank" rel="noopener noreferrer" className={styles.offerBtn}>
            <ExternalLink size={13} />
            Check manually
          </a>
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

// ── AI Brainstorm Section (3-step wizard + results) ─────────────────────────────
function BrainstormSection({
  wizardStep,
  setWizardStep,
  selectedStyle,
  setSelectedStyle,
  selectedRandomness,
  setSelectedRandomness,
  modelSelector,
  brainstormIdea,
  setBrainstormIdea,
  resultCount,
  setResultCount,
  settingsOpen,
  setSettingsOpen,
  settingsRef,
  wizardCanAdvance,
  onNext,
  isBrainstorming,
  hasBrainstormed,
  brainstormResults,
  brainstormAvailability,
  brainstormError,
  onReset,
  isSaved,
  onToggleSave,
  onPreview,
}: {
  wizardStep: "style" | "randomness" | "brand";
  setWizardStep: (s: "style" | "randomness" | "brand") => void;
  selectedStyle: NameStyle;
  setSelectedStyle: (s: NameStyle) => void;
  selectedRandomness: Randomness;
  setSelectedRandomness: (r: Randomness) => void;
  modelSelector: React.ReactNode;
  brainstormIdea: string;
  setBrainstormIdea: (v: string) => void;
  resultCount: number;
  setResultCount: (n: number) => void;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  settingsRef: React.RefObject<HTMLDivElement>;
  wizardCanAdvance: boolean;
  onNext: () => void;
  isBrainstorming: boolean;
  hasBrainstormed: boolean;
  brainstormResults: NameCandidate[];
  brainstormAvailability: Record<string, DomainCheckResult>;
  brainstormError: string | null;
  onReset: () => void;
  isSaved: (domain: string) => boolean;
  onToggleSave: (domain: string, priceLabel: string) => void;
  onPreview: (candidate: NameCandidate) => void;
}) {
  if (hasBrainstormed) {
    return (
      <div className={styles.brainstormResultsWrap}>
        <div className={styles.brainstormResultsHeader}>
          <div>
            <h2 className={styles.brainstormResultsTitle}>{brainstormResults.length} name ideas</h2>
            <p className={styles.brainstormResultsSub}>
              Generated with <strong>{selectedStyle}</strong> style, <strong>{selectedRandomness.toLowerCase()}</strong>{" "}
              randomness. Green check = no matching registry record at the time of checking. Confirm at the registrar.
            </p>
          </div>
          <button type="button" className={styles.brainstormRestartBtn} onClick={onReset}>
            <ArrowLeft size={14} />
            <span>New brainstorm</span>
          </button>
        </div>

        {isBrainstorming && (
          <div className={styles.searchingState}>
            <Loader2 size={28} className={styles.spin} />
            <p>AI is brainstorming names…</p>
          </div>
        )}

        {!isBrainstorming && (
          <div className={styles.brainstormGrid}>
            {brainstormResults.map((candidate, index) => {
              const topDomain = candidate.domains[0];
              const check = topDomain ? brainstormAvailability[topDomain] : undefined;
              return (
                <BrainstormResultCard
                  key={`${candidate.name}-${index}`}
                  candidate={candidate}
                  index={index}
                  isVerifiedAvailable={check?.available === true}
                  isSaved={topDomain ? isSaved(topDomain) : false}
                  onSave={() => topDomain && onToggleSave(topDomain, check?.price || "See price")}
                  onOpen={() => onPreview(candidate)}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.wizardCard}>
      {/* Step tabs + settings */}
      <div className={styles.wizardTabsRow}>
        <div className={styles.wizardTabs}>
          <button
            type="button"
            className={`${styles.wizardTab} ${wizardStep === "brand" ? styles.wizardTabActive : ""}`}
            onClick={() => setWizardStep("brand")}
          >
            Brand Info
          </button>
          <button
            type="button"
            className={`${styles.wizardTab} ${wizardStep === "style" ? styles.wizardTabActive : ""}`}
            onClick={() => setWizardStep("style")}
          >
            Name Style
          </button>
          <button
            type="button"
            className={`${styles.wizardTab} ${wizardStep === "randomness" ? styles.wizardTabActive : ""}`}
            onClick={() => setWizardStep("randomness")}
          >
            Randomness
          </button>
        </div>

        <div className={styles.settingsWrapper} ref={settingsRef}>
          <button
            type="button"
            className={styles.settingsGearBtn}
            onClick={() => setSettingsOpen((o) => !o)}
            aria-label="Brainstorm settings"
            aria-expanded={settingsOpen}
          >
            <Settings size={18} />
          </button>
          <AnimatePresence>
            {settingsOpen && (
              <motion.div
                className={styles.settingsPanel}
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
              >
                {modelSelector}
                <label className={styles.settingsLabel}>
                  Number of results
                  <select
                    className={styles.settingsSelect}
                    value={resultCount}
                    onChange={(e) => setResultCount(Number(e.target.value))}
                  >
                    {RESULT_COUNT_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n} names
                      </option>
                    ))}
                  </select>
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        {wizardStep === "brand" && (
          <motion.div
            key="brand"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18 }}
          >
            <h2 className={styles.wizardHeading}>Describe your brand</h2>
            <textarea
              className={styles.brandTextarea}
              aria-label="Project idea"
              aria-describedby="brainstorm-idea-length"
              value={brainstormIdea}
              onChange={(e) => setBrainstormIdea(e.target.value)}
              placeholder="Describe your project idea (e.g. AI writing assistant for marketers that turns bullet points into full drafts)..."
              rows={4}
              maxLength={800}
            />
            <div id="brainstorm-idea-length" className={styles.brandCharCount}>Minimum 10 characters · {brainstormIdea.length} / 800</div>
          </motion.div>
        )}

        {wizardStep === "style" && (
          <motion.div
            key="style"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18 }}
          >
            <h2 className={styles.wizardHeading}>Select a name style</h2>
            <div className={styles.styleGrid}>
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`${styles.styleCard} ${selectedStyle === opt.id ? styles.styleCardActive : ""}`}
                  onClick={() => setSelectedStyle(opt.id)}
                >
                  <span className={styles.styleRadio} />
                  <span className={styles.styleCardText}>
                    <span className={styles.styleCardLabelRow}>
                      <span className={styles.styleCardLabel}>{opt.label}</span>
                      {opt.badge && <span className={styles.styleBadgeNew}>{opt.badge}</span>}
                    </span>
                    <span className={styles.styleCardExample}>{opt.example}</span>
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {wizardStep === "randomness" && (
          <motion.div
            key="randomness"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18 }}
          >
            <h2 className={styles.wizardHeading}>Select generation randomness</h2>
            <div className={styles.randomnessList}>
              {RANDOMNESS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`${styles.randomnessCard} ${selectedRandomness === opt.id ? styles.styleCardActive : ""}`}
                  onClick={() => setSelectedRandomness(opt.id)}
                >
                  <span className={styles.styleRadio} />
                  <span className={styles.styleCardText}>
                    <span className={styles.styleCardLabel}>{opt.label}</span>
                    <span className={styles.styleCardExample}>{opt.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {brainstormError && <p role="alert" className={styles.wizardError}>{brainstormError}</p>}

      <div className={styles.wizardFooter}>
        <button
          type="button"
          className={styles.wizardNextBtn}
          onClick={onNext}
          disabled={!wizardCanAdvance || isBrainstorming}
        >
          {isBrainstorming ? (
            <>
              <Loader2 size={15} className={styles.spin} />
              <span>Generating...</span>
            </>
          ) : wizardStep === "randomness" ? (
            <>
              <Sparkles size={15} />
              <span>Generate Names</span>
            </>
          ) : (
            <span>Next</span>
          )}
        </button>
      </div>
    </div>
  );
}

// ── Brainstorm Result Card (Namelix-style typography variety) ──────────────────
function BrainstormResultCard({
  candidate,
  index,
  isVerifiedAvailable,
  isSaved,
  onSave,
  onOpen,
}: {
  candidate: NameCandidate;
  index: number;
  isVerifiedAvailable: boolean;
  isSaved: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const { palette, font } = getCardVisual(candidate.name);

  return (
    <motion.div
      className={styles.brainstormCard}
      style={{ background: palette.bg }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.5) }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onOpen();
      }}
    >
      {isVerifiedAvailable && (
        <span className={styles.brainstormCheckBadge} title=".com has no matching registry record; confirm at registrar">
          <Check size={13} strokeWidth={3} />
        </span>
      )}
      <button
        type="button"
        className={styles.brainstormHeart}
        style={{ color: palette.color }}
        onClick={(e) => {
          e.stopPropagation();
          onSave();
        }}
        aria-label={isSaved ? "Remove from watchlist" : "Save to watchlist"}
      >
        <Heart size={16} fill={isSaved ? "currentColor" : "none"} />
      </button>
      <span className={styles.brainstormName} style={{ ...font, color: palette.color }}>
        {candidate.name}
      </span>
    </motion.div>
  );
}

// ── Candidate Preview Modal ───────────────────────────────────────────────────
function CandidatePreviewModal({
  candidate,
  domains,
  loading,
  isSaved,
  onToggleSave,
  onClose,
}: {
  candidate: NameCandidate;
  domains: DomainCheckResult[];
  loading: boolean;
  isSaved: (domain: string) => boolean;
  onToggleSave: (domain: string, priceLabel: string) => void;
  onClose: () => void;
}) {
  const { palette, font } = getCardVisual(candidate.name);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <motion.div
        className={styles.previewModalCard}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.previewCloseBtn} onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <div className={styles.previewHero} style={{ background: palette.bg }}>
          <span className={styles.previewHeroName} style={{ ...font, color: palette.color }}>
            {candidate.name}
          </span>
        </div>

        <div className={styles.previewBody}>
          <span className={styles.previewStyleTag}>{candidate.style}</span>
          <p className={styles.previewRationale}>{candidate.rationale}</p>

          <h4 className={styles.previewDomainsTitle}>Domain availability</h4>
          {loading ? (
            <div className={styles.previewLoadingRow}>
              <Loader2 size={16} className={styles.spin} />
              <span>Checking real availability…</span>
            </div>
          ) : (
            <div className={styles.previewDomainsList}>
              {domains.map((d) => {
                const isAvailable = d.available === true;
                const isTaken = d.available === false;
                const domainSaved = isSaved(d.domain);
                return (
                  <div key={d.domain} className={styles.previewDomainRow}>
                    <span
                      className={`${styles.statusDot} ${
                        isAvailable ? styles.dotAvailable : isTaken ? styles.dotTaken : styles.dotUnverified
                      }`}
                    />
                    <span className={styles.previewDomainName}>{d.domain}</span>
                    <span className={styles.previewDomainPrice}>
                      {isAvailable ? d.price ? "~" + d.price + " typical" : "—" : isTaken ? "Taken" : "Not verified"}
                    </span>
                    {isAvailable ? (
                      <a
                        href={namecheapUrl(d.domain)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.previewRegisterBtn}
                      >
                        Register
                      </a>
                    ) : (
                      <button
                        type="button"
                        className={styles.previewSaveBtn}
                        onClick={() => onToggleSave(d.domain, isTaken ? "Taken" : "Not verified")}
                      >
                        {domainSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                      </button>
                    )}
                    {isAvailable && (
                      <button
                        type="button"
                        className={styles.previewSaveBtn}
                        onClick={() => onToggleSave(d.domain, d.price || "See price")}
                      >
                        {domainSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
