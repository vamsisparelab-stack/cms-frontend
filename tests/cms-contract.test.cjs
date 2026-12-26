/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test harness. */
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const bundled = require("../src/data/landing.json");
const cache = {};
function load(name) {
  if (cache[name]) return cache[name];
  const filename = path.join(root, "src/lib/cms", name + ".ts");
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const compiledModule = { exports: {} };
  new Function("require", "module", "exports", source)(
    (id) =>
      id === "@/data/landing.json"
        ? bundled
        : id.startsWith("./")
          ? load(id.slice(2))
          : require(id),
    compiledModule,
    compiledModule.exports,
  );
  return (cache[name] = compiledModule.exports);
}
const { validate, setAt, safeUrl } = load("validation");
const { cms, ApiError, cmsOrigin } = load("client");
const originalFetch = global.fetch;
const originalOrigin = process.env.NEXT_PUBLIC_CMS_URL;
process.env.NEXT_PUBLIC_CMS_URL = "http://localhost:4000";
after(() => {
  global.fetch = originalFetch;
  if (originalOrigin === undefined) delete process.env.NEXT_PUBLIC_CMS_URL;
  else process.env.NEXT_PUBLIC_CMS_URL = originalOrigin;
});
function content() {
  return {
    schemaVersion: 1,
    seo: { ...bundled.site.metadata },
    landing: structuredClone(bundled),
    sections: [],
  };
}
function respond(body, status = 200, headers = {}) {
  global.fetch = async () =>
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...headers },
    });
}
test("bundled document satisfies client contract", () =>
  assert.deepEqual(validate(content()), []));
