# Submitting a plugin to Anthropic's directory

How to get a plugin from this marketplace listed in Anthropic's plugin directory, which serves claude.ai, Cowork and Claude Code. Learned while submitting duet-proxy (December 2026).

Hosting the plugin in this marketplace needs no submission: `/plugin marketplace add yn01/claude-plugins` keeps working. The directory is an extra, reviewed listing.

## Where to submit

- **Developer portal:** <https://claude.ai/directory/manage>. This is the only submission route.
- **Not** claude.ai/plugins: that page is the catalog where people browse and install. Its **Add** menu (Upload plugin, Add marketplace) only adds a plugin to your own account.
- **Not** the old Claude Console form (`platform.claude.com/plugins/submissions`): it no longer takes plugins. A submission still sitting there blocks the portal with "Already submitted by another organization". Withdraw it there and resubmit in the portal, or, with no **Withdraw** button, email directory@anthropic.com to have it moved.
- `anthropics/claude-plugins-official` does not take submissions through the portal, and the `claude-community` marketplace is deprecated.

Official docs: [Publish and distribute a plugin](https://code.claude.com/docs/en/plugins/publish), [Submit a plugin](https://claude.com/docs/plugins/submit), [Pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist), [Directory publishing](https://claude.com/docs/directory/publish).

## Prepare the plugin (one PR per plugin)

Do this in a PR for that plugin alone, before the first save in the portal. Adding files under `plugins/<name>/` means a version bump in the plugin's `README.md` and `.claude-plugin/plugin.json`, plus the root `README.md` entry and Changelog (`hooks/pre-commit` enforces this).

1. **Run the strict validator.**

   ```bash
   claude plugin validate ./plugins/<name> --strict
   ```

   It ends with "Plugin directory checks", a subset of what the portal runs. The portal adds a safety scan and a policy review, so a clean local run is not a guarantee.

2. **Add the icon.** Copy the shared icon into the plugin:

   ```bash
   cp assets/icons/shimaenaga.png plugins/<name>/.claude-plugin/icon.png
   ```

   - The icon is per plugin: the portal reads `.claude-plugin/icon.png` (or `icon` in `plugin.json`, a path inside the plugin). Files outside the plugin folder cannot be referenced, so `assets/icons/` is the source to copy from, not a path to point at.
   - Rules: square PNG or JPEG, 512 to 2048 px a side, under 2 MB. No SVG or WebP.
   - **The icon is fixed the first time the plugin is saved or submitted in the portal.** Changing the file later does not change the listing. Add it before the first save.
   - The GitHub avatar (`gh api users/yn01`, `avatar_url`) is only 400 px: too small. Use `assets/icons/shimaenaga.png` (1024 × 1024).
   - Keep file mode 644. Files from `~/.claude/uploads/` arrive as 600.

3. **Declare network hosts.** If any part of the plugin reaches the network, list the hosts in `plugin.json`; the validator flags undeclared hosts:

   ```json
   "network": { "hosts": ["api.anthropic.com"] }
   ```

   duet-proxy declares `api.anthropic.com` because its judge runs `claude -p`.

4. **Add a one-step install line to the plugin README** (validator advice; works on Claude Code 2.1.275 or later):

   ```
   /plugin install <name> --marketplace yn01/claude-plugins
   ```

5. **Avoid Anthropic product names in the listing text.** `displayName`, `description` and `author.name` must not be mistakable for a known brand. duet-proxy's description says "Duet" rather than "Claude Duet"; the README body can still name the product it integrates with.

6. **Check the blocking rules:** a README of at least 40 words, a `LICENSE` file (or `license` in `plugin.json`), kebab-case name of 64 characters or fewer, each non-image file under 256 KiB, 512 files or fewer, no real credentials, pinned packages, no minified or packed code.

## Submit in the portal

The user does this step: it needs their GitHub connection, their contact email and their consent to the directory terms.

1. Have a paid plan (Pro, Max, Ultra, Team or Enterprise) and GitHub connected on claude.ai. The repository must be public before the listing goes live (`yn01/claude-plugins` is).
2. **Submit new** → **Plugin bundle**.
3. **Source:** repository `yn01/claude-plugins`, plugin path `plugins/<name>`, branch `main`. Select **Validate**, fix blocking findings in a PR, then **Re-validate**.
4. **Listing details** are read from `plugin.json` and the README.
5. **Data handling:** whether the plugin reads or stores personal data, sends data to undeclared services, how long data is kept, and whether it is meant for people under 18. Answer from the code. duet-proxy's answers:
   - Sends the question text and the user's rules to Anthropic's API through `claude -p`.
   - Keeps a decision journal (`journal.jsonl`) locally under `~/.claude/plugins/data/`.
   - Sends nothing to undeclared services.
   - Not meant for people under 18.
6. **Compliance:** a contact email and the four acknowledgements.
7. **Review and submit:** choose the update method (GitHub push webhook, the default, or scheduled check only), then **Submit for review**.

Limits: one submission per repository and plugin folder; 10 submissions per organization per 24 hours, drafts included.

## Submission log

| Plugin | Version | Submitted | Status |
|---|---|---|---|
| duet-proxy | 0.1.2 | — | Ready (PR #38 merged) |
