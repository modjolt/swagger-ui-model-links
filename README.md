# Swagger UI: deep links to schemas

> **Official ModJolt catalog mod.**

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0** with `deepLinking: true`, every schema gets a URL (`#/components/schemas/Pet`) and every `$ref` type gets a small link icon that jumps to it.

![Swagger UI Schemas section with link icons next to the Category, Tag and Owner references inside Pet and on every schema](images/schema-links.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.2, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.2 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Known issue | In a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. |

Build notes: Node.js 22. Builds the app before its checks. Same Swagger UI v5.36.0 whose `npm ci` failed in the Debian 13 VM for example-placeholders; its build uses BSD `sed -i ""` (not exercised on Linux).

For Linux: paste this into Claude Code on a Linux machine. Expect it to stop: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. Browser checks of someone else's mods are verified on Linux only in the maintainers' virtual machines. On a Mac it stops after your approval (see above).

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-model-links/tree/984415d500ba685a844f035e3c1453b09efcefdc/model-links and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.2 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 09773da947a08d640c4d4aff7e0b2ada770cc4765cc15750557ea306b13207db. Use a fresh copy of the Swagger UI version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `984415d500ba685a844f035e3c1453b09efcefdc`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** Clicking the link icon next to a referenced type (property, array items, nested type, request or response schema) opens the Schemas/Models section, expands that schema and scrolls to it; clicking the type name still expands it in place, as stock does. Each schema's URL is its `$ref` path (`#/components/schemas/Pet` for OpenAPI 3, `#/definitions/Pet` for Swagger 2.0): opening it shows the schema expanded, and expanding a schema puts its URL in the address bar, as operations do. Works with the virtualized schema list (checked with 120 schemas). With `deepLinking: false` nothing changes (checked against stock). Limits: OpenAPI 3.0 and Swagger 2.0 only (3.1 uses a different renderer); same-document refs only; a Swagger 2.0 tag named `definitions` clashes with schema URLs; dark mode not checked. Verified on v5.36.0 only. It changes your own local copy of Swagger UI, not a hosted Swagger UI or the swagger-ui-dist package. It answers [swagger-ui#1369](https://github.com/swagger-api/swagger-ui/issues/1369).

**[What it changes, its checks and evidence →](model-links/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/swagger-ui-model-links%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the Swagger UI project or SmartBear; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](model-links/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Swagger UI, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
