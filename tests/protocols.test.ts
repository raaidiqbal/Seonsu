import assert from "node:assert/strict";
import test from "node:test";
import { getProtocol, PROTOCOLS, SPORTS, SOURCES } from "../lib/jeremy-protocols.ts";

test("seven draft protocols resolve deterministically for each of nine sports", () => {
  assert.equal(Object.keys(PROTOCOLS).length, 7);
  assert.equal(SPORTS.length, 9);
  for (const id of Object.keys(PROTOCOLS)) {
    for (const sport of SPORTS) {
      const protocol = getProtocol(id, sport, "2.0");
      assert.ok(protocol);
      assert.equal(protocol.reviewStatus, "draft");
      assert.deepEqual(protocol, getProtocol(id, sport, "2.0"));
      assert.ok(protocol.sources.every(source => SOURCES[source]));
      const exercises = protocol.phases.flatMap(phase => phase.exercises);
      assert.equal(new Set(exercises.map(exercise => exercise.id)).size, exercises.length);
      assert.ok(exercises.every(exercise => !exercise.name.startsWith("Sport bridge drill")));
    }
  }
});

test("legacy assignments retain their original version, phase and exercise IDs", () => {
  const legacy = getProtocol("lateral-ankle-v1", "Basketball", "1.0");
  assert.equal(legacy?.version, "1.0");
  assert.equal(legacy?.phases[1].id, "rebuild");
  assert.equal(legacy?.phases[1].exercises[0].id, "mobility");
  assert.equal(getProtocol("lateral-ankle-v1", "Basketball", "2.0"), null);
  assert.equal(getProtocol("anklesprain", "Basketball", "99"), null);
});
