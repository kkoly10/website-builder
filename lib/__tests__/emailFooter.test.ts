import { test } from "node:test";
import assert from "node:assert/strict";
import { emailWrap, mailingAddressLine } from "../emailHelpers";

function env(values: Record<string, string>): NodeJS.ProcessEnv {
  return values as NodeJS.ProcessEnv;
}

function withAddress<T>(value: string | undefined, fn: () => T): T {
  const previous = process.env.MAILING_ADDRESS_LINE;
  if (value === undefined) delete process.env.MAILING_ADDRESS_LINE;
  else process.env.MAILING_ADDRESS_LINE = value;
  try {
    return fn();
  } finally {
    if (previous === undefined) delete process.env.MAILING_ADDRESS_LINE;
    else process.env.MAILING_ADDRESS_LINE = previous;
  }
}

test("mailingAddressLine: empty when unset or blank", () => {
  assert.equal(mailingAddressLine(env({})), "");
  assert.equal(mailingAddressLine(env({ MAILING_ADDRESS_LINE: "   " })), "");
  assert.equal(
    mailingAddressLine(env({ MAILING_ADDRESS_LINE: " CrecyStudio · 1 Main St " })),
    "CrecyStudio · 1 Main St",
  );
});

test("emailWrap: no address set leaves the footer line out, with no placeholder", () => {
  const html = withAddress(undefined, () => emailWrap("<p>Hello</p>"));
  assert.match(html, /card-footer/);
  assert.doesNotMatch(html, /MAILING_ADDRESS_LINE/);
  assert.doesNotMatch(html, /mailing address/i);
  assert.equal((html.match(/class="footer-text"/g) ?? []).length, 1);
});

test("emailWrap: a set address renders in the footer, escaped", () => {
  const html = withAddress("CrecyStudio · 1 <Main> St", () => emailWrap("<p>Hello</p>"));
  assert.match(html, /CrecyStudio · 1 &lt;Main&gt; St/);
  assert.equal((html.match(/class="footer-text"/g) ?? []).length, 2);
});
