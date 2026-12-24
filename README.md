# Alpine Reach plugin

Marketing answers for your AI assistant, from your [Alpine Reach](https://www.alpinereach.io) workspace.

Ask what ad to make for a product, how a post did, or how you compare with the accounts you watch. Your assistant answers from the data Alpine Reach already keeps for your workspace: the Meta ads your competitors keep running, the posts of the accounts on your Watchlist, and your own content, calendar, analytics and strategy.

## What you can ask

- "What ads should I make for a R$ 110 online course? What format keeps running for my competitors?"
- "How did this post do? https://www.instagram.com/p/..."
- "How am I doing against the accounts I watch on Instagram, and what are their best posts this month?"
- "Draft a LinkedIn post from our strategy and put it on Thursday's calendar."

## What is inside

- **Connection (MCP server)** at `https://app.alpinereach.io/api/mcp/claude`, declared in this plugin. You sign in with your Alpine Reach account and approve, inside Alpine Reach, which workspaces the assistant may use. The tools run on Alpine Reach's own server.
- **Skills** that teach the assistant to use the tools well:
  - `alpine-reach-setup`: connect, approve and choose the workspace.
  - `ad-research`: turn competitors' long running Meta ads into a recipe for your next ads, with a count and an Ad Library link behind every claim.
  - `peer-benchmark`: compare your account with the accounts you watch and learn from their best posts.
  - `analyze-a-post`: take any post or profile link and say how it did against its account's normal, why, and how to make one like it.

### Tools

| Group | What they do | Changes data |
| --- | --- | --- |
| Answers | Competitor ads on Meta, comparison with watched accounts, analysis of a post or profile link | No |
| Workspace | Projects, brand context, connected accounts, analytics of your own accounts, published content, research evidence | No |
| Watchlist and ads tracking | Add accounts to your Watchlist and advertisers to track | Yes, when you ask. It can be undone from the chat |
| Content | Work items, drafts and versions, review, Posts, calendar, month plans | Yes, when you ask, and after your approval where Alpine Reach asks for it. Nothing is published |
| Memory and strategy | Proposals, and applying them when you ask | Yes, when you ask or after you approve them in Alpine Reach. Changes made from the chat can be undone |
| Permanent removals and review verdicts | Remove memories and draft versions, approve or return posts | Yes, only after your approval inside Alpine Reach |

Each tool says whether it only reads, changes or removes data, so your assistant can ask before acting. Paid work (draft generation) runs only when you ask for it and shows its cost first.

## Signing in and approving

1. Click Connect next to `alpine-reach` and sign in with the account you use in Alpine Reach. If that account has no Alpine Reach workspace yet, the assistant gives you a link to create one.
2. The first time the assistant needs your data, it gives you an Alpine Reach link. Open it and approve the workspaces it may use. Alpine Reach preselects the workspaces where you are a member.
3. To change or remove access later: Alpine Reach, Settings, AI assistants.

## Your data

The assistant only receives data from the workspaces you approved, under your current role in each one. Alpine Reach never shares one workspace's data with another. Disconnect at any time in Settings, AI assistants. See the [privacy policy](https://www.alpinereach.io/legal/privacy-policy) and [terms of service](https://www.alpinereach.io/legal/terms-of-service).

## Troubleshooting

- **"This sign-in has no Alpine Reach account yet":** open the link in the message, choose Continue with the same email and name your workspace. Then go back to your assistant and say you are done. You do not need to connect again.
- **"Not in this workspace" for a link:** Alpine Reach answers about your own accounts, your Watchlist and its shared catalog. Add the account to your Watchlist; its posts arrive with the first read.
- **No advertisers:** add your competitors to the Watchlist and confirm their Facebook pages in Ads.
- **Access changed:** open Settings, AI assistants, check the workspaces, and ask the assistant to connect again.

## Support

Write to [contact@alpinereach.io](mailto:contact@alpinereach.io) or open an issue in this repository.

## License

MIT
