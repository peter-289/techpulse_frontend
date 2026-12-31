# Performance removals

## Removed unused frontend dependencies

- `framer-motion`: removed from `package.json` and `package-lock.json`. Repository search found zero source/config imports; the existing frontend review also recorded zero imports. The production build remained green and unchanged in size because the package was already tree-shaken out of shipped JavaScript.
- `react-icons`: removed from `package.json` and `package-lock.json`. Repository search found zero source/config imports; Lucide is the active icon package. The production build remained green and unchanged in size.

Npm removed four packages total and reported no vulnerabilities. No application source files were deleted.