test("field updates preserve original, unrelated data and generic sections", () => {
  const c = content();
  c.sections = [
    {
      id: "kept",
      type: "hero",
      visible: true,
      content: { heading: "Keep this" },
    },
  ];
  const next = setAt(c, ["landing", "hero", "title"], "Updated");
  assert.notEqual(next, c);
  assert.equal(c.landing.hero.title, bundled.hero.title);
  assert.equal(next.landing.hero.title, "Updated");
  assert.deepEqual(next.sections, c.sections);
  assert.deepEqual(next.landing.products, c.landing.products);
});
test("product part numbers must be nonblank and unique", () => {
  const c = content();
  c.landing.products.products[1].part =
    " " + c.landing.products.products[0].part + " ";
  assert(
    validate(c).some((i) => i.path === "landing.products.products.1.part"),
  );
});
test("unsafe image and navigation URLs are rejected", () => {
  for (const url of [
    "javascript:alert(1)",
    "//evil.example/a",
    "https://user:pass@example.com/a",
    "https://example.com/a b",
    "http://example.com/a",
    "/a\\b",
  ])
    assert.equal(safeUrl(url, true), false, url);
  for (const url of ["/products/a.webp", "https://example.com/a.webp"])
    assert.equal(safeUrl(url, true), true, url);
  assert.equal(safeUrl("#featured"), true);
  assert.equal(safeUrl("mailto:hello@example.com"), true);
});
test("layout rejects empty, duplicate and arbitrary sections", () => {
  for (const sections of [[], ["hero", "hero"], ["made-up"]]) {
    const c = content();
    c.landing.layout.sections = sections;
    assert(validate(c).some((i) => i.path === "landing.layout.sections"));
  }
});
test("unsupported icons and invalid quantities identify field paths", () => {
  const c = content();
  c.landing.categories.categories[0].icon = "arbitrary";
  c.landing.telemetry.requestedParts[0].quantity = 0;
  const errors = validate(c);
  assert(errors.some((i) => i.path === "landing.categories.categories.0.icon"));
  assert(
    errors.some(
      (i) => i.path === "landing.telemetry.requestedParts.0.quantity",
    ),
  );
});
test("SEO, text and serialized byte limits are enforced", () => {
  const c = content();
  c.seo.title = "x".repeat(201);
  c.landing.hero.description = "<script>";
  c.sections = [{ data: "x".repeat(513 * 1024) }];
  const errors = validate(c);
  assert(errors.some((i) => i.path === "seo.title"));
  assert(errors.some((i) => i.path === "landing.hero.description"));
  assert(errors.some((i) => i.path === ""));
});
test("login uses the first-party cookie proxy", async () => {
  global.fetch = async (url, options) => {
    assert.equal(url, "/api/v1/auth/login");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers.Authorization, undefined);
    assert.deepEqual(JSON.parse(options.body), {
      email: "editor@example.com",
      password: "example",
    });
    return new Response(
      JSON.stringify({
        data: { accessToken: "test", tokenType: "Bearer", expiresIn: 3600 },
      }),
    );
  };
  assert.equal(
    (await cms.login("editor@example.com", "example")).accessToken,
    "test",
  );
});
test("draft read retains the exact quoted ETag", async () => {
  respond(
    { data: { id: "id", revision: 7, content: content(), savedAt: "date" } },
    200,
    { ETag: '"draft-7"' },
  );
  const result = await cms.draft("test", "id");
  assert.equal(result.etag, '"draft-7"');
  assert.equal(result.draft.revision, 7);
});
test("missing draft ETag fails instead of allowing unsafe saves", async () => {
  respond({ data: { id: "id", revision: 1, content: content() } });
  await assert.rejects(
    cms.draft("test", "id"),
    (e) => e instanceof ApiError && /ETag/.test(e.message),
  );
});
test("save sends full content directly and uses the original If-Match", async () => {
  const c = content();
  global.fetch = async (url, options) => {
    assert.equal(options.method, "PUT");
    assert.equal(options.headers.Authorization, "Bearer test");
    assert.equal(options.headers["If-Match"], '"draft-7"');
    assert.deepEqual(JSON.parse(options.body), c);
    assert.equal(JSON.parse(options.body).data, undefined);
    return new Response(
      JSON.stringify({ data: { id: "id", revision: 8, content: c } }),
      { headers: { ETag: '"draft-8"' } },
    );
  };
  assert.equal(
    (await cms.save("test", "id", c, '"draft-7"')).etag,
    '"draft-8"',
  );
});
test("publish sends saved revision without draft content", async () => {
  global.fetch = async (url, options) => {
    assert.deepEqual(JSON.parse(options.body), { expectedRevision: 8 });
    return new Response(
      JSON.stringify({
        data: { id: "id", version: 3, publishedVersionId: "version" },
      }),
    );
  };
  assert.equal((await cms.publish("test", "id", 8)).version, 3);
});
test("logout supports an empty 204 response", async () => {
  global.fetch = async (url, options) => {
    assert.equal(options.body, undefined);
    assert.equal(options.method, "POST");
    return new Response(null, { status: 204 });
  };
  await cms.logout("test");
});
test("validation errors retain status, field details and request id", async () => {
  respond(
    {
      error: {
        message: "Invalid request",
        details: [{ path: "seo.title", message: "Too long" }],
      },
      requestId: "request-id",
    },
    422,
  );
  await assert.rejects(
    cms.save("test", "id", content(), '"draft-1"'),
    (e) =>
      e.status === 422 &&
      e.details[0].path === "seo.title" &&
      e.requestId === "request-id",
  );
});
test("stale draft response is surfaced as 412 without retry", async () => {
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({ error: { message: "Conflict" } }), {
      status: 412,
    });
  };
  await assert.rejects(
    cms.save("test", "id", content(), '"draft-1"'),
    (e) => e.status === 412,
  );
  assert.equal(calls, 1);
});
test("plain-text throttling and network errors produce readable errors", async () => {
  global.fetch = async () => new Response("Too many requests", { status: 429 });
  await assert.rejects(
    cms.login("e", "p"),
    (e) => e.status === 429 && /15 minutes/.test(e.message),
  );
  global.fetch = async () => {
    throw new Error("offline");
  };
  await assert.rejects(
    cms.home("test"),
    (e) => e.status === 0 && /Cannot reach/.test(e.message),
  );
});
test("origin config rejects API paths and embedded credentials", () => {
  for (const value of [
    "http://localhost:4000/api/v1",
    "https://user:pass@example.com",
  ]) {
    process.env.NEXT_PUBLIC_CMS_URL = value;
    assert.throws(cmsOrigin);
  }
  process.env.NEXT_PUBLIC_CMS_URL = "http://localhost:4000";
  assert.equal(cmsOrigin(), "http://localhost:4000");
});

