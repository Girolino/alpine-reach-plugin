# Batch writes in Alpine Reach

Read the current records in the approved project and use their exact IDs and revisions. Send one request per action type with `projectId`, an `idempotencyKey`, and `items`. Each batch accepts up to 50 items and still has to fit the tool's size limits.

| Request | Tool | Current targets |
| --- | --- | --- |
| Archive or restore work | `alpine_change_work_lifecycle` | Work IDs and `expectedWorkRevision` for each `archive` or `restore`. |
| Link or unlink sources | `alpine_link_or_unlink_source` | Work, source and target chat node IDs and `expectedRevision` for each `link` or `unlink`. The source is kept. |
| Adopt or correct memories | `alpine_adopt_or_correct_memory` | Exact `expectedRevision` and a candidate to `adopt` or a memory and fields to `correct`. Corrections keep the previous row. |
| Apply or revert strategy | `alpine_apply_or_revert_strategy` | Proposal IDs and `expectedRevision` for each `apply` or `revert`. |
| Permanently remove memories | `alpine_request_memory_removals` | Distinct memory IDs and `expectedRevision`. |
| Permanently remove draft versions | `alpine_request_draft_version_removals` | Exact canvas, output and version IDs, current target revision and expected version pointer. Select one version per output. Referenced or exported versions are protected. |
| Record post review verdicts | `alpine_request_post_review_verdicts` | Distinct post IDs, exact `expectedVersion` and a verdict per post. Include the exact comment for verdicts other than `approve`. Approval allows scheduling and never publishes. |

For example, send two post approvals as one request to `alpine_request_post_review_verdicts`. Replace the example values with IDs and versions from the current reads.

```json
{
  "projectId": "<approved project ID>",
  "idempotencyKey": "<stable key for this request>",
  "items": [
    { "postId": "<first post ID>", "expectedVersion": "<first version>", "action": "approve" },
    { "postId": "<second post ID>", "expectedVersion": "<second version>", "action": "approve" }
  ]
}
```

Share the returned `approvalUrl` once. The web approval applies the selected items. Use `alpine_get_decision_batch` with `{ "projectId": "<approved project ID>", "batchId": "<returned batch ID>" }` on the same connection to see what happened. Report pending, applied, declined, skipped and failed items from the live response. A changed item must be reviewed using its refreshed details before approval.

For calendar placement, use `alpine_change_calendar`. A connection configured to require review returns an approval batch. Use the applied item's `changeSetId` with `alpine_undo_change_set` to reverse the calendar change. Omit `postIds` to undo all changes in the change set or pass the one post to restore.

Use the matching `restore`, `link` or `unlink`, or strategy `revert` action with current revisions when the user requests an available reversal. Permanent removals have no undo.

Use `alpine_retry_source_ingestion` for a confirmed retry of the exact native run. Supply `sourceNodeId`, `runId` and the current revision in its `command`. Retry can incur ingestion charges. An uncertain provider dispatch is never repeated automatically.
