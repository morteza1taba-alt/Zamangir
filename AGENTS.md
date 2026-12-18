# Project Guidelines

## Git & Deployment Workflow
- Whenever code or configuration changes are made in this repository and verified (`npm.cmd run build` passes):
  1. Bump `CACHE_NAME` in `public/sw.js` (e.g. `zamangir-v19` -> `zamangir-v20`) and rebuild (`npm.cmd run build`).
  2. Automatically `git add`, `git commit`, and `git push` the changes to `origin/main`.
  3. Deploy the built `dist/` folder contents to the `gh-pages` branch and `git push origin gh-pages`, then switch back to `main`.

