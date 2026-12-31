import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: true,
  buckets: { aineistot: { access: "private" } },
  preview: { realtime: { allowedOrigins: ["https://suomi2050.fi", "https://tyotila.suomi2050.fi"] } },
  functions: {
    tyotila: {
      name: "SUOMI 2050 valmistelutyötila",
      source: "backend/functions/tyotila.mjs",
      env: {
        SUOMI2050_ADMIN_EMAIL: { value: process.env.SUOMI2050_ADMIN_EMAIL, required: true },
        APP_REALTIME_SECRET: { value: process.env.NEON_REALTIME_SECRET, required: false, onUndefined: "skip" },
        APP_REALTIME_URL: { value: process.env.NEON_REALTIME_URL, required: false, onUndefined: "skip" },
        // Valinnainen: hyväksytyistä tekstimuutoksista avataan GitHub-muutospyyntö. Ilman tätä käytetään käsin tehtävää viimeistelyä.
        SUOMI2050_GITHUB_TOKEN: { value: process.env.SUOMI2050_GITHUB_TOKEN || undefined, required: false, onUndefined: "skip" },
      },
    },
    kirjautumisposti: {
      name: "SUOMI 2050 kirjautumisposti",
      source: "backend/functions/kirjautumisposti.mjs",
      env: {
        SUOMI2050_ADMIN_EMAIL: { value: process.env.SUOMI2050_ADMIN_EMAIL, required: true },
        SMTP_HOST: { value: process.env.SMTP_HOST, required: false, onUndefined: "skip" },
        SMTP_PORT: { value: process.env.SMTP_PORT ?? "465", required: false },
        SMTP_USER: { value: process.env.SMTP_USER ?? "info@suomi2050.fi", required: false },
        SMTP_FROM: { value: process.env.SMTP_FROM ?? "info@suomi2050.fi", required: false },
        SMTP_PASSWORD: { value: process.env.SMTP_PASSWORD, required: false, onUndefined: "skip" },
        MAIL_DELIVERY_ENABLED: process.env.MAIL_DELIVERY_ENABLED === "true" ? "true" : "false",
      },
    },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
