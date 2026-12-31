# Alpine Reach plugin

Marketing answers for your AI assistant, from your [Alpine Reach](https://www.alpinereach.io) workspace.

Ask what ad to make for a product, how a post did, or how you compare with the accounts you watch. Your assistant answers from the data Alpine Reach already keeps for your workspace: the Meta ads your competitors keep running, the posts of the accounts on your Watchlist, and your own content, calendar, analytics and strategy.

## What you can ask

- "What ads should I make for a R$ 110 online course? What format keeps running for my competitors?"
- "How did this post do? https://www.instagram.com/p/..."
- "How am I doing against the accounts I watch on Instagram, and what are their best posts this month?"
- "Draft a LinkedIn post from our strategy and put it on Thursday's calendar."

## What is inside

- **Connection (MCP server)** at `https://app.alpinereach.io/api/mcp`. You sign in with your Alpine Reach account and approve, inside Alpine Reach, which workspaces the assistant may use. New tools reach you the moment Alpine Reach ships them; nothing to reinstall.
- **Skills** that teach the assistant to use the tools well:
  - `alpine-reach-setup`: connect, approve and choose the workspace.
  - `connect-social-accounts`: connect a social account and check that the right profile is ready.
  - `publish-social-posts` helps you schedule, publish now, move or cancel a post with your approval and check its delivery.
  - `social-routines` checks what needs your attention and drafts follow-ups in chat, on request or on a schedule where your assistant supports Alpine Reach.
  - `brand-setup`: set up your brand from a website, PDF or sentence. Review your strategy, content pillars and Brand Kit in chat, request changes and undo a save.
  - `ad-research`: turn competitors' long running Meta ads into a recipe for your next ads, with a count and an Ad Library link behind every claim.
  - `peer-benchmark`: compare your account with the accounts you watch and learn from their best posts.
  - `analyze-a-post`: take any post or profile link and say how it did against its account's normal, why, and how to make one like it.

### Tools

| Group | What they do | Changes data |
| --- | --- | --- |
| Answers | Competitor ads on Meta, comparison with watched accounts, analysis of a post or profile link | No |
| Workspace | Projects, brand context, connected accounts, analytics of your own accounts, published content, research evidence | No |
| Social connections | Create a private sign-in link and check which profile connected | Yes, with permission to connect accounts |
| Publishing | Check delivery or request a schedule, immediate post, time change or cancellation | Only after you approve the exact post and action |
| Content | Work items, drafts and versions, review, Posts, calendar, month plans | Yes, after your approval where Alpine Reach asks for it |
| Brand setup | Review and correct a brand proposal in chat | Yes, after your approval |
| Memory and strategy | Proposals that you approve inside Alpine Reach | Yes, after your approval |

Each tool says whether it only reads, changes or removes data, so your assistant can ask before acting. Paid work (draft generation) runs only when you ask for it and shows its cost first.

## Install

**Claude (desktop and web):**

1. Open Customize, then Plugins. Click Add, then Add marketplace, then Add from a repository.
2. Enter `Girolino/alpine-reach-plugin`, keep Sync automatically on and click Sync.
3. Open Alpine Reach in the list and click Add.
4. Click Connect next to `alpine-reach` and sign in with your Alpine Reach account.

When the assistant first uses Alpine Reach, approve the workspaces it may use. To add only the connection without the skills, use Add, then Add custom connector, with the address above.

**Claude Code:**

```
claude plugin marketplace add Girolino/alpine-reach-plugin
claude plugin install alpine-reach@alpine-reach
```

Then type `/mcp` in Claude Code, choose `alpine-reach` and sign in. Then turn on automatic updates (see Keep it up to date below).

**ChatGPT:** open Plugins, find Alpine Reach and click Install, then Connect and sign in. Until the listing is live, plans that allow custom connections can add it by hand with the address above.

**Codex:**

```
codex plugin marketplace add Girolino/alpine-reach-plugin
codex plugin add alpine-reach@alpine-reach
codex mcp login alpine-reach
```

## Keep it up to date

New tools arrive by themselves: they are served by Alpine Reach. New skills arrive with a new plugin version, and most apps do not update a plugin from an outside marketplace unless you turn that on once.

**Claude (desktop and web):** Customize, Plugins, open the `alpine-reach` marketplace and turn on **Sync automatically**. To update now, choose **Check for updates** on that marketplace, then quit and reopen the app: a running session keeps the version it started with. If the version or the Update button looks stuck (a known Claude issue), remove the marketplace and add `Girolino/alpine-reach-plugin` again.

**Claude Code:** turn on automatic updates once: type `/plugin`, open the Marketplaces tab, select `alpine-reach` and turn on auto-update. To update now:

```
claude plugin marketplace update alpine-reach
claude plugin update alpine-reach@alpine-reach
```

Then type `/reload-plugins` or start a new session. `claude plugin list` shows the version.

**Codex:**

```
codex plugin marketplace upgrade
codex plugin add alpine-reach@alpine-reach
```

Then start a new session.

## Signing in and approving

1. Sign in with the account you use in Alpine Reach. If you have never used Alpine Reach with that account, sign in at [app.alpinereach.io](https://app.alpinereach.io) once first.
2. The first time the assistant needs your data, it gives you an Alpine Reach link. Open it and approve the workspaces it may use. Alpine Reach preselects the workspaces where you are a member.
3. To change or remove access later: Alpine Reach, Settings, AI assistants.

## Your data

The assistant only receives data from the workspaces you approved, under your current role in each one. Alpine Reach never shares one workspace's data with another. Disconnect at any time in Settings, AI assistants. See the [privacy policy](https://www.alpinereach.io/legal/privacy-policy) and [terms of service](https://www.alpinereach.io/legal/terms-of-service).

## Troubleshooting

- **"This sign-in has no Alpine Reach account yet":** sign in once at app.alpinereach.io with the same account, then reconnect.
- **"Not in this workspace" for a link:** Alpine Reach answers about your own accounts, your Watchlist and its shared catalog. Add the account to your Watchlist; its posts arrive with the first read.
- **No advertisers:** add your competitors to the Watchlist and confirm their Facebook pages in Ads.
- **Access changed:** open Settings, AI assistants, check the workspaces, and ask the assistant to connect again.

## Support

Write to [fernando@alpinereach.io](mailto:fernando@alpinereach.io) or open an issue in this repository.

## License

MIT
