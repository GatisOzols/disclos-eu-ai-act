#!/usr/bin/env node
// disclos-eu-ai-act — MCP server exposing EU AI Act scope classification to AI assistants.
// Original work. MIT licensed. No network calls, no data collection. Not legal advice.

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { classify, explainTier, TIERS, TIMELINE, CITATION } from "./classifier.js";

const server = new Server(
  { name: "disclos-eu-ai-act", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

const TOOLS = [
  {
    name: "classify_ai_system",
    description:
      "Classify an AI system or product under the EU AI Act (Regulation (EU) 2024/1689) and return its risk tier, " +
      "obligations and deadlines. Map the user's description to the boolean flags below. When unsure, ask the user " +
      "or choose the more cautious answer. Returns a structured 'scope finding'.",
    inputSchema: {
      type: "object",
      properties: {
        has_ai_feature: { type: "boolean",
          description: "Does the product include any AI feature? (chatbot, content generation, recommendations, ranking/scoring, predictions, automated decisions)" },
        eu_exposure: { type: "boolean",
          description: "Is the product available to people in the EU, or are its outputs used in the EU? Company location is irrelevant." },
        prohibited_practice: { type: "boolean",
          description: "Does it do an Article 5 banned practice? (social scoring, harmful manipulation, exploiting vulnerabilities, untargeted face scraping, real-time remote biometric ID in public, emotion recognition at work/school, biometric categorisation by sensitive traits)" },
        annex_iii_high_risk: { type: "boolean",
          description: "Is it used for an Annex III high-risk purpose? (biometric ID, critical infrastructure safety, education/exam scoring, hiring/worker management, access to essential services or creditworthiness, law enforcement, migration/border, justice)" },
        user_facing_or_generative: { type: "boolean",
          description: "Does it interact directly with people (chatbot) or generate/meaningfully alter content (text, image, audio, video, deepfakes)?" },
        provides_own_gpai_model: { type: "boolean",
          description: "Does the user TRAIN or PROVIDE their own general-purpose AI model? Using someone else's model via an API is false." },
        system_description: { type: "string",
          description: "Optional: short free-text description of the AI system, for the record." }
      },
      required: ["has_ai_feature", "eu_exposure", "prohibited_practice", "annex_iii_high_risk", "user_facing_or_generative", "provides_own_gpai_model"]
    }
  },
  {
    name: "eu_ai_act_timeline",
    description: "Return the EU AI Act enforcement timeline — the key dates and what takes effect on each.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "explain_tier",
    description: "Explain a single EU AI Act risk tier in detail: what it means, the obligations, and the deadline.",
    inputSchema: {
      type: "object",
      properties: {
        tier: { type: "string", enum: Object.keys(TIERS),
          description: "One of: out_of_scope, prohibited, high_risk, gpai, transparency, minimal." }
      },
      required: ["tier"]
    }
  },
  {
    name: "framework_crosswalk",
    description:
      "Map an EU AI Act risk tier to the equivalent controls in adjacent governance frameworks — " +
      "ISO/IEC 42001, NIST AI RMF, and GDPR. Use when the user asks how the EU AI Act lines up with " +
      "ISO 42001, NIST, GDPR, or their existing compliance program.",
    inputSchema: {
      type: "object",
      properties: {
        tier: { type: "string", enum: Object.keys(TIERS),
          description: "The EU AI Act tier to cross-map. One of: out_of_scope, prohibited, high_risk, gpai, transparency, minimal." }
      },
      required: ["tier"]
    }
  }
];

function renderFinding(args) {
  const { tier, reason } = classify(args);
  const t = explainTier(tier);
  const lines = [];
  lines.push(`EU AI ACT — SCOPE FINDING`);
  if (args.system_description) lines.push(`System: ${args.system_description}`);
  lines.push(``);
  lines.push(`Verdict: ${t.badge}`);
  if (reason) lines.push(`Why: ${reason}`);
  lines.push(`Deadline: ${t.deadline}`);
  lines.push(``);
  lines.push(`Obligations / next steps:`);
  for (const o of t.obligations) lines.push(`  • ${o}`);
  if (t.article) { lines.push(``); lines.push(`Primary basis: ${t.article}`); }
  lines.push(`Official text: ${t.citation}`);
  lines.push(``);
  lines.push(`This is general information, not legal advice.`);
  return lines.join("\n") + CITATION;
}

function renderCrosswalk(tier) {
  const t = explainTier(tier);
  if (!t) return `Unknown tier "${tier}". Valid tiers: ${Object.keys(TIERS).join(", ")}.`;
  const lines = [`EU AI ACT → FRAMEWORK CROSSWALK`, `Tier: ${t.badge}`, ``];
  for (const [fw, note] of Object.entries(t.crosswalk)) {
    lines.push(`${fw}:`);
    lines.push(`   ${note}`);
  }
  lines.push(``);
  lines.push(`EU AI Act basis: ${t.article || "n/a"} — ${t.citation}`);
  return lines.join("\n") + CITATION;
}

function renderTimeline() {
  const lines = ["EU AI ACT — ENFORCEMENT TIMELINE", ""];
  for (const e of TIMELINE) {
    lines.push(`${e.date} — ${e.wave} [${e.status}]`);
    lines.push(`   ${e.note}`);
  }
  return lines.join("\n") + CITATION;
}

function renderTier(tier) {
  const t = explainTier(tier);
  if (!t) return `Unknown tier "${tier}". Valid tiers: ${Object.keys(TIERS).join(", ")}.`;
  const lines = [`EU AI ACT — TIER: ${t.badge}`, ``, `Deadline: ${t.deadline}`, ``, `Obligations:`];
  for (const o of t.obligations) lines.push(`  • ${o}`);
  return lines.join("\n") + CITATION;
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  let text;
  switch (name) {
    case "classify_ai_system": text = renderFinding(args); break;
    case "eu_ai_act_timeline": text = renderTimeline(); break;
    case "explain_tier": text = renderTier(args.tier); break;
    case "framework_crosswalk": text = renderCrosswalk(args.tier); break;
    default:
      return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
  return { content: [{ type: "text", text }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("disclos-eu-ai-act MCP server running on stdio.");
