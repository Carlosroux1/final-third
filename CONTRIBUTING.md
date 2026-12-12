# Contributing to Final Third

## Roles and decision rights

- Carlos (project lead and repository owner) sets the roadmap, defines acceptance criteria, reviews contributed code and test results, and gives final approval for merges and production releases.
- Calvo (contributing full-stack developer) implements assigned or proposed changes in feature branches, submits pull requests, explains technical choices, provides tests and addresses review feedback. He may recommend architecture or product changes; Carlos decides whether to adopt them.
- ChatGPT assists Carlos with implementation, independent code review, regression testing and explaining risks or alternatives. It must not approve or merge a contributor's changes or deploy production without Carlos's authorization.
- For changes authored through Carlos's account, seek independent review from Calvo when available; GitHub does not count self-approval. Carlos retains final release authority.

## Branch policy

- `main` is the release branch. Do not commit or push directly to it.
- Create one short-lived branch per change from the latest `main`: `feature/<topic>`, `fix/<topic>`, or `chore/<topic>`.
- Commit meaningful, independently testable changes with descriptive messages and push them to the feature branch.
- Open a pull request against `main`, include the change summary, regression results, and screenshots for UI changes.
- Carlos reviews contributor PRs and requests changes or approves. Resolve review comments, re-run tests, and merge only after Carlos authorizes the merge. Do not force-push or rewrite shared history.
- Keep branches small; coordinate before editing the same engine modules. Delete merged branches.

## Local development

```sh
git clone https://github.com/Carlosroux1/final-third.git
cd final-third
git switch main
git pull --ff-only
git switch -c feature/your-change
```

Use Node 24 and run all engine regressions before submitting:

```sh
for f in tests/*.cjs; do node "$f" || exit 1; done
```

For interface changes, run the applicable Python Playwright tests described in HANDOFF.md and test on a real phone when possible.

```sh
git status
git add <changed-files>
git commit -m "Describe the verified change"
git push -u origin feature/your-change
```

Open the pull request in GitHub. After the merge, switch to main and pull the updated history before starting the next branch.

## Release policy

Production: https://final-third-football-iq.vercel.app

Only deploy a Carlos-authorized, tested commit on main to the existing Vercel production project. Verify the deployment is READY and points to the expected commit; use preview deployments for feature branches when available. GitHub-to-Vercel automatic deployment is not assumed; check project integration before relying on it.

Existing pre-policy commits already on main are preserved, including the unreleased 0.23 work. Review those changes before the next production deployment. The live 0.22 commit is da916f6e5a8b5d632ee3e7394942a8c0b67365e2.

Never commit credentials or Vercel tokens. Update HANDOFF.md with changes, verification, release status and remaining issues. See HANDOFF.md for the current engine architecture and test catalog.

## Repository protection

Repository owner: require pull requests, at least one approving review once both collaborators have access, passing CI checks once available, and no force pushes or deletion of main. Consider CODEOWNERS with Carlos as owner for contributor changes; test that owner-authored PRs can still receive independent review and be merged without bypassing policy. Keep Vercel production access with Carlos unless he explicitly delegates it. These settings must be enabled in GitHub repository settings; this document is not itself enforcement.
