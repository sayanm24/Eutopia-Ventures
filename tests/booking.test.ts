import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIcs } from "@/lib/ics";
import { parseBooking } from "@/lib/validate";

const good = {
  founder: "sayan",
  start: "2026-12-08T05:30:00.000Z",
  name: "Asha Rao",
  email: "Asha@Example.com",
  company: "",
  message: "We need a booking app for our clinic.",
  timeZone: "Europe/Berlin",
};

test("accepts a valid booking and normalises it", () => {
  const r = parseBooking(good);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.email, "asha@example.com");
    assert.equal(r.data.company, null);
    assert.equal(r.data.timeZone, "Europe/Berlin");
  }
});

test("rejects bad fields with messages", () => {
  const r = parseBooking({ ...good, founder: "someone", email: "nope", message: "hi", start: "tomorrow", timeZone: "Mars/Base" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(), ["email", "founder", "message", "start"]);
  const tz = parseBooking({ ...good, timeZone: "Mars/Base" });
  assert.equal(tz.ok && tz.data.timeZone, "Asia/Kolkata");
});

test("ics escapes text and uses UTC times", () => {
  const ics = buildIcs({ uid: "x", start: good.start, end: "2026-12-08T06:00:00.000Z", title: "Call, with; Sayan", description: "Line 1\nLine 2" });
  assert.match(ics, /DTSTART:20261208T053000Z/);
  assert.match(ics, /SUMMARY:Call\\, with\\; Sayan/);
  assert.match(ics, /DESCRIPTION:Line 1\\nLine 2/);
  assert.ok(ics.includes("\r\n"));
});
