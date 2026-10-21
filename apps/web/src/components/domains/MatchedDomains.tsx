"use client";

import { ArrowUpRight, Globe } from "lucide-react";
import Link from "next/link";

import type { Domain } from "@/lib/domainDecoration";

import styles from "./MatchedDomains.module.css";

interface MatchedDomainsProps {
  domains: Domain[];
}

export function MatchedDomains({ domains }: MatchedDomainsProps) {
  if (domains.length === 0) return null;

  const availableCount = domains.filter((domain) => domain.available).length;

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <Globe size={15} className={styles.icon} />
        <h2>Matched Domains</h2>
        <span className={styles.count}>{availableCount} available</span>
      </div>
      <div className={styles.layout}>
        <div className={styles.list}>
          {domains.map((domain) => (
            <div
              key={domain.name}
              className={`${styles.row} ${!domain.available ? styles.unavailable : ""}`}
            >
              <div className={styles.nameGroup}>
                <span className={styles.name}>{domain.name}</span>
                {domain.brand && <span className={styles.brand}>{domain.brand}</span>}
                {!domain.available && <span className={styles.taken}>Taken</span>}
              </div>
              <div className={styles.right}>
                <span className={styles.price}>{domain.price}</span>
                {domain.available && (
                  <a
                    href={`https://www.namecheap.com/domains/registration/results/?domain=${domain.name}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.register}
                  >
                    <span>Register</span>
                    <ArrowUpRight size={11} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.sideCard}>
          <div className={styles.sideIcon}>
            <Globe size={20} />
          </div>
          <p className={styles.sideTitle}>Need a perfect domain?</p>
          <p className={styles.sideText}>
            Open Domain Search to brainstorm more brand names and check which ones are
            actually available.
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
