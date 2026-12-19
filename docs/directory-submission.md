# Submitting a plugin to Anthropic's directory

How to get a plugin from this marketplace listed in Anthropic's plugin directory, which serves claude.ai, Cowork and Claude Code. Learned while submitting duet-proxy (December 2026).

Hosting the plugin in this marketplace needs no submission: `/plugin marketplace add yn01/claude-plugins` keeps working. The directory is an extra, reviewed listing.

## Where to submit

- **Developer portal:** <https://claude.ai/directory/manage>. This is the only submission route.
- **Not** claude.ai/plugins: that page is the catalog where people browse and install. Its **Add** menu (Upload plugin, Add marketplace) only adds a plugin to your own account.
- **Not** the old Claude Console form (`platform.claude.com/plugins/submissions`): it no longer takes plugins. A submission still sitting there blocks the portal with "Already submitted by another organization". Withdraw it there and resubmit in the portal, or, with no **Withdraw** button, email directory@anthropic.com to have it moved.
- `anthropics/claude-plugins-official` does not take submissions through the portal, and the `claude-community` marketplace is deprecated.

Official docs: [Publish and distribute a plugin](https://code.claude.com/docs/en/plugins/publish), [Submit a plugin](https://claude.com/docs/plugins/submit), [Pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist), [Directory publishing](https://claude.com/docs/directory/publish).

## What a non-Verified organization can ship

This account's organization is **not Verified**. The portal's own checks are far stricter than `claude plugin validate --strict` for such an organization, and the docs above do not spell this out. From the portal's findings on duet-proxy:

**Blocking unless the organization is Verified** (fix, or the submission cannot continue: with any blocking finding, **Next** on the Source step shows "Fix this to continue: Fix N blocking issues and re-validate", so it cannot be submitted or appealed):

- **Hooks of any type.** Command hooks are refused, and changing the hook type does not help. Instructions for Claude belong in a skill or a slash command instead.
- **Scripts and programs.** Only Markdown, text, JSON, YAML and PNG/JPEG/GIF/WebP/ICO images are allowed. A file is also refused if it starts with `#!`, if the plugin's text names it in a shell or interpreter command, if it has code outside a fenced block, or if it is a package manager file (`package-lock.json`, `requirements.txt` and the like), a build file, or `CLAUDE.md` / `AGENTS.md`. Files other than images may total 500 KiB.
- **`allowed-tools` beyond plain `Read`, `Grep`, `Glob` and `LS`** in a command or skill.
- **Fields outside the allowed lists**, in `plugin.json` and config files. The top of `plugin.json` may hold the fields Claude Code reads plus `categories`, `tags`, `contributors`, `_comment` and `$comment`.

**Refused even for a Verified organization** (fix, or submit and appeal):

- A hook that **approves a tool call or changes its input** (`permissionDecision: "allow"`, `updatedInput`). A hook may deny, leave the decision to the normal permission flow, or, in `PreToolUse`, ask the user.
- `allowed-tools` that pre-approves broad shell access.
- An image or font that the plugin's code, commands or settings name, or one kept in `bin/`. A README that embeds a plugin-folder image counted.
- Scripts the validator cannot follow from the hook command.

The portal's verdicts are **blocking**, **will be refused** (can still be submitted and appealed), **warning** and **info**. It validates the tracked branch at a commit (`main @ <sha>`), and **Re-validate** reruns it after a push.

So, for a non-Verified organization, only plugins made of skills, commands and agents in Markdown, with read-only `allowed-tools`, can pass cleanly. Almost every plugin here uses hooks or scripts (ci-forge is the closest to clean). Verified status is requested in the portal under **Help and appeals → Request verified**; it needs a paid plan and a domain you can prove you own. A plugin whose value is in its hooks or scripts therefore cannot be listed until the organization is Verified.

What the portal's **Help and appeals** page says about Verified (seen 2026-12-19):

- "Verified means Anthropic knows your organization is a real company." It is about who you are, not a test of the plugins.
- To request it you need a paid plan (Pro counts) and a proven domain: **Prove a domain** asks for a DNS TXT record on a domain the organization owns.
- A person at Anthropic then checks that your legal name and website match the domain, and that none of your listings was taken down and no rejection was upheld on appeal in the past 12 months.
- It gives: permission to ship plugins that run code on the user's machine (command hooks, local MCP servers), the Verified badge, custom icons on your plugins, and plugin names that use your own brand.

**Decision for this repository:** Verified is meant for companies, and this account is an individual without a domain, so it is not pursued. Plugins with hooks or scripts (duet-proxy and most others here) stay on this marketplace only; submit to the directory only plugins made of Markdown skills, commands and agents. Custom icons are listed as a Verified benefit, so expect the listing icon to be ignored or questioned for a non-Verified organization.

## Prepare the plugin (one PR per plugin)

Do this in a PR for that plugin alone, before the first save in the portal. Adding files under `plugins/<name>/` means a version bump in the plugin's `README.md` and `.claude-plugin/plugin.json`, plus the root `README.md` entry and Changelog (`hooks/pre-commit` enforces this).

1. **Run the strict validator.**

   ```bash
   claude plugin validate ./plugins/<name> --strict
   ```

   It ends with "Plugin directory checks", only a small subset of what the portal runs (see the section above). Treat a clean run as a starting point.

2. **Add the icon.** Copy the shared icon into the plugin:

   ```bash
   cp assets/icons/shimaenaga.png plugins/<name>/.claude-plugin/icon.png
   ```

   - The icon is per plugin: the portal reads `.claude-plugin/icon.png` (or `icon` in `plugin.json`, a path inside the plugin). Files outside the plugin folder cannot be referenced, so `assets/icons/` is the source to copy from, not a path to point at.
   - Rules: square PNG or JPEG, 512 to 2048 px a side, under 2 MB. No SVG or WebP.
   - **The icon is fixed the first time the plugin is saved or submitted in the portal.** Changing the file later does not change the listing. Validating in the portal before the first save is fine; do not select **Next** until the icon is right.
   - **Images are scanned as text for shell commands.** The portal flagged the icon twice as "Contains a download-and-run command", shown to reviewers and users as an install-time risk:
     1. The C2PA provenance chunk (`caBX`, written by AI image tools) holds the string `curl` and some URLs. Stripping every chunk but `IHDR`, `IDAT` and `IEND` removed it.
     2. The compressed pixel data of the 1.3 MB true-color PNG happened to contain the bytes `|SH`, read as a pipe into `sh`. Random bytes in a large compressed image can form such a sequence.

     `assets/icons/shimaenaga.png` is now a 64-color palette PNG (1024 × 1024, about 730 KB, no metadata), which looks the same for this flat illustration and gives far fewer bytes to misread. Before using a new image, check it:

     ```bash
     LC_ALL=C grep -c -aiE '\|[[:space:]]*(ba|z|da)?sh([^[:alnum:]]|$)|curl|wget|https?://|iex|irm' <file>   # expect 0
     ```

     Re-validate in the portal before the first save, since the icon cannot be changed afterwards. The README must not name the icon file either (see the next point).
   - Do not name `.claude-plugin/icon.png` or other plugin images in the plugin's README, Changelog included: the portal reported "Image or font file that the plugin's code could run" for `README.md` after the image itself had moved out of the plugin, and the only remaining mention was the icon's path in the Changelog.
   - The GitHub avatar (`gh api users/yn01`, `avatar_url`) is only 400 px: too small.
   - Keep file mode 644. Files from `~/.claude/uploads/` arrive as 600.

3. **Do not add `network` to `plugin.json`.** The local validator asks to declare reached hosts under `network.hosts`, but the portal refuses the field as outside the allowed list (blocking for a non-Verified organization) and warns that Claude Code ignores it. State the hosts in the README's data section and in the portal's Data handling answers instead.

4. **Add a one-step install line to the plugin README** (validator advice; works on Claude Code 2.1.275 or later):

   ```
   /plugin install <name> --marketplace yn01/claude-plugins
   ```

5. **Keep README images outside the plugin folder.** Put them under the repository's `assets/` and embed them by absolute URL (`https://raw.githubusercontent.com/yn01/claude-plugins/main/assets/...`), so the portal does not treat them as files the plugin could run. The image shows on GitHub only once the PR is merged: on the PR branch the `main` URL returns 404.

6. **Write hooks as `command` and `args`**, not one string (portal info finding):

   ```json
   { "type": "command", "command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/hooks/check.mjs"] }
   ```

   A node file avoids the Windows problem with `bash` or `sh` hooks. This form works on Claude Code 2.1.345. Do not add keys Claude Code does not know to a hook group, such as `"description"`: Claude Code logs `unknown keys "description" in hooks.<Event>[0] ignored` as an error (jev-dispatch 0.3.0 has this, so remove it before submitting jev-dispatch).

   To check hooks headless, run `claude -p "<prompt>" --plugin-dir ./plugins/<name> --debug-file <log>` and look for `Hooks: <Event> [...] (plugin <name>@inline) finished with status 0` in the log. A `PreToolUse` hook on `AskUserQuestion` does not fire under `claude -p`: check it in an interactive session or with unit tests.

7. **Avoid Anthropic product names in the listing text.** `displayName`, `description` and `author.name` must not be mistakable for a known brand. duet-proxy's description says "Duet" rather than "Claude Duet"; the README body can still name the product it integrates with.

8. **Check the blocking rules:** a README of at least 40 words that also explains any data the plugin sends, a `LICENSE` file (or `license` in `plugin.json`), kebab-case name of 64 characters or fewer, no real credentials, pinned packages, no minified or packed code. A privacy policy URL is asked for when the plugin talks to a remote server.

9. **Reading the user's credentials** (for example `ANTHROPIC_API_KEY` from the environment) is a warning, not a block, for a first version: the portal prefers a `userConfig` option with `sensitive: true`. An update that later sends the credential to a new site can be refused.

10. **Checking a skill headless:** pass `--allowedTools` including `Skill` to `claude -p`. Without it the skill does not start, Claude reads the files the skill names on its own, and the result (such as a block format) drifts. The first use of a plugin skill may ask for `Skill(<plugin>:<skill>)` permission; say so in the README. Name locations in a skill plainly (for example "the folder the session started in", not "the project"), or Claude has to guess between the working directory and the git root.

## Submit in the portal

The user does this step: it needs their GitHub connection, their contact email and their consent to the directory terms.

1. Have a paid plan (Pro, Max, Ultra, Team or Enterprise) and GitHub connected on claude.ai. The repository must be public before the listing goes live (`yn01/claude-plugins` is).
2. **Validate the PR branch before merging.** In **Submit new** → **Plugin bundle**, set the plugin path and put the PR's branch in **Branch or tag**, then **Validate** without selecting **Next**. Fix blocking findings on the branch, merge, then set the branch back to `main` (or leave it empty) and validate again before going on: the branch in that field is the one the directory tracks.
3. **Step 1, Source:** repository `https://github.com/yn01/claude-plugins`, plugin path `plugins/<name>`, branch empty (the default branch is tracked). Pasting `https://github.com/yn01/claude-plugins/tree/main/plugins/<name>` fills all three. Any blocking finding stops **Next** here. The form is kept only in that browser tab until it is saved; **Next** from this step saves it and fixes the icon.
   - **Auto-publish passing versions** (on by default) is set here: later versions that pass their checks go live without a manual Publish. It does not apply to the first version, which you or a reviewer publish.
4. **Step 2, Content:** shows the skills, commands, hooks and MCP servers people will install. Marking them as looking right is optional. Only `skills/` counts as skills: other Markdown folders, such as a skill meant for upload elsewhere, are not listed.
5. **Step 3, Listing:** read-only, from `plugin.json` and the README: name (from `name`, or `displayName`), author, description, keywords, README, and links (`homepage`, `repository`, and optional `privacyPolicyUrl`, `supportUrl`, `documentationUrl`, `termsOfServiceUrl`). Classification is filled in after submitting, or from a `classification` block in `plugin.json`. To change anything, edit the plugin and validate again.
6. **Step 4, Data handling:** four questions: personal data (No, Reads only, Reads and stores), data sent to a service other than declared connectors (No, or Yes and listed in the README), how long your service keeps data from Claude (Not retained, Under 30 days, Longer), and whether it is meant for users under 18. Answer from the code.
   - duet-proxy (not submitted): sends the question text and the user's rules to Anthropic's API through `claude -p`; keeps a local journal; nothing to undeclared services; not for under 18.
   - duet-proxy-light: No, No, Not retained, No.
7. **Step 5, Compliance:** a contact email (not shown publicly) and four acknowledgements: the Software Directory Terms and Directory Policy, that the plugin's privacy policy describes the data it handles, that it does not exfiltrate credentials or run code outside its declared MCP servers, and that Anthropic may email you.
8. **Step 6, Review and submit:** a summary of every step with **Change** links, then **Submit for review**. Automated checks run first and can hold or refuse the version.

After submitting, the plugin's page shows Submitted → Security scan → In review → Live. Without the Claude GitHub App, updates are "Scheduled check only" (about every 6 hours); connect the app on that page once the plugin is published. For a non-Verified organization the icon shows "Icon: Waiting for review".

Limits: one submission per repository and plugin folder; 10 submissions per organization per 24 hours, drafts included.

## Submission log

| Plugin | Version | Date | Result |
|---|---|---|---|
| duet-proxy | 0.1.2 | 2026-12-19 | Portal validation only (not saved): 4 blocking, 7 will be refused, 3 warnings. |
| duet-proxy | 0.1.3 | 2026-12-19 | PR #40: removed `allowed-tools` and `network`, moved the README image out of the plugin, hooks as `command` + `args`, icon without metadata. Re-validate (`main @ e7549d8`): 2 blocking (command hooks, scripts), 3 will be refused (hook approves tool calls, README names an image, scripts not followed), 3 warnings (guard hook not inspected, icon `\|SH` bytes, credential). |
| duet-proxy | 0.1.4 | 2026-12-19 | PR #41 (palette icon) and PR #42 (no image path in the README). Re-validate (`main @ 91d2de6`): 2 blocking (command hooks, scripts), 2 will be refused (hook approves tool calls, scripts not followed), 2 warnings (guard hook not inspected, credential); the icon passed as info. **Next** was refused for the 2 blocking findings, so the plugin could not be submitted. |
| duet-proxy-light | 0.1.0 | 2026-12-20 | PR #45: a Markdown-only version of duet-proxy (one skill, three commands, no hooks, scripts or MCP servers). Validated on the PR branch before merging, then on `main @ 3be83fa`: 7 checks passed, no blocking, refused or warnings; only the icon info finding. **Submitted for review**; security scan running, icon waiting for review. |
