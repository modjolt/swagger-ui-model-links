# swagger-api/swagger-ui: Click a referenced type in Swagger UI to jump to its schema, and share a link to any schema

_In the author's words:_ Deep linking for models (swagger-ui issue #1369 'Deep linking for models': 'click on a type that's referenced in some property and have it link to the schema for that type'): when deepLinking is true, the type name of a $ref property (plain, array items, nested, in an operation's request or response) gets a small link that jumps to that schema in the Models/Schemas section, expanded and scrolled into view; each schema gets a shareable URL (#/components/schemas/Pet for OpenAPI 3, #/definitions/Pet for Swagger 2.0) that opens it expanded on load and that is put in the address bar when the schema is expanded, as operations do. Works with the virtualized Schemas list. With deepLinking false (the default) Swagger UI behaves exactly as stock; clicking a type name still expands it in place.

## What it does

**Benefit:** in Swagger UI with `deepLinking: true`, you can **jump from a type name to its schema** and **link to any schema**, the way you already can for operations.

- Next to every type name that comes from a `$ref` (a property such as `category: Category`, the items of an array such as `tags: [Tag]`, a type nested inside another one, or the request or response schema of an operation) there is a small link icon. Clicking it opens the Schemas (OpenAPI 3) or Models (Swagger 2.0) section, expands that schema and scrolls it into view.
- Every schema has a shareable URL that is the same path as its `$ref`: `#/components/schemas/Pet` (OpenAPI 3) or `#/definitions/Pet` (Swagger 2.0). Opening the URL opens the schema expanded and scrolled into view. Expanding a schema puts its URL in the address bar (collapsing it resets the hash to `#/`, as for operations), and each schema in the section has its own link icon on the right, so "copy link address" works.
- Clicking a type *name* still expands it in place, as before; only the icon navigates. Ctrl/Cmd/Shift-click on the icon leaves the URL to the browser (new tab or window).
- Works with the virtualized Schemas list Swagger UI uses from 100 schemas: the list scrolls to a schema that is not rendered yet. (The mod also makes the list's scroll container the position reference for its items, so scrolling to an item lands on it instead of overshooting.)
- With `deepLinking: false` (Swagger UI's default) nothing changes: no icons, the hash is left alone, and the Models section is DOM-identical to stock. Operation and tag links (`#/pets/addPet`, `#/pets`) work as before.

Answers [swagger-api/swagger-ui#1369 "Deep linking for models"](https://github.com/swagger-api/swagger-ui/issues/1369).

![Pet expanded in the Schemas section: link icons next to Category, the Tag items and Owner, and each schema's own link on the right (OpenAPI 3.0 test API)](images/schema-links.png)

![Opened from the URL #/components/schemas/Address: the Schemas section is open and Address is expanded and scrolled into view](images/opened-from-url.png)

![120 schemas (virtualized list): after clicking the link next to Item000.last, Item119 is expanded and in view](images/virtualized-jump.png)

- **Verified on:** Swagger UI **v5.36.0** (commit `d157bfe09171`, released 2026-11-23, the latest release; `main` has no changes to the touched files since), macOS (darwin-arm64), **Node 22.22.1**. The repository's `.nvmrc` asks for Node 26.13; install (`npm ci`), build and tests all work on Node 22. This changes your own copy of Swagger UI (the copy you build or run with `npm run dev`), not a hosted Swagger UI or the `swagger-ui-dist` package you may already use. Swagger UI's own `dist/swagger-initializer.js` sets `deepLinking: true`; the dev server page (`npm run dev`) does not, so set it there to see the feature.

**Checks** (headless Chrome against the built `swagger-ui-bundle.js`; a small fake pet-adoption API given as OpenAPI 3.0.3 and as Swagger 2.0, where `Pet.category` is a `$ref`, `Pet.tags` an array of `$ref` and `Pet.owner` -> `Owner.address` a nested `$ref`; plus an OpenAPI 3.0.3 spec with 120 schemas, which Swagger UI virtualizes):

- `links-work` (proof, fails without the mod), with `deepLinking: true`, for both spec versions: loading `#/components/schemas/Address` / `#/definitions/Address` opens Address expanded with its title in the top 60% of the window, visible and not covered, and keeps the hash; expanding Pet by a real click sets the hash to Pet's URL and Pet has a visible link to itself; real clicks on the link icons next to `Pet.category`, the items of `Pet.tags`, `Owner.address` inside Pet (Owner expanded in place, which leaves the hash alone) and the 200 response of `GET /pets/{petId}` each open that schema expanded, scrolled into view and with its URL in the hash, still there 1.2 s later. For the 120-schema spec: `#/components/schemas/Item110` opens Item110 in view, and the link next to `Item000.last` reaches Item119, which is not rendered before the click. Without the mod it fails at the first step: stock rewrites the hash to `#/components/schemas` and opens nothing.
- `stock-unchanged` (guard): 22 snapshots equal stock v5.36.0 (recorded from stock with `links.mjs record`, recorded twice and identical; the test server's port and the random tab ids are normalized). With `deepLinking: false`: the whole Models/Schemas section, Pet expanded, Pet with Owner expanded in place, and the 200 response's schema view (`outerHTML`), and the hash after loading `#/components/schemas/Pet` (left alone). With `deepLinking: true`: loading `#/pets/addPet` and `#/owners` and clicking another operation (hash, open operations, open tags; the POST /pets summary row's `outerHTML`), and the text of Pet after expanding Owner in place.
- The app's own tests (`modjolt test`): `jest` (unit config) on `test/unit/core/plugins/json-schema-5/`, `json-schema-unified/`, `deep-linking/` and the operation and operations component tests: untouched v5.36.0 passes (15 suites, 258 tests, 1 skipped) and so does the mod (17 suites, 267 tests, 1 skipped; the mod adds `test/unit/core/plugins/deep-linking/layout.js` and `test/unit/core/plugins/json-schema-5/components/model-deep-link.jsx`, 9 tests). `eslint` is clean on the touched files, `tsc --noEmit` passes, and `stylelint` reports only an error stock already has in `_models.scss`.

**Limits**

- OpenAPI 3.0 and Swagger 2.0 only. OpenAPI 3.1 and 3.2 specs use a different schema renderer, which gets no link icons; schema URLs were not tested there.
- Only `$ref`s to a schema of the same document get a link (`#/components/schemas/…` or `#/definitions/…` that the Schemas section lists); refs into other files do not.
- `#/definitions/<name>` is read as a schema. If your Swagger 2.0 API has a tag literally named `definitions`, its operation links (`#/definitions/<operationId>`) now open the schema of that name instead (or nothing).
- Swagger UI decodes the hash before splitting it, so a schema whose name contains `/` cannot be opened from a URL (its link icon still jumps to it).
- Needs the Models/Schemas section (no icons when `defaultModelsExpandDepth` is -1); tested with the default (1) only. If the page is short, the last schemas scroll only as far as the page allows.
- The icon is small and light grey (darker on hover and keyboard focus); its name for screen readers is "Go to schema <name>". Dark mode not covered by a check.
- The build command used by the checks runs macOS `sed -i ""`; on Linux the check build needs `sed -i`.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export model-links --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/core/plugins/deep-linking/layout.ts`: schema keys in the URL hash (both ways), schema links on load, a `jumpToModel(name)` layout action
- `src/core/plugins/json-schema-5/components/model-deep-link.jsx` (new): the `ModelDeepLink` component (renders nothing unless `deepLinking` is on and the schema exists)
- `src/core/plugins/json-schema-5/components/model-collapse.jsx`: an optional `titleAddon`, rendered right after the title button (not inside it)
- `src/core/plugins/json-schema-5/components/object-model.jsx`, `array-model.jsx`, `primitive-model.jsx`: pass the link for `$ref` types
- `src/core/plugins/json-schema-5/components/model-item.tsx`: each schema's own link
- `src/core/plugins/json-schema-5/index.js`: registers `ModelDeepLink` (overridable like any component)
- `src/style/_models.scss`: icon style; `position: relative` on the virtualized list's scroll container
- `test/unit/core/plugins/deep-linking/layout.js`, `test/unit/core/plugins/json-schema-5/components/model-deep-link.jsx` (new): unit tests

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/swagger-api/swagger-ui.git |
| Base / mod version | v5.36.0 (`d157bfe09171`) / mod `9876f3ce2a8f` |
| Last tested | VERIFIED on v5.36.0 · darwin-arm64 · Node 22.22.1 (`.nvmrc` says 26.13; 22 works) · 2026-12-12 |
| Behavioral checks | `links-work` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: `jest` on the json-schema-5, json-schema-unified and deep-linking plugin tests and the operation(s) component tests passes on untouched v5.36.0 (15 suites, 258 tests) and with the mod (17 suites, 267 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep model-links as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update swagger-api/swagger-ui or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- Swagger UI is made by SmartBear Software and the Swagger UI contributors (Apache-2.0). The request is #1369 (2015), with 67 thumbs-up.
- Prior work on the same request: [#5237](https://github.com/swagger-api/swagger-ui/pull/5237) by geraldglynn (merged 2020) added the scroll-to plumbing for models that this mod builds on; [#5993](https://github.com/swagger-api/swagger-ui/pull/5993) by mdhtr (closed, not merged) proposed `#/models/<name>` URLs. Ideas from the issue thread: a separate link next to the name instead of changing what a click on the name does (reinseth, olli-miettinen-arm), and the scroll-to-model scripts by PeterKottas and rocklan. joemsak noted why plain DOM-id anchors do not work (Swagger UI rewrites the hash); open PR [#10904](https://github.com/swagger-api/swagger-ui/pull/10904) by yogeshwaran-c addresses that for native anchors and is independent of this mod.
- Upstream: [swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui.git), Apache-2.0; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE); its NOTICE: [UPSTREAM-NOTICE](UPSTREAM-NOTICE) ("Copyright 2020-2021 SmartBear Software Inc."). The code change is a modification of swagger-api/swagger-ui and is shared under its licence; the modified files are listed under "What changes".
- This mod: ModJolt
- Independent mod, not endorsed by the swagger-api/swagger-ui project or SmartBear. Made with ModJolt (this line may be removed; licence notices stay).
