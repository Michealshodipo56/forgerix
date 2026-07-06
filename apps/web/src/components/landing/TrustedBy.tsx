"use client";

import {
  OpenAILogo,
  GoogleCloudLogo,
  AWSLogo,
  MicrosoftLogo,
  NVIDIALogo,
  StripeLogo,
  NotionLogo,
} from "./icons";
import { Reveal, motionStyles } from "./motion";
import styles from "./landing.module.css";

const logos = [
  { Component: OpenAILogo, name: "OpenAI" },
  { Component: GoogleCloudLogo, name: "Google Cloud" },
  { Component: AWSLogo, name: "AWS" },
  { Component: MicrosoftLogo, name: "Microsoft" },
  { Component: NVIDIALogo, name: "NVIDIA" },
  { Component: StripeLogo, name: "Stripe" },
  { Component: NotionLogo, name: "Notion" },
];

export function TrustedBy() {
  return (
    <section className={styles.trusted}>
      <div className={styles.container}>
        <Reveal>
          <div className={styles.trustedLabel}>
            TRUSTED BY INNOVATIVE COMPANIES
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className={styles.logoRow}>
            {logos.map(({ Component, name }) => (
              <div
                key={name}
                className={`${styles.companyLogo} ${motionStyles.logoDrift}`}
              >
                <Component />
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
