## Status: DONE

## Fixes Applied
- **Root cause identified**: All SDD task reports (task-1 through task-9) were stored in `.git/sdd/`, which is inside Git's internal `.git/` directory. Files in `.git/` are never tracked by Git -- this is a fundamental Git design constraint, not a gitignore issue. The original fix attempt using `git add -f` would not work.
- **Fix applied**: Created `docs/sdd/` directory at the repository root and copied all 30 files (markdown reports, briefs, progress, and review diffs) from `.git/sdd/` to `docs/sdd/`.
- **Committed all SDD documentation** to Git so they are now properly tracked.

## Commits
- d56773b docs: move SDD task reports from .git/sdd to docs/sdd for Git tracking

## Concerns
- The original `.git/sdd/` directory still exists and contains the same files. It can be cleaned up later, but since it is inside `.git/` it has no impact on the repository.
- The `python-sidecar/chroma_db/` and `python-sidecar/cogni.db` files show as modified in the working tree. These are runtime data files that should NOT be committed per CLAUDE.md guidelines.
- Future SDD task reports should be written to `docs/sdd/` instead of `.git/sdd/` to avoid this issue recurring.
