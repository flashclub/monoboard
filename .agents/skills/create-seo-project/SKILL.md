---
name: create-seo-project
description: Create a keyword-focused, SEO-friendly Next.js SaaS project from MonoBoard's templates/nextjs scaffold. Use when the user provides a primary keyword and asks to generate, scaffold, build, or launch a new SEO project, keyword site, SaaS landing page, or search-optimized app in this repository.
---

# Create SEO Project

Turn one primary keyword into a runnable SaaS project under `apps/<slug>` without changing the reusable template.

## Interpret the input

1. Require one primary keyword.
2. Accept optional title, audience, language, domain, product angle, and secondary keywords when supplied.
3. Infer the content language from the keyword or user request. Preserve the natural keyword wording in visible copy.
4. Derive a concise ASCII slug matching `^[a-z][a-z0-9-]*$`. Translate or transliterate non-ASCII keywords when needed.
5. Treat the keyword as a topic, not proof of search demand. Do not invent search volume, rankings, testimonials, customers, awards, or performance claims.
6. If the keyword has several materially different product intents, present the interpretations and ask the user to choose before creating files. Otherwise state the inferred intent and continue.

Use these defaults when the user supplies only a keyword:

- project title: natural title form of the keyword;
- project slug: short English or romanized kebab-case form;
- audience: the most direct user implied by the search intent;
- canonical origin: `NEXT_PUBLIC_APP_URL`, retaining the template's localhost example until the user supplies a production domain.

## Locate the MonoBoard scaffold

Find the repository root containing all of:

- `package.json` with `name: "monoboard"`;
- `templates/nextjs/package.json`;
- `scripts/new-saas.ts`.

Inspect `git status` before editing. Preserve all existing changes. Stop if the scaffold is missing or if `apps/<slug>` already exists; never overwrite or merge into an existing project without explicit approval.

## Create the project

From the MonoBoard root, run:

```bash
pnpm new-saas <slug> --title "<title>" --no-install
```

Pass derived values as separately quoted arguments. Do not build a shell command from unescaped user text. Confirm that the generated package name, title, D1 name, and target directory are correct before editing further.

After scaffolding, limit product changes to `apps/<slug>` except for the workspace lockfile changes produced by dependency installation. Do not modify `templates/nextjs` during a generation run.

## Compose the SEO skills

Resolve the following installed skills from the current skill catalog and read each selected `SKILL.md` completely before SEO edits. Stop and identify any missing dependency instead of silently substituting generic advice.

1. Use `seo-in-nextjs` for concrete App Router metadata, sitemap, robots, and JSON-LD implementation patterns. Read only its rule files needed for the generated routes.
2. Use `optimise-seo` as the controlling implementation checklist and acceptance standard. Read its `references/nextjs-implementation.md` before editing and its `references/seo-checklist.md` during validation.
3. Use `technical-seo` last in quick pre-launch mode to check crawlability, rendering, URL consistency, mobile behavior, security headers, and Core Web Vitals risks. Do not pretend that live URL, CrUX, Search Console, backlink, or ranking data exists.

When instructions overlap, follow this precedence:

1. the user's explicit request;
2. current repository and framework constraints;
3. `optimise-seo` scope and validation rules;
4. `seo-in-nextjs` implementation examples;
5. `technical-seo` audit recommendations.

Do not add `llms.txt` by default. It is outside the controlling SEO skill's scope and its specifications can change; add it only when the user asks and after checking current authoritative guidance.

## Build keyword-focused content

Replace the generic landing page with useful, server-rendered content matching the inferred search intent:

- a single descriptive `h1` containing the primary keyword naturally;
- a concise value proposition that says what the product does and for whom;
- visible feature, workflow, pricing, and FAQ content only when supported by the actual template behavior;
- semantic headings and internal links to public pages;
- accurate calls to action for login, dashboard, and billing.

Prefer clear copy over keyword repetition. Do not create doorway pages or mass-generated keyword variants. Do not add schema for content that is not visible on the page.

## Implement the SEO baseline

Implement or verify all applicable items:

- central site/SEO configuration using `NEXT_PUBLIC_APP_URL` for the canonical origin;
- `metadataBase`, title template, unique description, canonical, Open Graph, and Twitter metadata;
- a 1200x630 Open Graph image, preferably with App Router image generation so no binary asset is required;
- `app/sitemap.ts` containing only canonical, public, indexable routes;
- `app/robots.ts` linking the absolute sitemap URL;
- Organization, WebSite, and SoftwareApplication JSON-LD on the homepage with stable `@id` values;
- one `h1`, logical heading hierarchy, descriptive links, and alt text for meaningful images;
- `noindex` treatment for login, dashboard, billing, API, and other private or thin routes, and exclusion of those routes from the sitemap;
- a real not-found response for missing routes;
- consistent URL casing and trailing-slash policy;
- safe security headers that do not conflict with Auth.js, Stripe, OpenNext, or Cloudflare.

Do not fabricate ratings, review counts, prices, organization details, or social profiles in metadata or structured data. Keep placeholder domains visibly configurable and report them as a launch blocker.

## Install and validate

Run checks from the MonoBoard root and fix failures caused by the generated project:

```bash
rg -n '@@[A-Z0-9_]+@@' apps/<slug>
pnpm install
pnpm --dir apps/<slug> exec tsc --noEmit
pnpm --dir apps/<slug> build
```

The placeholder search must return no matches. Never write fake OAuth, billing, database, or webhook secrets to make a build pass. If the build needs unavailable credentials, validate everything that can run safely and report the exact remaining blocker.

When the app can run locally, verify served output rather than source code alone:

- the homepage returns `200` with canonical, Open Graph, Twitter, and JSON-LD markup in the HTML;
- `/robots.txt` links the expected sitemap;
- `/sitemap.xml` contains only absolute public URLs;
- missing routes return `404`;
- private routes are absent from the sitemap and carry the intended indexing policy;
- Lighthouse SEO and Performance scores are at least 90, or each blocker is listed with evidence.

Use temporary locations for audit artifacts and remove them after inspection. Review the final diff to ensure every change belongs to the new project or dependency lockfile.

## Report the result

Return:

1. the keyword, inferred intent, language, title, and slug;
2. the generated project path;
3. the SEO files and content created;
4. commands run and their outcomes;
5. unresolved launch requirements such as production domain, OAuth credentials, Stripe keys, D1 database ID, Search Console, or live performance data.

Do not deploy, create cloud resources, submit a sitemap, or modify external accounts unless the user explicitly requests those actions.
