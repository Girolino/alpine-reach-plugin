---
name: connect-social-accounts
description: Connect Instagram, LinkedIn, TikTok or YouTube to an Alpine Reach workspace, check the signed-in profile or explain which posts can go out automatically. Use for requests such as “Connect my Instagram” or “Conecta meu Instagram”.
---

# Connect a social account

Reply in the person's language. Keep the rest of their request, including any photo and intended time, across sign-in.

1. Call `alpine_list_projects` with `{"includeWorkspaceOwner":true}`. Match both the workspace name and its owner even with one result. Ask which one if unclear. Keep identifiers out of the conversation.
2. Call `alpine_get_social_accounts` for the requested network. Pass the intended handle as `expectedHandle` when known. For all networks, read the list first. If connected, name the profile and continue. Stop on a mismatch. Never disconnect or replace a profile for them.
3. For each requested, available, disconnected network call `alpine_connect_account` once. Choose a distinct request key for each and reuse it after an interrupted call. If Alpine asks for permission, explain that it allows private sign-in links. Give the approval link once, wait for the person, then retry. Stop on refusal.
4. Give the exact private sign-in link only to the person in this chat. Never open it yourself, ask for a password, copy the link to a note, log, report or another tool, or share it with someone else. The person signs in. If no link came back, explain the returned next step.
5. When they return, read the network again. While waiting, tell them what remains. After cancellation or expiry, offer a fresh link only if they want to try again. For a connection needing attention, use the account page. Success requires a connected result for the intended profile.
6. Use the formats returned for this workspace. Other formats need manual posting. Connecting does not approve a post. Never say a post is scheduled or published on the strength of a successful sign-in.
