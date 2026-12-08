import assert from "node:assert/strict";
import { test } from "node:test";
import { cardMorse } from "@/content/site";
import { parseJoin } from "@/lib/validate";

const good = { name: "Asha Sen", email: "Asha@Example.com", role: "Video", link: "asha.dev/work", message: "I edit trailers and want to help." };

test("parseJoin accepts a good form and completes the link", () => {
  const r = parseJoin(good);
  assert.ok(r.ok);
  assert.equal(r.data.email, "asha@example.com");
  assert.equal(r.data.link, "https://asha.dev/work");
});

test("parseJoin rejects missing fields and non-web links", () => {
  const r = parseJoin({ link: "javascript:alert(1)" });
  assert.ok(!r.ok);
  assert.deepEqual(Object.keys(r.errors).sort(), ["email", "link", "message", "name", "role"]);
});

test("card Morse is ten five-mark digits or empty", () => {
  for (const code of Object.values(cardMorse)) assert.match(code, /^$|^[.-]{5}( [.-]{5}){9}$/);
});
