"use client";

import { ArrowUpRight, Globe, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { applyDomainChecks, normalizeDomain } from "@/lib/applyDomainChecks";
import { domainsApi } from "@/lib/api/domains";
import type { Domain } from "@/lib/domainDecoration";

import styles from "./MatchedDomains.module.css";

interface MatchedDomainsProps {
  domains: Domain[];
}

function priceLabel(domain: Domain): string {
  if (domain.available !== true) return "—";
  if (!domain.price) return "See registrar";
  return `~${domain.price.replace("/yr", "")}/yr typical`;
}

export function MatchedDomains({ domains: initialDomains }: MatchedDomainsProps) {
  const [domains, setDomains] = useState(() =>
    initialDomains.map((domain) => normalizeDomain(domain)).filter(Boolean) as Domain[],
  );
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const refreshChecks = useCallback(async (rows: Domain[]) => {
    if (rows.length === 0) return;
    setChecking(true);
    setCheckError(null);
    try {
      const { data } = await domainsApi.check(rows.map((domain) => domain.name));
      setDomains(applyDomainChecks(rows, data));
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : "Could not verify domains");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const normalized = initialDomains
      .map((domain) => normalizeDomain(domain))
      .filter(Boolean) as Domain[];
    setDomains(normalized);
    void refreshChecks(normalized);
  }, [initialDomains, refreshChecks]);

  if (domains.length === 0) return null;

  const availableCount = domains.filter((domain) => domain.available === true).length;

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <Globe size={15} className={styles.icon} />
          <h2>Matched Domains</h2>
          <span className={styles.count}>
            {checking ? "Checking…" : `${availableCount} unregistered`}
          </span>
        </div>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={() => void refreshChecks(domains)}
          disabled={checking}
        >
          {checking ? <Loader2 size={13} className={styles.spin} /> : <RefreshCw size={13} />}
          <span>Recheck</span>
        </button>
      </div>

      {checkError && <p className={styles.checkError}>{checkError}</p>}

      <p className={styles.disclaimer}>
        RDAP checks whether a name has a registry record. Unregistered names can still be reserved or restricted. Confirm registration eligibility and the exact price at the registrar.
      </p>

      <div className={styles.layout}>
        <div className={styles.list}>
          {domains.map((domain) => {
            const isAvailable = domain.available === true;
            const isTaken = domain.available === false;
            const isUnverified = domain.available === null;

            return (
              <div
                key={domain.name}
                className={`${styles.row} ${isTaken ? styles.unavailable : ""}`}
              >
                <div className={styles.nameGroup}>
                  <span className={styles.name}>{domain.name}</span>
                  {domain.brand && <span className={styles.brand}>{domain.brand}</span>}
                  {isTaken && <span className={styles.taken}>Taken</span>}
                  {isUnverified && <span className={styles.unverified}>Unverified</span>}
                  {isAvailable && domain.verified && (
                    <span className={styles.availableBadge}>Unregistered</span>
                  )}
                </div>
                <div className={styles.right}>
                  <span className={styles.price}>{priceLabel(domain)}</span>
                  {(isAvailable || isUnverified) && (
                    <a
                      href={`https://www.namecheap.com/domains/registration/results/?domain=${domain.name}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.register}
                    >
                      <span>{isAvailable ? "Register" : "Check"}</span>
                      <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className={styles.sideCard}>
          <div className={styles.sideIcon}>
            <Globe size={20} />
          </div>
          <p className={styles.sideTitle}>Need a perfect domain?</p>
          <p className={styles.sideText}>
            Open Domain Search to brainstorm more brand names and verify availability
            with the same live registry checks.
          </p>
          <Link href="/dashboard/domains" className={styles.sideBtn}>
            <span>Open Domain Search</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