test("health reads the unwrapped anonymous response", async () => {
  global.fetch = async (url, options) => {
    assert.equal(url, "http://localhost:4000/api/v1/health");
    assert.equal(options.headers.Authorization, undefined);
    return new Response(
      JSON.stringify({
        message: "Hello, Guest!",
        status: "ok",
        cpu: { usagePercent: 12, status: "normal" },
        uptimeSeconds: { process: 20, system: 200 },
      }),
    );
  };
  assert.equal((await cms.health()).cpu.status, "normal");
});
test("public publication fetch is anonymous and retains metadata and ETag", async () => {
  global.fetch = async (url, options) => {
    assert.equal(url, "http://localhost:4000/api/v1/public/pages/home");
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.credentials, "omit");
    return new Response(
      JSON.stringify({
        data: {
          slug: "home",
          version: 2,
          landing: bundled,
          seo: bundled.site.metadata,
        },
        meta: { publishedAt: "2026-12-15T08:00:00Z" },
      }),
      { headers: { ETag: '"published-test"' } },
    );
  };
  const result = await cms.publicHome();
  assert.equal(result.snapshot.data.version, 2);
  assert.equal(result.etag, '"published-test"');
});
test("public 304 reuses the supplied publication without parsing an empty body", async () => {
  const previous = {
    snapshot: {
      data: {
        slug: "home",
        version: 2,
        landing: bundled,
        seo: bundled.site.metadata,
      },
      meta: { publishedAt: "date" },
    },
    etag: '"published-test"',
  };
  global.fetch = async (url, options) => {
    assert.equal(options.headers["If-None-Match"], previous.etag);
    return new Response(null, { status: 304 });
  };
  assert.equal(await cms.publicHome(previous), previous);
});
test("no publication surfaces 404 without replacing the private draft", async () => {
  respond({ error: { message: "Resource not found" } }, 404);
  await assert.rejects(
    cms.publicHome(),
    (e) => e instanceof ApiError && e.status === 404,
  );
});
test("deployed login uses the first-party proxy and normalizes email", async () => {
  process.env.NEXT_PUBLIC_CMS_URL = "https://cms-backend-89u2.onrender.com";
  try {
    global.fetch = async (url, options) => {
      assert.equal(
        url,
        "/api/v1/auth/login",
      );
      assert.deepEqual(JSON.parse(options.body), {
        email: "editor@example.com",
        password: "test-password",
      });
      return new Response(
        JSON.stringify({
          data: {
            accessToken: "test-session",
            tokenType: "Bearer",
            expiresIn: 3600,
          },
        }),
      );
    };
    assert.equal(
      (await cms.login(" Editor@Example.com ", "test-password")).expiresIn,
      3600,
    );
  } finally {
    process.env.NEXT_PUBLIC_CMS_URL = "http://localhost:4000";
  }
});
test("malformed successful login responses cannot authorize the editor", async () => {
  respond({ data: { accessToken: "", tokenType: "Bearer", expiresIn: 3600 } });
  await assert.rejects(
    cms.login("editor@example.com", "test"),
    (e) => e instanceof ApiError && /invalid login session/.test(e.message),
  );
});

