# Plan — Clip Coach

## Slice 01 — Skeleton

### Inc 1 — Walking skeleton

Plan:
- [x] Acceptance: "pick the first clip" in `library.spec`, marked expected failure
- [x] Domain: `pickClip` rule — proves "Pick the first clip"
- [x] View model: pin one note — proves "Pin a note"

Tests:
- Pick the first clip → library.spec › picks the first clip

### Inc 2 — The coach sees real clips

Plan:
- [x] Acceptance: "uploaded clips are listed" in `library.spec`
- [ ] Repository: `listClips` reads the uploads — proves "Uploaded clips are listed"
- [ ] `LibraryList` shows them — proves "Uploaded clips are listed"
