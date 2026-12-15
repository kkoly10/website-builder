import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getWebAppPricing } from "../pricing/web_app";
import type { WebAppPricingInput } from "../pricing/types";

const openBrief: WebAppPricingInput = {
  projectDescription: "A dashboard to help the team assign and track jobs.",
  targetUsers: "", userScale: "", stage: "", scopePreference: "", timeline: "",
  integrations: [], integrationNotes: "", compliance: [], budget: "", budgetFlexibility: "",
};

test("omitted inputs yield an indicative band without assuming an audience or compliance", () => {
  const recommendation = getWebAppPricing({ ...openBrief, compliance: ["none"] });
  assert.equal(recommendation.tierKey, "portal_dashboard_mvp");
  assert.match(recommendation.estimatorSummary, /Indicative/);
  assert(!recommendation.complexityFlags.includes("Compliance requirements"));
});

test("a SaaS entry point carries the product intent without answering the scope questions", () => {
  const recommendation = getWebAppPricing({ ...openBrief, projectIntent: "saas" });
  assert.equal(recommendation.tierKey, "saas_mvp");
  assert.match(recommendation.estimatorSummary, /Indicative/);
});

test("explicit full scope works with both the current and legacy intake values", () => {
  const selected = { ...openBrief, targetUsers: "internal-team", timeline: "1-3-months" };
  const current = getWebAppPricing({ ...selected, scopePreference: "full" });
  const legacy = getWebAppPricing({ ...selected, scopePreference: "full-scope" });
  assert.deepEqual(current, legacy);
  assert(current.reasons.some(({ label }) => label === "Full-scope build"));
  assert.match(current.estimatorSummary, /^Estimated investment/);
});
