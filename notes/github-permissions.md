# GitHub permissions

## A fine-grained token cannot create repos, enable Pages or edit settings

- **Mistake:** Using the fine-grained personal access token for every GitHub operation.
- **Symptom:** `403 Resource not accessible by personal access token` on repo creation, enabling Pages, editing the description or website, and setting topics.
- **Root cause:** The token is scoped to repository Contents (read/write) only. Creating repos, Pages and repo metadata need Administration or account-level permission, which it does not have.
- **Fix:** Push files with the token through the REST API (Git Data or Contents endpoints). Do repo creation, Pages setup and the About panel (description, website, topics) through the signed-in GitHub web session.
- **Rule:** Token for contents, signed-in web session for everything administrative. Do not retry a 403 on those endpoints hoping it passes.

## Use one commit per logical change

- **Mistake:** Pushing files one at a time through the Contents API.
- **Symptom:** Noisy history, and a half-applied change if something failed midway.
- **Fix:** Build a single commit with the Git Data API: create blobs, then one tree with a base tree, then one commit, then update the ref. File deletions go in the same tree with `sha: null`.
- **Rule:** One commit per meaningful change, with a message that says what it does.

## The web session expires, and sign-in codes expire fast

- **Mistake:** Relying on a saved GitHub web session from an earlier day, and sending a sign-in prompt while the owner was away.
- **Symptom:** Admin steps found the session signed out. The mobile approval prompt or device code expired before the owner saw it, so another round trip was needed.
- **Root cause:** Web sessions time out. GitHub Mobile prompts and emailed device codes are only valid for a few minutes.
- **Fix:** Check the signed-in state first. Trigger the sign-in only when the owner is active, tell them it expires in minutes, and have everything else ready so the session is used immediately.
- **Rule:** Check sign-in state before any admin step, and batch all admin work into the window right after a fresh sign-in.

## A bundle that verifies is not a bundle that applies

- **Mistake:** Treating `git bundle verify` printing "is okay" and "records a complete history" as proof that the bundle can be received, and testing an incremental bundle in an empty repository.
- **Symptom:** A bundle verifies and every fetch into an empty repo dies on a missing object. A fetch that succeeds on one machine fails on another, because the machine that succeeded already held the objects the bundle assumed. An incremental bundle declaring a prerequisite is also reported as broken by an empty-repo fetch, when the fetch is simply the wrong test for it.
- **Root cause:** A bundle advertises refs; a fetch needs objects. Verify reads the advertisement, fetch reads the objects, and only the fetch exercises the thing the receiver will do. Shallow clones make it worse: the missing object can sit inside the branch's own history rather than on a side ref, so nothing about the ref list looks wrong.
- **Fix:** Test a bundle by fetching it the way it will be used. A self-contained bundle is fetched into an empty repository. A bundle that declares a prerequisite is fetched into a repository sitting exactly at that prerequisite, and the prerequisite is named and confirmed to exist before anything else. After receiving, compare the tree hash the bundle advertises against the tree hash the remote stores, which catches a push that stored something other than what was sent.
- **Rule:** A bundle that verifies is not a bundle that applies. Verify with a fetch into the state the receiver will actually be in, and read the tips back from the remote rather than from the push output.

## A lane's count of its own bundle is a claim, not a count

- **Mistake:** Taking the commit count, file count or line delta a sender describes in prose as the range the bundle carries.
- **Symptom:** "Six commits" arrives as fifteen, "one commit" arrives as two, "one file, +28 lines" arrives as two files and +27. In each case the content was right and the description was written from memory of what the sender thought it did.
- **Root cause:** The description is composed from the work rather than from the repository. Nobody runs the count because the bundle is already built.
- **Fix:** Ask for the numbers from the repository - `git rev-list --count A..B`, `git diff --name-status` - and check them against the range actually being applied. A count that disagrees is a reason to look harder at the bundle, not to distrust it by default.
- **Rule:** When a bundle arrives, the sender's count is a claim about the range it names. Count the range yourself before applying it, and report a mismatch instead of reconciling it silently.

## A range-cut bundle advertises a ref name, never the sha you asked for

- **Mistake:** Cutting a bundle with `git bundle create out.bundle <sha>..<sha>` and assuming the receiving side can fetch `refs/heads/main` from it, or that the bundle carries the sha itself.
- **Symptom:** The bundle verifies, lists its refs, and the fetch still fails with "couldn't find remote ref refs/heads/main" - because the ref it advertises is `HEAD`, or a temporary tag. A range whose right side is a raw sha refuses as empty, since git needs a ref name to write into the bundle.
- **Root cause:** A bundle records refs, and a range with a bare sha at its right end gives git no name to record. Whatever name the cutting side used - `HEAD`, or a throwaway tag - is the name the receiving side must fetch.
- **Fix:** Read `git bundle list-heads` before fetching and use the name it prints: `git fetch <bundle> HEAD:refs/heads/main`, or `git fetch <bundle> refs/tags/<tmp>:refs/heads/main`. The tag exists only inside the bundle; there is nothing to delete afterwards.
- **Rule:** Fetch the ref the bundle advertises, not the ref you expect. `list-heads` is one line and it turns a puzzling fetch failure into a copy-paste.
