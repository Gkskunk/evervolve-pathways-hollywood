import assert from "node:assert/strict";
import test from "node:test";
import providers from "./data/hollywood_resources.json";
import type { ImmediateNeed } from "../shared/schema";
import { buildPlan } from "./planner";

function matches(need: ImmediateNeed) {
  const plan = buildPlan({
    alias: "Directory test",
    location: "Hollywood",
    immediateNeeds: [need],
    barriers: [],
  }, providers);
  return plan.resources.map(resource => resource.id);
}

test("food plans can include the pantry and shelter-only plans direct people to shelter navigation", () => {
  assert.ok(matches("food_now").includes("salvation-army-hollywood"));
  const shelter = matches("shelter_tonight");
  assert.ok(shelter.includes("lahsa"));
  for (const id of ["salvation-army-hollywood", "lodi-place", "hollywood-police", "la-circle-hollywood"]) {
    assert.ok(!shelter.includes(id), id);
  }
});
