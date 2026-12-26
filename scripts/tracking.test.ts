/** Run with node --import tsx --test scripts/tracking.test.ts. No network calls. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCalAttribution, captureFirstTouchIfNeeded, getTrackingContext, resetTrackingIdentity } from "../lib/tracking";
import { submitForm } from "../lib/web-form";

const base = "https://bellostas.studio";
function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}
function visit(path: string, referrer = "") {
  Object.assign(globalThis, {
    window: { location: new URL(path, base), localStorage: storage(), sessionStorage: storage() },
    document: { referrer, title: "Test" },
  });
  resetTrackingIdentity();
  captureFirstTouchIfNeeded();
}
function navigate(path: string) {
  window.location.href = base + path;
  captureFirstTouchIfNeeded();
}

test("Direct entry stays distinct from the contact and booking pages", async (t) => {
  visit("/diseno-web-huesca?email=private#casos");
  navigate("/contacto");
  let posted: Record<string, string> = {};
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "/api/contact");
    posted = JSON.parse(String(init.body));
    return Response.json({ ok: true, id: "local" });
  });
  const result = await submitForm({ form_id: "test", form_type: "contact", locale: "es", consent_marketing: false });
  assert.equal(result.ok, true);
  assert.equal(posted.landing_url, base + "/diseno-web-huesca");
  assert.equal(posted.page_url, base + "/contacto");
  navigate("/intro");
  const cal = buildCalAttribution();
  for (const key of ["visitor_id", "session_id", "landing_url"]) assert.equal(cal[key], posted[key]);
  assert.equal(cal.utm_source, undefined);
});

test("Campaigns do not inherit old click IDs, and expire after inactivity", () => {
  visit("/diseno-web-zaragoza?utm_source=google&gclid=old", "https://google.com/search?q=private");
  navigate("/intro");
  assert.equal(buildCalAttribution().referrer, "https://google.com");
  assert.equal(buildCalAttribution().gclid, "old");
  navigate("/diseno-web-teruel?utm_source=newsletter");
  navigate("/contacto");
  const current = getTrackingContext();
  assert.deepEqual(current.utm, { utm_source: "newsletter" });
  assert.deepEqual(current.click_ids, {});
  assert.equal(current.first_touch?.utm_source, "google");
  window.localStorage.setItem("bp_session_last_seen", String(Date.now() - 31 * 60000));
  Object.assign(document, { referrer: "" });
  navigate("/blog");
  const next = buildCalAttribution();
  assert.notEqual(next.session_id, current.session_id);
  assert.equal(next.utm_source, undefined);
  assert.equal(next.landing_url, base + "/blog");
});

test("Private proposal links never reach calendar metadata", () => {
  visit("/en/propuestas/private-token");
  navigate("/intro");
  assert.equal(buildCalAttribution().landing_url, undefined);
  assert.equal(getTrackingContext().first_touch, null);
});

test("Internal referrals and reset do not leak earlier campaigns", () => {
  visit("/blog?utm_source=partner", base + "/precios");
  assert.equal(buildCalAttribution().referrer, undefined);
  resetTrackingIdentity();
  navigate("/intro");
  assert.equal(buildCalAttribution().utm_source, undefined);
});

test("Storage denied keeps attribution during navigation in this document", () => {
  visit("/blog");
  const deny = () => { throw new Error("disabled"); };
  const denied = { getItem: deny, setItem: deny, removeItem: deny };
  Object.assign(window, { localStorage: denied, sessionStorage: denied });
  resetTrackingIdentity();
  navigate("/diseno-web-huesca?utm_medium=referral");
  navigate("/intro");
  assert.equal(buildCalAttribution().utm_medium, "referral");
  assert.equal(buildCalAttribution().landing_url, base + "/diseno-web-huesca");
});

test("Local form → Next proxy → simulated CRM and Cal share the same entry", async (t) => {
  const { calMetadata } = await import("../lib/tracking");
  const original = { base: process.env.CRM_BASE_URL, key: process.env.WEB_WEBHOOK_SECRET };
  const crm = "https://crm.invalid";
  process.env.CRM_BASE_URL = crm;
  process.env.WEB_WEBHOOK_SECRET = "test-only";
  t.after(() => {
    if (original.base === undefined) delete process.env.CRM_BASE_URL;
    else process.env.CRM_BASE_URL = original.base;
    if (original.key === undefined) delete process.env.WEB_WEBHOOK_SECRET;
    else process.env.WEB_WEBHOOK_SECRET = original.key;
  });
  const { POST } = await import("../app/api/contact/route");
  const calls: string[] = [];
  let body: Record<string, string> = {};
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push(url);
    if (url === "/api/contact") return POST(new Request(base + url, init));
    assert.equal(url, crm + "/api/webhooks/web/form");
    body = JSON.parse(String(init.body));
    return Response.json({ ok: true, id: "local-only" });
  });
  visit("/diseno-web-huesca?utm_source=google&utm_medium=organic&utm_campaign=perfil_huesca&extra=omit");
  navigate("/contacto");
  const result = await submitForm({ form_id: "contact_main", form_type: "contact", service_interest: "web_design",
    message: "Prueba interna", locale: "es", consent_marketing: false });
  assert.equal(result.ok, true);
  assert.deepEqual(calls, ["/api/contact", crm + "/api/webhooks/web/form"]);
  assert.equal(body.landing_url, base + "/diseno-web-huesca");
  assert.equal(body.page_url, base + "/contacto");
  assert.equal(body.utm_campaign, "perfil_huesca");
  assert.equal(body.service_interest, "web_design");
  navigate("/intro");
  const cal = calMetadata(buildCalAttribution(), "Web en Huesca");
  for (const field of ["visitor_id", "session_id", "utm_campaign", "utm_source", "utm_medium", "landing_url"]) {
    assert.equal(cal[`metadata[${field}]`], body[field]);
  }
  assert.equal(cal["metadata[interes]"], "Web en Huesca");
  assert.ok(!JSON.stringify(cal).includes("omit"));
});

test("Purchase and download codes stay out of Cal attribution", () => {
  for (const path of ["/descargar/compra/privado/archivo", "/en/compra/privado", "/tienda/gracias?order=privado"]) {
    visit(path);
    navigate("/intro");
    assert.ok(!JSON.stringify(buildCalAttribution()).includes("privado"));
  }
});
