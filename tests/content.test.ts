import assert from "node:assert/strict";
import { test } from "node:test";
import { applyEditable, defaultEditable, mergeSaved, sanitizeEditable } from "@/lib/content-schema";

test("defaults pass validation unchanged", () => {
  const d = defaultEditable();
  const { value, errors } = sanitizeEditable(d);
  assert.deepEqual(errors, {});
  assert.deepEqual(value, d);
});

test("rejects bad links, years and photo paths; drops empty rows", () => {
  const d = defaultEditable();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- deliberately bad input
  const input = structuredClone(d) as unknown as Record<string, any>;
  input.works.skyhaze.url = "javascript:alert(1)";
  input.works.skyhaze.year = "26";
  input.founders.sayan.photo = "/../.env.local";
  input.founders.sayan.socials.push({ label: "", href: "" }, { label: "X", href: "http://x.com" });
  input.faq.push({ q: "", a: "" });
  input.hero.headline = "   ";
  const { value, errors } = sanitizeEditable(input);
  assert.equal(errors["works.skyhaze.url"], "Use a full https:// link or a site path like /experiences.");
  assert.ok(errors["works.skyhaze.year"]);
  assert.ok(errors["founders.sayan.photo"]);
  assert.ok(errors[`founders.sayan.socials.${d.founders.sayan.socials.length + 1}.href`]);
  assert.equal(errors["hero.headline"], "Required.");
  assert.equal(value.faq.length, d.faq.length);
});

test("accepts real edits and hides TODO answers", () => {
  const input = defaultEditable();
  input.works["fandom-fest"].year = 2026;
  input.founders.debanjan.photo = "/founders/debanjan.jpg";
  input.faq.push({ q: "New?", a: "TODO later" });
  const { value, errors } = sanitizeEditable(input);
  assert.deepEqual(errors, {});
  const site = applyEditable(value);
  assert.equal(site.works.find((w) => w.id === "fandom-fest")?.year, 2026);
  assert.equal(site.works[0].visual.from, "#0E1A3A"); // non-editable fields kept
  assert.equal(site.faq.at(-1)?.todo, true);
});

test("old or partial saved data falls back to defaults per field", () => {
  const merged = mergeSaved({ status: "Booked until March", works: { skyhaze: { year: 2025 } }, unknown: 1 });
  const d = defaultEditable();
  assert.equal(merged.status, "Booked until March");
  assert.equal(merged.works.skyhaze.year, 2025);
  assert.equal(merged.works.skyhaze.name, d.works.skyhaze.name);
  assert.deepEqual(merged.faq, d.faq);
  assert.deepEqual(mergeSaved(undefined), d);
});

test("experiences: required fields, internal work links, partial saved blocks", () => {
  const input = defaultEditable();
  input.experiences.merch.title = " ";
  input.works.skyhaze.url = "/experiences";
  input.works["fandom-fest"].url = "//evil.example";
  const { value, errors } = sanitizeEditable(input);
  assert.equal(errors["experiences.merch.title"], "Required.");
  assert.equal(errors["works.skyhaze.url"], undefined);
  assert.ok(errors["works.fandom-fest.url"]);
  assert.equal(value.works.skyhaze.url, "/experiences");

  const d = defaultEditable();
  const merged = mergeSaved({ experiences: { headline: "New headline", meetups: { body: "Edited." } } });
  assert.equal(merged.experiences.headline, "New headline");
  assert.equal(merged.experiences.meetups.body, "Edited.");
  assert.equal(merged.experiences.meetups.title, d.experiences.meetups.title);
  assert.deepEqual(merged.experiences.spotlight, d.experiences.spotlight);
  assert.deepEqual(mergeSaved({ hero: d.hero }).experiences, d.experiences); // old docs without the block
});

test("new text blocks: defaults, old saved docs, edits reach the site, labels", () => {
  const d = defaultEditable();
  const old = mergeSaved({ hero: d.hero, founders: { sayan: { bio: "Hi" } } }); // saved before whyUs/process/join/nav existed
  assert.deepEqual(old.sections, d.sections);
  assert.deepEqual(old.process, d.process);
  assert.deepEqual(old.nav, d.nav);
  assert.equal(old.founders.sayan.bio, "Hi");
  assert.equal(old.founders.sayan.role, d.founders.sayan.role);

  const input = defaultEditable();
  input.founders.debanjan.role = "Founder";
  input.founders.debanjan.bio = "Writes the stories.";
  input.nav["experiences-screenings"] = "Cinema Fan Expo!";
  input.process.product.steps[0].points.push("Extra point");
  input.whyUsItems[0].title = "Changed";
  input.join.headline = "Come build with us";
  const { value, errors } = sanitizeEditable(input);
  assert.deepEqual(errors, {});
  const site = applyEditable(mergeSaved(value));
  assert.equal(site.founders[0].role, "Founder");
  assert.equal(site.founders[0].bio, "Writes the stories.");
  assert.equal(site.process[0].steps[0].points.at(-1), "Extra point");
  assert.equal(site.process[0].steps[0].start, 1); // weeks stay in code
  assert.equal(site.whyUs[0].title, "Changed");
  assert.equal(site.join.headline, "Come build with us");
  assert.equal(site.nav["experiences-screenings"], "Cinema Fan Expo!");
  assert.equal(site.founders[0].socials.some((s) => /instagram/i.test(s.href)), false);

  const bad = defaultEditable();
  bad.nav.faq = " ";
  bad.process.ai.steps[1].name = "";
  assert.equal(sanitizeEditable(bad).errors["nav.faq"], "Required.");
  assert.equal(sanitizeEditable(bad).errors["process.ai.steps.1.name"], "Required.");
});

test("announcement: defaults, old docs, mode and limits", () => {
  const d = defaultEditable();
  assert.equal(d.announcement.mode, "popup");
  assert.deepEqual(mergeSaved({ hero: d.hero }).announcement, d.announcement); // saved before announcements existed
  assert.equal(mergeSaved({ announcement: { mode: "banner" } }).announcement.mode, "banner");
  assert.equal(mergeSaved({ announcement: { mode: "loud" } }).announcement.mode, "popup");

  const input = defaultEditable();
  input.announcement.mode = "off";
  input.announcement.headline = "Partner with us";
  const { value, errors } = sanitizeEditable(input);
  assert.deepEqual(errors, {});
  assert.equal(applyEditable(value).announcement.mode, "off");
  assert.equal(applyEditable(value).announcement.headline, "Partner with us");

  const bad = defaultEditable() as unknown as { announcement: Record<string, unknown> };
  bad.announcement.mode = "loud";
  bad.announcement.body = "x".repeat(400);
  bad.announcement.bookLabel = "";
  const r = sanitizeEditable(bad);
  assert.ok(r.errors["announcement.mode"]);
  assert.ok(r.errors["announcement.body"]);
  assert.equal(r.errors["announcement.bookLabel"], "Required.");
});

test("Join moved to /studio: an old saved menu label carries over", () => {
  assert.ok("studio-join" in defaultEditable().nav);
  assert.equal(mergeSaved({ nav: { join: "Work with us" } }).nav["studio-join"], "Work with us");
  assert.equal(mergeSaved({ nav: { join: "Old", "studio-join": "New" } }).nav["studio-join"], "New");
});
