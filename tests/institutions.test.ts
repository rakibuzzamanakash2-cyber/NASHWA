import { test } from "node:test";
import assert from "node:assert/strict";
import { INSTITUTIONS, INSTITUTION_TYPES } from "../src/database/institutions";

test("every institution has a unique id and name, and a known type", () => {
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const inst of INSTITUTIONS) {
    assert.ok(inst.uid && inst.name && inst.city && inst.shortName, `incomplete line: ${JSON.stringify(inst)}`);
    assert.ok(INSTITUTION_TYPES.includes(inst.type), `unknown type for ${inst.name}`);
    assert.ok(!ids.has(inst.uid), `id used twice: ${inst.uid}`);
    assert.ok(!names.has(inst.name.toLowerCase()), `name listed twice: ${inst.name}`);
    ids.add(inst.uid);
    names.add(inst.name.toLowerCase());
  }
});

test("the first seven universities keep the ids shops already use", () => {
  const byId = new Map(INSTITUTIONS.map((inst) => [inst.uid, inst.name]));
  for (const id of ["nsu", "brac", "iub", "uiu", "aiub", "du", "buet"]) assert.ok(byId.has(id), id);
});