test("parallel 401s share one refresh and retry once", async () => {
  const { authorized } = load("session");
  let rotations = 0;
  global.fetch = async (url, options) => {
    assert.equal(url, "/api/v1/auth/refresh");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers.Authorization, undefined);
    rotations++;
    return Response.json({ data: { accessToken: "new", expiresIn: 900, tokenType: "Bearer" } });
  };
  const run = () => authorized("old", (value) => assert.equal(value, "new"), async (value) => {
    if (value === "old") throw new ApiError(401, "expired");
    return value;
  });
  assert.deepEqual(await Promise.all([run(), run()]), ["new", "new"]);
  assert.equal(rotations, 1);
  await assert.rejects(authorized("old", () => {}, async () => {
    throw new ApiError(401, "denied");
  }), { status: 401 });
  assert.equal(rotations, 2);
});
test("missing refresh route is identified as an authentication error", async () => {
  respond({ error: { message: "Route not found" } }, 404);
  await assert.rejects(cms.refresh(), (error) =>
    error.status === 404 && error.authEndpoint && /authentication endpoint/.test(error.message)
  );
});

test("logo accepts site paths, HTTPS and clearing", () => {
  const draft = content();
  for (const url of ["/logo.png", "https://example.com/logo.svg", ""]) {
    draft.landing.logoUrl = url;
    assert.deepEqual(validate(draft), []);
  }
  draft.landing.logoUrl = "//example.com/logo";
  assert(validate(draft).some(issue => issue.path === "landing.logoUrl"));
});

test("vehicle selection accepts only installed preset names in the schema", () => {
  const draft = content();
  for (const id of ["default", "audi", "mercedes-benz", "mg"]) {
    draft.landing.vehicleModel = id;
    assert.deepEqual(validate(draft), []);
  }
  draft.landing.vehicleModel = "/models/unknown.glb";
  assert.ok(validate(draft).some(issue => issue.path === "landing.vehicleModel"));
});

test("startup allows manual login without a session or refresh route", async () => {
  const { restoreSession } = load("session");
  for (const status of [401, 404]) {
    respond({}, status);
    assert.equal(await restoreSession(), null);
  }
  respond({}, 503);
  await assert.rejects(restoreSession(), { status: 503 });
  respond({}, 404);
  await assert.rejects(cms.login("admin@example.com", "test"), { status: 404 });
});

test("expired access requires sign-in if refresh is unavailable, without replaying writes", async () => {
  const { authorized } = load("session");
  respond({}, 404);
  let calls = 0;
  const expired = new ApiError(401, "Expired");
  await assert.rejects(
    authorized("old", assert.fail, async () => {
      calls++;
      throw expired;
    }),
    (error) => error === expired,
  );
  assert.equal(calls, 1);
});

const { searchDashboard } = load("search");
test("dashboard search follows nested edits and hidden sections", () => {
  const draft = content();
  draft.landing.layout.sections = ["hero"];
  draft.landing.products.products[1].title = "Aurora brake pads";
  const search = query => searchDashboard(draft, query, false);
  assert.equal(search(" PRODUCTS ")[0].context, "Hidden section");
  assert.equal(search("aurora price")[0].id, "field-landing-products-products-1-price");
  assert.equal(search("seo title")[0].id, "field-seo-title");
  assert.equal(search("logo")[0].id, "field-landing-logoUrl");
  assert.equal(search("navigation style")[0].id, "navigation-style");
  assert.equal(search("hero font size")[0].id, "style-fontSize");
  assert.equal(search("product image fit")[0].id, "style-fit");
  assert.equal(search("preview width")[0].area, "preview");
  assert.equal(search("logout")[0].area, "toolbar");
  assert.deepEqual(searchDashboard(draft, "check publication", true), []);
  assert.deepEqual(search("   "), []);
  assert.deepEqual(search("xyzzy-no-match"), []);
});

test("uploaded logos and product images preserve WebP data and enforce logo bounds", () => {
  const draft = content();
  const photo = "data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=";
  draft.landing.products.products[0].image = photo;
  draft.landing.logoUrl = photo;
  draft.landing.logoHeight = 48;
  assert.deepEqual(validate(draft), []);
  draft.landing.logoHeight = 49;
  assert(validate(draft).length > 0);
  draft.landing.logoHeight = 20;
  draft.landing.logoUrl = "data:image/svg+xml;base64,AAAA";
  assert(validate(draft).length > 0);
});
