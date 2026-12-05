import assert from "node:assert/strict";
import test from "node:test";
import { formatRiskExposure, formatRiskQuantity, formatRiskPercent } from "./riskFormatters.js";

test("unavailable forecast values stay distinct from calculated zeroes", () => {
  assert.equal(formatRiskQuantity(null, "kg"), "Unavailable");
  assert.equal(formatRiskQuantity("0.000000", "kg"), "0 kg");
  assert.equal(formatRiskExposure(null), "Unavailable");
  assert.equal(formatRiskExposure("0.000000"), "₹0.00");
});

test("snapshot estimates keep display precision and preserve large INR amounts", () => {
  assert.equal(formatRiskQuantity("4.123456", "kg"), "4.123456 kg");
  assert.equal(formatRiskExposure("9007199254740993.51"), "₹9,00,71,99,25,47,40,993.51");
});

test("risk percentage preserves nonzero estimates and band boundaries", () => {
  assert.equal(formatRiskPercent("0.000014"), "0.000014%");
  assert.equal(formatRiskPercent("20.000001"), "20.000001%");
  assert.equal(formatRiskPercent("80.000001"), "80.000001%");
});
