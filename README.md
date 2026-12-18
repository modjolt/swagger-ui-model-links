# Swagger UI: deep links to schemas

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the Swagger UI project or SmartBear.

![Swagger UI Schemas section with link icons next to the Category, Tag and Owner references inside Pet and on every schema](images/schema-links.png)

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0** with `deepLinking: true`, every schema gets a URL (`#/components/schemas/Pet`) and every `$ref` type gets a small link icon that jumps to it.

**Asked for in** [swagger-ui #1369](https://github.com/swagger-api/swagger-ui/issues/1369) ([our answer](https://github.com/swagger-api/swagger-ui/issues/1369#issuecomment-7655726250)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. On Linux there is a known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-model-links/tree/984415d500ba685a844f035e3c1453b09efcefdc/model-links and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the swagger-ui version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `984415d500ba685a844f035e3c1453b09efcefdc`.

## What it does and does not do

Clicking the link icon next to a referenced type (property, array items, nested type, request or response schema) opens the Schemas/Models section, expands that schema and scrolls to it; clicking the type name still expands it in place, as stock does. Each schema's URL is its `$ref` path (`#/components/schemas/Pet` for OpenAPI 3, `#/definitions/Pet` for Swagger 2.0): opening it shows the schema expanded, and expanding a schema puts its URL in the address bar, as operations do. Works with the virtualized schema list (checked with 120 schemas). With `deepLinking: false` nothing changes (checked against stock). Limits: OpenAPI 3.0 and Swagger 2.0 only (3.1 uses a different renderer); same-document refs only; a Swagger 2.0 tag named `definitions` clashes with schema URLs; dark mode not checked. Verified on v5.36.0 only. It changes your own local copy of Swagger UI, not a hosted Swagger UI or the swagger-ui-dist package. It answers [swagger-ui#1369](https://github.com/swagger-api/swagger-ui/issues/1369).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-12. Code: Swagger UI v5.36.0, mod tree `984415d500ba685a844f035e3c1453b09efcefdc`. Evidence: `model-links/images/schema-links.png` in that tree. Checks: `links-work` and `stock-unchanged`. |
| Linux | Known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. | Not recorded. |

Checked with Node.js 22. Builds the app before its checks. Same Swagger UI v5.36.0 whose `npm ci` failed in the Debian 13 VM for example-placeholders; its build uses BSD `sed -i ""` (not exercised on Linux).

## Licence

Independent mod, not endorsed by the Swagger UI project or SmartBear; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](model-links/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
