# 08: News the digest has no source for

Status: resolved
Findings: 10 [low], see `../review.md`

## Problem

Of the 19 confirmed misses on 2026-11-07 and 11-08, most were `not fetched`: Meta's new Muse models (high), OpenAI's $11B round, the Claude Dispatch browser-extension exploit, Meta buying Conductor, the GitHub Copilot CLI release and the Slack and Teams GA. Fetched and left out: DeepMind's RSA result (high), OpenAI's updated Model Spec, three US policy stories on a day with no US item.

## Decide

- [x] Lab posts cover Anthropic and OpenAI only: add Meta AI and Google DeepMind, or leave them to Spotted
- [x] Funding and acquisition news: in scope for AI Models & Labs or not
- [x] The fetched-and-excluded lab items: why the DeepMind and Model Spec posts lost (trace of 11-07 and 11-08)

## Comments

- 2026-11-10, from the reviews of 11-09 and 11-10: 8 of the 11 confirmed misses were `not fetched`. 11-10: the Paris Call for AI safety and security, signed by the Netherlands (high); NVIDIA GR00T 2; Pritzker on federal AI rules; Scott Wiener in MIT Technology Review; AWS Nitro Sandboxes; a 128-point Hacker News thread on Claude Code adoption. 11-09: Trump on AI guardrails (Reuters); a Tell HN on Opus 5.5 quality. The two Hacker News threads suggest the keyword filter of `src/sources/hn.ts` or the top-500 cut dropped them: check the day's log. The fetched-and-excluded stories of these two days are issue 10.
- 2026-11-16: decided and built.
  - Labs: Google DeepMind (its sitemap, `/blog/` posts) and Meta AI (the post links on its blog index page: its sitemap answers 403 and it has no feed) are lab sources next to Anthropic and OpenAI (`src/sources/labs.ts`). Fetched live from a home connection: DeepMind 359 posts, Meta 10, with titles and text. Unverified on CI: Meta may answer 403 to GitHub's runners as OpenAI does; a failed Meta post page then keeps its slug title and makes no Highlight. Each lab's first run is a first crawl (one count line).
  - Funding and acquisition news: out of scope for the lab table, left to Spotted (proposed as the default on 2026-11-15; the maintainer did not object).
  - Why the two fetched lab stories lost: "DeepMind AI agents find two weaknesses in legacy 1024-bit RSA cryptosystems" (11-07) was routed to research (0.63) and dropped as `threshold`; the DeepMind lab source now lists such a post directly. "An updated Model Spec for more capable and beneficial AI" was routed to models (0.75) and cut by the Hacker News row cap on 11-07, 11-08, 11-09 and 11-10 (carried each day). The OpenAI lab table did not list it, so OpenAI's sitemap did not show its URL as new on those days (not checked further).
  - The two missed Hacker News threads: "Tell HN: A flood of reports of Opus 5.5 being nerfed" failed the keyword filter (no lab named); `src/sources/hn.ts` now matches a model named with its version (branch `feat/review-tickets-11-10`). "A year after the 100% AI mandate nobody understands our code" (128 points) passes the filter; the fetch stops at 40 unshown stories and the logs of 11-09 and 11-10 show that cap was reached, so it most likely fell past it. Not changed: raising the cap costs Jev routing and security questions per extra story.
