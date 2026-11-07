import React from "react";

import styles from "./layout.module.css";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-auth className={styles.shell}>
      <div className={styles.card}>
        <div className={styles.left}>{children}</div>
        <aside className={styles.right} aria-label="Turn your idea into a product blueprint">
          <div className={styles.illustration}>
            <div className={styles.panelTop}>
              <span className={styles.wordmark}>PromptForge</span>
              <span className={styles.edition}>IDEA / PLAN / BUILD</span>
            </div>
            <div className={styles.artwork} aria-hidden="true">
              <svg viewBox="0 0 400 290" fill="none" className={styles.blueprint}>
                <defs>
                  <pattern id="auth-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M24 0H0V24" stroke="#76629E" strokeOpacity=".12" />
                  </pattern>
                  <linearGradient id="auth-paper" x1="90" y1="40" x2="300" y2="270" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FFFFFF" /><stop offset="1" stopColor="#F4F0FF" />
                  </linearGradient>
                </defs>
                <rect x="12" y="8" width="376" height="274" fill="url(#auth-grid)" />
                <path d="M44 145H355M200 20V270" stroke="#9C89BC" strokeOpacity=".22" strokeDasharray="3 5" />
                <g transform="rotate(-8 200 145)">
                  <rect x="102" y="38" width="200" height="228" rx="3" fill="#8065B0" fillOpacity=".10" />
                  <rect x="94" y="28" width="200" height="228" rx="3" fill="url(#auth-paper)" stroke="#C6B7DE" />
                  <path d="M114 53H132M114 58H125" stroke="#71539D" strokeWidth="2" />
                  <text x="114" y="84" fill="#3E2B60" fontSize="12" fontWeight="600" fontFamily="Arial, sans-serif" letterSpacing="1">PROJECT BLUEPRINT</text>
                  <path d="M114 97H274" stroke="#E1D9EE" />
                  <text x="114" y="116" fill="#9180A8" fontSize="7" fontFamily="Arial, sans-serif" letterSpacing="1">01 / PRODUCT VISION</text>
                  <path d="M114 127H263M114 134H244" stroke="#CCC0DD" strokeWidth="3" />
                  <rect x="114" y="153" width="66" height="31" rx="3" fill="#EDE6F8" stroke="#D1C3E4" />
                  <rect x="208" y="153" width="66" height="31" rx="3" fill="#EDE6F8" stroke="#D1C3E4" />
                  <path d="M180 168H208M194 168V206M161 206H227" stroke="#A18BBE" />
                  <rect x="138" y="206" width="112" height="24" rx="3" fill="#71539D" />
                  <text x="147" y="172" textAnchor="middle" fill="#715A94" fontSize="7" fontFamily="Arial, sans-serif">REQUIREMENTS</text>
                  <text x="241" y="172" textAnchor="middle" fill="#715A94" fontSize="7" fontFamily="Arial, sans-serif">ARCHITECTURE</text>
                  <text x="194" y="221" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontFamily="Arial, sans-serif" letterSpacing=".5">IMPLEMENTATION PLAN</text>
                </g>
                <path d="M43 42V54M37 48H49M350 238V250M344 244H356" stroke="#9C89BC" />
                <circle cx="334" cy="64" r="4" stroke="#AA95C6" />
              </svg>
            </div>
            <div className={styles.panelCopy}>
              <span className={styles.eyebrow}>CLARITY BEFORE CODE</span>
              <h2>Big ideas.<br />Clear blueprints.</h2>
              <p>Shape your next product with requirements, architecture, and a plan to build it.</p>
            </div>
            <div className={styles.panelFooter}><span>Built for your next beginning.</span><span aria-hidden="true">↗</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
