# Working protocol

How a session should start, run and hand off. These rules exist because each of the failures below happened, or nearly did, when several builds ran in parallel over several days.

## Resuming from memory instead of from the repo

- **Mistake:** Picking up a project from what the last conversation said about it.
- **Symptom:** Work already done was redone, a fix already rejected was tried again, and a build regressed to an older approach.
- **Root cause:** Conversation memory is lossy and goes stale. The repo is the only state that is always current.
- **Fix:** Keep three state files in each active project (templates in [templates/](../templates/)):
  - `CURRENT_TASK.md` - the one task in progress, its acceptance criteria and its non-goals
  - `CHECKPOINT.md` - completed atomic steps, so nothing gets redone
  - `HANDOFF.md` - where to resume, what is blocked, and **failed approaches with the reason each failed**
- **Rule:** Start from repository state, not conversation memory. Update the checkpoint after each meaningful step and the handoff before stopping.

## Editing without looking at what changed

- **Mistake (near miss):** Pushing a README update to a repo that another job had committed to minutes earlier.
- **Root cause:** Several jobs work on the same account at once.
- **Fix:** Read in this order before touching anything:
  1. The project README and state files
  2. `git status` and `git log --oneline -10`, or the latest commits through the API
  3. The files you are about to change, at their current version
- **Rule:** Build every commit on the current head and update the branch without force. If the update is rejected, re-read and rebase. Never overwrite.

## Guessing how an unstable API behaves

- **Mistake:** Assuming an endpoint, permission or widget works the way it usually does.
- **Symptom:** 403s on repo settings with a contents-only token, hosted model keys that turned out to be browser-blocked by CORS, a form field that saved the autocomplete suggestion instead of the typed value.
- **Root cause:** Behavior was assumed, not observed.
- **Fix:** Before building on it, write the smallest probe that proves the behavior: one API call, a one-token completion, one saved field read back.
- **Rule:** Never invent API behavior. If it is uncertain, probe it and record the result in the handoff.

## Scope creep

- **Mistake:** Adding features the brief did not ask for, such as engagement mechanics in an app where they were not wanted.
- **Symptom:** More to review, more to break, and the owner had to ask for things to be taken out.
- **Fix:** Every task spec lists non-goals explicitly next to its goals.
- **Rule:** If it is not in the task, it is a non-goal until the owner says otherwise. Suggest it; do not build it.

## Calling it done too early

- **Mistake:** Reporting completion when the code was written but not verified.
- **Fix:** Each project has a definition of done. For a web build on this account it is:
  - [ ] Runs locally with no console errors
  - [ ] Pushed; the live Pages URL serves the new file (hash matches)
  - [ ] Checked by screenshot at desktop width and at 390px
  - [ ] Security checks pass (see [security.md](security.md))
  - [ ] `git diff` / commit diff reviewed line by line for stray changes, debug code and secrets
  - [ ] Checkpoint and handoff updated
- **Rule:** A task is complete only when every item has evidence. "Should work" is not evidence.

## The builder grading their own work

- **Mistake:** The same pass that built a feature also judged it.
- **Symptom:** Friendly grades that did not survive a side-by-side with the reference.
- **Fix:** Separate the roles. The implementer builds. A reviewer pass works adversarially: it compares against the reference, hunts for failures and files findings. The implementer fixes and the reviewer re-checks.
- **Rule:** Nobody signs off their own work. Findings come from a pass whose job is to find problems.

## Parallel jobs on one repo

- **Mistake risk:** Two jobs editing the same repository at the same time.
- **Fix:** Give each job its own branch or git worktree, and merge through a reviewed change. When committing through the API, create the commit on the current head and update the ref without force, so a conflicting update fails loudly instead of overwriting.
- **Rule:** One writer per branch. Parallel work means separate branches or worktrees.

## Vague tasks

- **Mistake:** Starting from a one-line ask with no acceptance criteria.
- **Symptom:** Loops of "not what I meant".
- **Fix:** Write a task spec before building ([templates/TASK_SPEC.md](../templates/TASK_SPEC.md)): goal, acceptance criteria, non-goals, references, and findings with stable IDs (F-01, F-02...) that commits and reviews can cite.
- **Rule:** No acceptance criteria, no start. Cite finding IDs in commit messages so every fix traces back to what it fixes.

## A verification that does not say where it lives cannot be checked

- **Mistake:** Recording a result as "verified at `abc1234`" without naming the repository and branch, then comparing it later against a different copy.
- **Symptom:** A confident alarm raised from two commits that were never in the same place. Nothing had moved; the two numbers simply came from different repositories. The same slip could as easily hide a real loss.
- **Root cause:** A commit is only meaningful inside a repository and a branch. The same history exists in more than one place - a project repo and its backup, a fork, a copy on another machine - and each branch position moves on its own.
- **Fix:** Write every verification as repository, branch and commit. When comparing two reads, state both locations and when each was read, so the comparison diagnoses itself.
- **Rule:** A verification names where it lives: repository, branch and commit. A commit named alone cannot be checked later, and a comparison between two locations that does not state both is how a false alarm gets built.

## `git add -A` in a shared repo stages other people's deletions

- **Mistake:** Cleaning up a directory with `rm -rf` that this session had created, then later running `git add -A` for an unrelated change.
- **Symptom:** A commit about error messages also deleted a 168 KB vendored file, and a live page lost the ability to load a model. The commit subject described neither. The deploy went out with a deletion nobody had asked for, and the error handling added in the same commit made the resulting 404 legible instead of preventing it.
- **Root cause:** Two separate assumptions, both locally reasonable. First, a directory this session created is not a directory this session owns: another lane had since added a tracked file inside it, and `rm -rf` on the folder took the tracked file with it. Second, `git add -A` in a repo that several lanes commit to stages everything in the working tree - other people's edits, other people's new files, and other people's deletions. Ownership is not provenance. If a path is tracked in the repository, the repository owns it, whoever made the folder.
- **Fix:** Stage by path, by name: `git add path/one path/two`, never `git add -A` in a shared repo. Before every commit, read `git diff --cached --stat` and check that every line matches the subject. A line like `Bin 168940 -> 0 bytes` in a commit about error strings is the line to stop at. Deleting a tracked file that a served page references is a deploy, not a cleanup: grep the served HTML for references and say in the commit body what now points at nothing.
- **Rule:** In a shared repo, stage what you touched by name and read the staged stat before committing. A commit's subject is a promise about its contents; if the stat does not match the subject, either the subject is wrong or the contents are. A commit that adds handling for a failure must never be the commit that creates that failure - verify the dependency present on the deployed URL before calling it done.
