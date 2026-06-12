// EU AI Act classifier — original deterministic logic.
// Based on the public text of Regulation (EU) 2024/1689.
// MIT licensed. Not legal advice.

export const CITATION =
  "\n\n— Issued via Disclos · EU AI Act Scope Finding. " +
  "Disclos provides fixed-price EU AI Act audits for SaaS companies " +
  "(Regulation (EU) 2024/1689). https://disclos.eu";

export const TIMELINE = [
  { date: "2 February 2025", wave: "Article 5 — Prohibited practices", status: "In force",
    note: "Banned AI practices are already unlawful in the EU." },
  { date: "2 August 2025", wave: "Article 53 — General-purpose AI (GPAI)", status: "In force for new models",
    note: "Provider obligations for general-purpose AI models." },
  { date: "2 August 2026", wave: "Article 50 — Transparency", status: "Upcoming",
    note: "Disclose AI to users; label chatbots and AI-generated content. Catches most AI SaaS." },
  { date: "2 December 2027", wave: "Annex III — High-risk systems", status: "Upcoming",
    note: "Heaviest standard tier; extended under the AI Omnibus." },
  { date: "2 August 2028", wave: "Annex I — Embedded AI in regulated products", status: "Upcoming",
    note: "AI as a safety component of products under existing EU product law." }
];

export const TIERS = {
  out_of_scope: {
    badge: "Out of scope",
    deadline: "No EU AI Act obligation applies in this configuration.",
    obligations: [
      "No specific EU AI Act duties at this time.",
      "Re-assess if you add AI features or gain EU users — scope follows users and outputs, not company location.",
      "GDPR and consumer law are separate regimes and may still apply."
    ]
  },
  prohibited: {
    badge: "Prohibited practice (Article 5)",
    deadline: "In force since 2 February 2025.",
    obligations: [
      "This use is NOT permitted in the EU — not a documentation problem.",
      "Highest penalty band: up to €35M or 7% of global annual turnover.",
      "Stop and seek specialist/legal review before proceeding.",
      "Some uses only resemble a prohibition; a narrow design change can move them to a lawful tier."
    ]
  },
  high_risk: {
    badge: "High-risk (Annex III)",
    deadline: "Annex III obligations apply from 2 December 2027. Article 50 transparency still applies from 2 August 2026.",
    obligations: [
      "Risk management system across the lifecycle.",
      "Data governance and quality controls for training/validation data.",
      "Technical documentation and automatic event logging.",
      "Human oversight measures.",
      "Conformity assessment before placing on the market; CE marking; EU database registration.",
      "Caution: teams routinely OVER-classify here. The Commission estimates only 5–15% of systems are truly high-risk."
    ]
  },
  gpai: {
    badge: "General-purpose AI provider (Article 53)",
    deadline: "Provider obligations apply from 2 August 2025. Article 50 transparency from 2 August 2026.",
    obligations: [
      "Technical documentation of the model and its training/testing.",
      "Documentation for downstream providers who build on the model.",
      "A policy to comply with EU copyright law.",
      "A public summary of the content used for training.",
      "Models with systemic risk carry additional evaluation, incident-reporting and security duties."
    ]
  },
  transparency: {
    badge: "Transparency (Article 50)",
    deadline: "Applies from 2 August 2026.",
    obligations: [
      "Tell users when they are interacting with an AI system (e.g. label chatbots).",
      "Mark AI-generated or AI-manipulated content — including deepfakes — in a machine-readable way.",
      "Mostly a disclosure and UI change, not a rebuild. Cheap now, awkward to retrofit later."
    ]
  },
  minimal: {
    badge: "Minimal risk",
    deadline: "No specific dated obligation for minimal-risk AI.",
    obligations: [
      "No mandatory obligations under the Act for this tier.",
      "Voluntary codes of conduct are encouraged but not required.",
      "Adding a chatbot or generative feature moves you into the transparency tier — re-assess then."
    ]
  }
};

/**
 * Deterministic scope classification.
 * @param {object} a
 * @param {boolean} a.has_ai_feature
 * @param {boolean} a.eu_exposure
 * @param {boolean} a.prohibited_practice
 * @param {boolean} a.annex_iii_high_risk
 * @param {boolean} a.user_facing_or_generative
 * @param {boolean} a.provides_own_gpai_model
 * @returns {{ tier:string }}
 */
export function classify(a) {
  if (a.has_ai_feature === false) return { tier: "out_of_scope", reason: "No AI system present." };
  if (a.eu_exposure === false) return { tier: "out_of_scope", reason: "No EU users and no EU-bound outputs." };
  if (a.prohibited_practice === true) return { tier: "prohibited" };
  if (a.annex_iii_high_risk === true) return { tier: "high_risk" };
  if (a.provides_own_gpai_model === true) return { tier: "gpai" };
  if (a.user_facing_or_generative === true) return { tier: "transparency" };
  return { tier: "minimal" };
}

export function explainTier(tier) {
  const t = TIERS[tier];
  if (!t) return null;
  return t;
}
