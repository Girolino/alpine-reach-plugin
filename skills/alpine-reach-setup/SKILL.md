---
name: alpine-reach-setup
description: Connect this agent to an Alpine Reach workspace and pick the project to work on. Use when an Alpine Reach tool says the connection needs approval, when the user asks to connect or set up Alpine Reach, or before the first Alpine Reach task when no project has been chosen yet.
---

# Connect Alpine Reach

Alpine Reach tools work on one approved project (a workspace's brand) at a time. A provider sign-in alone does not grant access to data; the person approves projects and access inside Alpine Reach.

## Steps

1. Call `alpine_list_projects` with `{}`.
   - If it returns projects, go to step 3.
   - If the result is `approval_required`, give the person the exact `approvalUrl` from the result and say what it asks for (`requestedCapabilities`). They open it while signed in to Alpine Reach, choose the workspaces and approve. Do not invent or shorten the link.
   - If the result is an error with `nextAction: "reconnect"`, ask the person to reconnect the Alpine Reach connector in their assistant's connector settings and sign in with their Alpine Reach account.
2. After they approve, call `alpine_list_projects` again.
3. If there is one project, use it. If there are several, ask which one, by name. Keep its `projectId` for every later call in this conversation.
4. When a tool later returns `approval_required` for more access (for example ads or analytics reading), share that new link the same way. The person approves only what is listed.

## Check the tools this session offers

An assistant can retain an older tool list after Alpine adds fields. If an older conversation rejects a longer reply, start a new conversation with the same approved connection. Inspect the current schema before promising an action. If a field such as `videoCover` or `includeDetails` is missing, refresh the tool list if supported or use a fresh session with the same approved connection. A missing field alone is no reason to ask for more access. If it is still missing, explain the limitation and link to the relevant Alpine page.

For an unpublished post call `alpine_get_review_state` with a post target and `includeDetails` set to the boolean true. Check `details.publishing`, the plan, cover and blockers. Only use `details.expectedMaterialVersion` returned for an editable draft. Never guess it. For Library selection call `alpine_list_assets` with the same switch. A related post's caption is context, never evidence of what was spoken or shown. If the file has no usable evidence, say what cannot be identified.

## Calendar placement

Once the project and write access are approved, call `alpine_change_calendar` once for a batch of up to 50 distinct posts. Read each post's current planned date first and send it as `expectedScheduledDate`. Use `null` as `scheduledDate` to clear a date. Calendar placement never queues or publishes posts. If the connector returns an approval batch because the connection requires review, share its single link and check the batch outcome before reporting dates as changed.

Report what changed and offer the Calendar link when the receipt provides it. Use `alpine_undo_change_set` with the applied `changeSetId` to undo the batch. Pass `postIds` with one post to undo just that placement. Report any rows the tool kept.

## Approval batches

For work, sources, memories, strategy, permanent removals and post review, send one request per action type with up to 50 items from the approved project. Use the current revisions and share the single `approvalUrl` the tool returns. The customer reviews the batch once and can choose which items to approve. Read `alpine_get_decision_batch` with the `batchId` and report the outcome of each item. [Tool choices, an example and reversal rules](references/batch-writes.md)

## Rules

- Never ask for passwords, tokens or codes in chat.
- Use only `projectId` values returned by `alpine_list_projects`.
- Answer in the language the person writes in.
