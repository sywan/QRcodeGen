# QR Studio Repository Workflow

For user-requested QR Studio product changes, complete implementation and relevant tests, then commit only task-related files and push `main` to `origin` unless the user says not to publish. Never include unrelated or pre-existing untracked files in the commit. Confirm the GitHub Pages workflow succeeds and check the live project page after pushing.

GitHub Pages deploys automatically from `main` via `.github/workflows/deploy-pages.yml`. Local edits do not reach GitHub without a push. Chrome Web Store publication is separate and requires uploading the newly packaged extension in the developer dashboard; do not claim it is published merely because a ZIP exists.
