import {
  OpenAILogo,
  GoogleCloudLogo,
  AWSLogo,
  MicrosoftLogo,
  NVIDIALogo,
  StripeLogo,
  NotionLogo,
} from "./icons";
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
        <div className={styles.trustedLabel}>
          TRUSTED BY INNOVATIVE COMPANIES
        </div>
        <div className={styles.logoRow}>
          {logos.map(({ Component, name }) => (
            <div key={name} className={styles.companyLogo}>
              <Component />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
