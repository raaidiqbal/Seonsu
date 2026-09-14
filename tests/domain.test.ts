import assert from "node:assert/strict";
import test from "node:test";
import { canAdvance, evaluateResponse, recoveryScore } from "../lib/domain.ts";

test("safety engine stops on high pain", () => assert.equal(evaluateResponse({ pain: 7, swelling: "less", confidence: 8 }).level, "stop"));
test("safety engine stops on increased swelling", () => assert.equal(evaluateResponse({ pain: 2, swelling: "more", confidence: 8 }).level, "stop"));
test("safety engine holds on moderate pain", () => assert.equal(evaluateResponse({ pain: 4, swelling: "less", confidence: 8 }).level, "caution"));
test("progression requires every gate and acceptable response", () => {
  assert.equal(canAdvance([true, true, true], { pain: 3, swelling: "less", confidence: 7 }), true);
  assert.equal(canAdvance([true, false, true], { pain: 2, swelling: "less", confidence: 9 }), false);
});
test("recovery score stays bounded", () => {
  assert.equal(recoveryScore([{ pain: 10, swelling: "more", confidence: 0 }]), 8);
  assert.equal(recoveryScore([{ pain: 0, swelling: "less", confidence: 10 }]), 100);
});
