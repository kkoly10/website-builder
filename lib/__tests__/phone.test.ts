import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../phone";

test("normalizePhone keeps common US and international formats", () => {
  assert.equal(normalizePhone("(571) 555-0123"), "(571) 555-0123");
  assert.equal(normalizePhone("+1 571 555 0123"), "+1 571 555 0123");
  assert.equal(normalizePhone("571.555.0123"), "571.555.0123");
  assert.equal(normalizePhone("+33 6 12 34 56 78"), "+33 6 12 34 56 78");
  assert.equal(normalizePhone("  571   555 0123 "), "571 555 0123");
});

test("normalizePhone rejects text, too few or too many digits", () => {
  assert.equal(normalizePhone(""), null);
  assert.equal(normalizePhone("call me"), null);
  assert.equal(normalizePhone("555-01"), null);
  assert.equal(normalizePhone("1234567890123456"), null);
  assert.equal(normalizePhone("571-555-0123 ext 4"), null);
  assert.equal(normalizePhone("571+555+0123"), null);
  assert.equal(normalizePhone("<script>5715550123"), null);
});
