import { nav as siteNav } from "@/content/site";
import assert from "node:assert/strict";
import { test } from "node:test";
import { works } from "@/content/site";
import {
  defaultVisibility,
  filterNav,
  filterWorks,
  mergeVisibility,
  pageShown,
  sanitizeVisibility,
  sectionShown,
  shown,
} from "@/lib/visibility-schema";

test("defaults sanitize unchanged", () => {
  const d = defaultVisibility();
  const { value, errors } = sanitizeVisibility(d);
  assert.deepEqual(errors, {});
  assert.deepEqual(value, d);
});

test("merge fails open on garbage and ignores unknown keys", () => {
  assert.deepEqual(mergeVisibility(null), defaultVisibility());
  assert.deepEqual(mergeVisibility("x"), defaultVisibility());
  const m = mergeVisibility({ pages: { studio: false, nope: false }, sections: "bad", works: { skyhaze: "no" } });
  assert.equal(m.pages.studio, false);
  assert.equal(m.pages.experiences, true);
  assert.equal(m.works.skyhaze, true);
  assert.ok(!("nope" in m.pages));
});

test("sanitize flags non-booleans by path", () => {
  const { errors } = sanitizeVisibility({ sections: { "home.works": "yes" }, items: { statusBadge: 1 } });
  assert.equal(errors["sections.home.works"], "Must be on or off.");
  assert.equal(errors["items.statusBadge"], "Must be on or off.");
});

test("shown / page / section rules", () => {
  assert.equal(shown(true, false), "show");
  assert.equal(shown(false, true), "tagged");
  assert.equal(shown(false, false), null);
  const v = defaultVisibility();
  v.pages.experiences = false;
  assert.equal(pageShown(v, "experiences", false), null);
  assert.equal(pageShown(v, "experiences", true), "tagged");
  assert.equal(sectionShown(v, "home.experiencesSpotlight", false), null);
  assert.equal(sectionShown(v, "home.studioCard", false), "show");
});

test("filterWorks hides for visitors, tags in preview, nulls links to hidden pages", () => {
  const v = defaultVisibility();
  v.works.skyhaze = false;
  const visitor = filterWorks(works, v, false);
  assert.ok(!visitor.some((w) => w.id === "skyhaze"));
  const admin = filterWorks(works, v, true);
  assert.equal(admin.find((w) => w.id === "skyhaze")?.hidden, true);
  v.pages.experiences = false;
  const internal = { ...works[0], id: "x", url: "/experiences" };
  v.works.x = true;
  assert.equal(filterWorks([internal], v, false)[0].url, null);
  assert.equal(filterWorks([internal], v, true)[0].url, "/experiences");
});

test("filterNav drops or tags items whose section or page is off", () => {
  const v = defaultVisibility();
  v.sections["home.works"] = false;
  v.pages.studio = false;
  const nav = [
    { label: "Studio", href: "/studio", page: "studio" as const },
    { label: "Works", href: "#works", section: "home.works" as const },
    { label: "Contact", href: "#contact", section: "home.contact" as const },
  ];
  assert.deepEqual(filterNav(nav, v, false).map((n) => n.label), ["Contact"]);
  const p = filterNav(nav, v, true);
  assert.equal(p.length, 3);
  assert.equal(p[0].hidden, true);
  assert.equal(p[2].hidden, undefined);
});

test("filterNav filters sub-menu items, and a hidden page takes its sub-menu with it", () => {
  const v = defaultVisibility();
  v.sections["experiences.merch"] = false;
  v.pages.studio = false;
  const out = filterNav(siteNav, v, false);
  assert.deepEqual(out.map((n) => n.label), ["Home", "Works", "Experiences", "About", "Founders", "FAQ", "Contact"]);
  assert.deepEqual(out[2].children?.map((n) => n.label), ["Cinema Fan Expo", "Meetups"]);
  assert.equal(filterNav(siteNav, v, true)[2].children?.[1].hidden, true);
});

test("Join lives on /studio; an old home.join switch carries over", () => {
  const d = defaultVisibility();
  assert.equal(d.sections["studio.join"], true);
  assert.ok(!("home.join" in d.sections));
  assert.equal(mergeVisibility({ sections: { "home.join": false } }).sections["studio.join"], false);
  assert.equal(mergeVisibility({ sections: { "home.join": false, "studio.join": true } }).sections["studio.join"], true);
  const join = siteNav.find((n) => n.page === "studio")?.children?.find((n) => n.label === "Join");
  assert.equal(join?.href, "/studio#join");
  assert.equal(join?.section, "studio.join");
});
