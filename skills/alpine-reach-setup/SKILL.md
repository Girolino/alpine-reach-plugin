---
name: alpine-reach-setup
description: Connect this agent to an Alpine Reach workspace and pick the project to work on. Use when an Alpine Reach tool says the connection needs approval, when the user asks to connect or set up Alpine Reach, or before the first Alpine Reach task when no project has been chosen yet.
---

# Connect Alpine Reach

Alpine Reach tools work on one approved project (a workspace's brand) at a time. A provider sign-in alone does not grant access to data; the person approves projects and access inside Alpine Reach.

## Steps

1. Check the input schema your assistant has for `alpine_get_connection`. If it lists `pluginVersion`, call the tool with `{ "pluginVersion": "1.2.0" }`. Otherwise call it with `{}`. When `outcome.plugin.status` is `outdated`, tell the person once that version `outcome.plugin.latestVersion` is available and give the steps from `outcome.plugin.update` for their app (`claude`, `claude_code` or `codex`). For any other result, including a response without `plugin`, continue with setup silently.
2. Call `alpine_list_projects` with `{}`.
   - If it returns projects, go to step 4.
   - If the result is `approval_required`, or an error with code `access_setup_required` (not connected yet: reads never create a link), do not share any link yet: call `alpine_request_access` once with requestedCapabilities ["projects:read","accounts:read","analytics:read","content:read","content:write","memory:write","strategy:write","workflows:run","posts:read","posts:write","media:read","media:generate"] (the set every Alpine Reach skill uses, so one approval covers research, drafts, posts, uploads and media generation). Give the person the exact `approvalUrl` it returns and say it lets the assistant work in the workspaces they choose. They open it while signed in to Alpine Reach, choose the workspaces and approve. Do not invent or shorten the link.
   - If the result is an error with `nextAction: "reconnect"`, ask the person to reconnect the Alpine Reach connector in their assistant's connector settings and sign in with their Alpine Reach account.
3. After they approve, call `alpine_list_projects` again.
4. If there is one project, use it. If there are several, ask which one, by name. Keep its `projectId` for every later call in this conversation.
5. When a tool later returns `approval_required` or `access_setup_required` (a new workspace, or access the person left out), call `alpine_request_access` once with the same full set and that workspace's projectId, and share the one link it returns. Alpine keeps one waiting request per connection, so asking again updates that link instead of adding another.

## Calendar placement

Once the project and write access are approved, call `alpine_change_calendar` once for a batch of up to 50 distinct posts. Read each post's current planned date first and send it as `expectedScheduledDate`. Use `null` as `scheduledDate` to clear a date. Calendar placement never queues or publishes posts. If the connector returns an approval batch because the connection requires review, share its single link and check the batch outcome before reporting dates as changed.

Report what changed and offer the Calendar link when the receipt provides it. Use `alpine_undo_change_set` with the applied `changeSetId` to undo the batch. Pass `postIds` with one post to undo just that placement. Report any rows the tool kept.

## Approval batches

For work, sources, memories, strategy, permanent removals and post review, send one request per action type with up to 50 items from the approved project. Use the current revisions and share the single `approvalUrl` the tool returns. The customer reviews the batch once and can choose which items to approve. Read `alpine_get_decision_batch` with the `batchId` and report the outcome of each item. [Tool choices, an example and reversal rules](references/batch-writes.md)

## Rules

- Never ask for passwords, tokens or codes in chat.
- Use only `projectId` values returned by `alpine_list_projects`.
- Answer in the language the person writes in.
