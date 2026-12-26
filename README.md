# Alpine Reach plugin

Marketing answers for your AI assistant, from your [Alpine Reach](https://www.alpinereach.io) workspace.

Ask what ad to make for a product, how a post did, or how you compare with the accounts you watch. Your assistant answers from the data Alpine Reach already keeps for your workspace: the Meta ads your competitors keep running, the posts of the accounts on your Watchlist, and your own content, calendar, analytics and strategy.

## What you can ask

- "What ads should I make for a R$ 110 online course? What format keeps running for my competitors?"
- "How did this post do? https://www.instagram.com/p/..."
- "How am I doing against the accounts I watch on Instagram, and what are their best posts this month?"
- "Draft a LinkedIn post from our strategy and put it on Thursday's calendar."

## What is inside

- **Connection (MCP server)** at `https://app.alpinereach.io/api/mcp`. You sign in with your Alpine Reach account and approve, inside Alpine Reach, which workspaces the assistant may use. The tools run on Alpine Reach's own server, so new ones need no new plugin version: refresh the connection and they are there.
- **Skills** that teach the assistant to use the tools well:
  - `alpine-reach-setup`: connect, approve and choose the workspace.
  - `ad-research`: turn competitors' long running Meta ads into a recipe for your next ads, with a count and an Ad Library link behind every claim.
  - `peer-benchmark`: compare your account with the accounts you watch and learn from their best posts.
  - `analyze-a-post`: paste the full link of an Instagram, TikTok, YouTube or LinkedIn post or profile from your own accounts, your Watchlist or Alpine Reach's shared catalog, and learn how it did against its account's normal, why, and how to make one like it.

### Tools

| Group | What they do | Changes data |
| --- | --- | --- |
| Answers | Competitor ads on Meta, comparison with watched accounts, analysis of a post or profile link | No change to your content. A keyword search in an advertiser's ads can look in Meta's public Ad Library, and its results are saved for your next question |
| Watchlist and ads tracking | Add accounts to your Watchlist and advertisers to track | Yes, when you ask. You can undo it from the chat |
| Workspace | Projects, brand context, connected accounts, analytics of your own accounts, published content, research evidence | No |
| Content | Work items, drafts and versions, review, Posts, calendar, month plans | Yes, when you ask, and after your approval where Alpine Reach asks for it. Nothing is published |
| Memory and strategy | Save what you decide in the chat, or prepare a proposal for you to review | Yes, right away when you ask, or after you approve the proposal in Alpine Reach. You can undo changes made from the chat |
| Permanent removals and review verdicts | Remove memories and draft versions, approve or return posts | Yes, only after your approval inside Alpine Reach |

Each tool says whether it only reads, changes or removes data, so your assistant can ask before acting. Paid work (draft generation, images and video) runs only when you ask for it, and you can get the price before it starts. The price of a draft covers writing it; the review that follows is counted separately in your workspace.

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

New tools come from Alpine Reach's server, without a plugin update. If your assistant does not show one yet, refresh the Alpine Reach connection in its settings. New skills arrive with a new plugin version, and most apps do not update a plugin from an outside marketplace unless you turn that on once.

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
2. The first time the assistant needs your data, it gives you an Alpine Reach link. Open it and approve the workspaces it may use. If you belong to one workspace, it is already selected; if you have several, choose the ones you want.
3. To change or remove access later: Alpine Reach, Settings, AI assistants.

## Your data

The assistant only receives data from the workspaces you approved, under your current role in each one. Your drafts, strategy, memory and connected analytics stay in your workspace. Answers about public posts can also use Alpine Reach's shared catalog of public accounts. Disconnect at any time in Settings, AI assistants. See the [privacy policy](https://www.alpinereach.io/legal/privacy-policy) and [terms of service](https://www.alpinereach.io/legal/terms-of-service).

The video skills use HyperFrames, an open source tool by HeyGen that runs on your computer. It sends HeyGen usage counts, such as which command or skill ran, never your files or your wording; if you are signed in to HeyGen, they are linked to that account. The assistant tells you once and you can say no. To switch them off for good, run `npx hyperframes telemetry disable`. No comment or report about your video is sent unless you ask for it and have read its text.

## Troubleshooting

- **"This sign-in has no Alpine Reach account yet":** sign in once at app.alpinereach.io with the same account, then reconnect.
- **"Not in this workspace" for a link:** Alpine Reach answers about your own accounts, your Watchlist and its shared catalog. Add the account to your Watchlist; its posts arrive with the first read.
- **No advertisers:** add your competitors to the Watchlist and confirm their Facebook pages in Ads.
- **Access changed:** open Settings, AI assistants, check the workspaces, and ask the assistant to connect again.

## Support

Write to [contact@alpinereach.io](mailto:contact@alpinereach.io) or open an issue in this repository.

## License

MIT
