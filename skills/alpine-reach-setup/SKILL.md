---
name: alpine-reach-setup
description: Connect this agent to an Alpine Reach workspace and pick the project to work on. Use when an Alpine Reach tool says the connection needs approval, when the user asks to connect or set up Alpine Reach, or before the first Alpine Reach task when no project has been chosen yet.
---

# Connect Alpine Reach

Alpine Reach tools work on one approved project (a workspace's brand) at a time. A provider sign-in alone does not grant access to data; the person approves projects and access inside Alpine Reach.

## Steps

1. Reuse the approved project for this task. On first use or a project switch, call `alpine_list_projects` with `{}`. Use a sole project automatically only when it matches the request or the person named no target. If there are several plausible matches, ask which one. Never substitute another project, guess an ID or disclose a workspace outside the result.
2. If the target is absent, check `alpine_get_connection` once. For `other_login` ask the person to switch to the intended Alpine login. For `role_limit` explain what the role cannot do. For `reconnect` use the assistant's sign-in. A missing tool needs the separate check below.
3. For a missing workspace, call `alpine_request_access` once with `projectIds: []` to let the person choose privately in Alpine if access can be added. If the connection is already active and the target is still missing, check the intended login and stop. Do not request again. For a missing permission on a visible workspace, pass only its exact ID. Use the advertised `requestedCapabilities` for the task. For example, use `["projects:read"]` for general setup. A general request asks to connect within the person’s role. For Watchlist additions alone use only `watchlist:write` if advertised. If that option is missing, refresh discovery first. If still absent, stop and explain the limitation. Never request permission to edit posts as a workaround. An existing post editor can already add profiles.
4. Use the built-in Alpine confirmation when offered. Otherwise show the exact returned `approvalUrl` once with a short explanation of the access. Use the Watchlist-only note if present. Never invent a link. For `approval_pending`, wait for the person to finish the original approval without sending another link. Stop on decline or cancellation. A chat reply or opening the page cannot grant access.
5. After approval, call `alpine_list_projects` again. Resume only for the intended project and effective permissions, including Watchlist grants in the additional result text. Preserve the original request and any idempotency key. Keep existing action confirmations and cost approvals. If access is still missing, explain the unresolved step without another automatic request.

## Missing tools

When checking `alpine_get_connection`, include `pluginVersion` only if the advertised input accepts it and you can read the installed version from this plugin's `.claude-plugin/plugin.json`. Otherwise use `{}`. If `outcome.plugin.status` is `outdated`, offer the update instructions for this host once. Never block a working task on a plugin update.

If the task needs a tool you cannot see, reuse that connection check or call `alpine_get_connection` once and compare the tool's name with live guidance for this endpoint. If the host offers tool discovery, reload its list once and retry discovery. If the tool remains missing, check the connector's tool settings or ask for a refresh by its administrator. Do not request another project grant, reinstall a working plugin or substitute a broader write. Never claim a tool ran until its receipt arrives.

## Calendar placement

Once the project and write access are approved, call `alpine_change_calendar` once for a batch of up to 50 distinct posts. Read each post's current planned date first and send it as `expectedScheduledDate`. Use `null` as `scheduledDate` to clear a date. Calendar placement never queues or publishes posts. If the connector returns an approval batch because the connection requires review, share its single link and check the batch outcome before reporting dates as changed.

Report what changed and offer the Calendar link when the receipt provides it. Use `alpine_undo_change_set` with the applied `changeSetId` to undo the batch. Pass `postIds` with one post to undo just that placement. Report any rows the tool kept.

## Approval batches

For work, sources, memories, strategy, permanent removals and post review, send one request per action type with up to 50 items from the approved project. Use the current revisions and share the single `approvalUrl` the tool returns. The customer reviews the batch once and can choose which items to approve. Read `alpine_get_decision_batch` with the `batchId` and report the outcome of each item. [Tool choices, an example and reversal rules](references/batch-writes.md)

## Rules

- Never ask for passwords, tokens or codes in chat.
- Use only `projectId` values returned by `alpine_list_projects`.
- Answer in the language the person writes in.
