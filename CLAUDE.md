# CLAUDE.md

Development notes for working on this plugin marketplace repository.

## Marketplace Registration Gotcha

When registering this marketplace while working inside this project's directory, Claude Code detects the local git clone and registers it using the `"git"` source format with a `path` field pointing to the local directory:

```json
"yn01-claude-plugins-marketplace": {
  "source": {
    "source": "git",
    "url": "https://github.com/yn01/claude-plugins.git",
    "path": "/Users/yoheinakanishi/Dev/claude-plugins"
  }
}
```

**This is undesirable for non-development sessions** — Claude Code will read from the local directory instead of the published GitHub version, which may expose in-progress, unpublished code.

The correct form for general use is the `"github"` source:

```json
"yn01-claude-plugins-marketplace": {
  "source": {
    "source": "github",
    "repo": "yn01/claude-plugins"
  }
}
```

**Rule:** After registering this marketplace from within this project, always verify `~/.claude/settings.json` and fix the source to `"github"` form if it was auto-set to `"git"`.

## Git Workflow: GitHub Flow

All work in this repository follows GitHub Flow.

- **`main` is always releasable.** The marketplace serves plugins straight from `main`, so a merge to `main` is a release to every user. Never push work in progress to `main`.
- **One short-lived branch per change**, cut from the latest `main`. Name it `<type>/<topic>` with the Conventional Commits types used for PR titles: `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `ci/` (for example `feat/duet-proxy`).
- **Every change reaches `main` through a pull request.** The PR title must follow Conventional Commits (`<type>: <subject>`); `repo-hygiene` checks it. Do not push to `main` directly and do not merge without the user's approval: the user reviews and merges.
- **Keep a PR to one plugin where possible.** A plugin change carries its own version bump (plugin `README.md` and `.claude-plugin/plugin.json`) and the root `README.md` entry and Changelog; `hooks/pre-commit` enforces this.
- **CI must pass before merge** (`marketplace-validate`, `repo-hygiene`).
- **A new plugin is added to `.claude-plugin/marketplace.json` only in the PR that makes it ready to use.** Until then its work stays on its branch.
- **After a merge**, delete the branch and start the next change from the updated `main`. If a branch's PR was merged and more work is needed, start a new branch from `main` rather than reusing the merged one.

## Directory Submission

To list a plugin in Anthropic's plugin directory (claude.ai/directory/manage), follow [docs/directory-submission.md](docs/directory-submission.md). The shared listing icon is `assets/icons/shimaenaga.png`: copy it to `plugins/<name>/.claude-plugin/icon.png` in that plugin's preparation PR, before the first save in the portal (the icon cannot be changed afterwards). The portal is much stricter than `claude plugin validate --strict` for this non-Verified organization (no hooks, no scripts, no `allowed-tools` beyond Read/Grep/Glob/LS, no `network` field): read the guide's "What a non-Verified organization can ship" before preparing a plugin, and add what each submission teaches to the guide and its submission log.
