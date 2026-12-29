# Claude Opus 5.6 posts flag retention and JSON billing

> 🚨 [Mistral AI discloses breach, asks users to rotate credentials](https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/) · bleepingcomputer.com · 2026-12-28<br>Who is affected: “Paris-based artificial intelligence (AI) company Mistral AI notified customers of a security breach after attackers accessed their Vibe sandboxes in early November.” What to do: “Mistral began emailing affected customers on December 24, urging them to revoke or rotate any secrets or credentials that may have been stored in their temporary Vibe environments.”

**Past week:** Since 22 December, posts about Claude Opus 5.6 have claimed that it [requires data retention by default](https://claude.com/changelog/claude-opus-5-6-data-retention), that Claude 5.6 [kills guaranteed JSON outputs and bills you when it fails](https://www.notebookcheck.net/Anthropic-announces-Claude-5-6-kills-guaranteed-JSON-outputs-and-bills-you-when-it-fails.1485918.0.html), and that users should [check their projects and skills with a different provider](https://www.reddit.com/r/claude/comments/1ytw0ew/warning_if_you_have_been_using_opus_56_check_your/).

## Needs attention

Update [mlflow](https://github.com/advisories/GHSA-28fh-3wp4-rx6v) to 3.18.0; versions >=3.7.0,<3.18.0 are affected. Authenticated users can read trace data from unauthorized experiments by overwriting the mlflow.artifactLocation trace tag; set-trace-tag endpoints can point their own trace's tag at another trace's artifact location, so get-trace-artifact returns that trace's data and attachments.

Azure Databricks users should migrate any [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) queries they want to keep before January 1, 2027, when the query page retires. A new query experience saves SQL with results and a revision for each run so results can be refined, shared, and permalinked.

## Data

Cross-workspace access is [now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#cross-workspace-access-is-now-generally-available): account admins can configure allow and deny rules between workspaces on the Cross-workspace tab of a network policy for serverless workloads. Accounts using Beta cross-workspace settings will move to the newer version in an [upcoming release](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-upgrade-from-beta-cross-workspace-settings), and existing Beta rules carry over automatically.

## AI

Fermion Research says [Neutrino-2](https://www.fermionresearch.com/research/neutrino-2/) compresses a 26.4B looped reasoning model 11× to 4.8 GB while keeping 98.8% of the official release's accuracy. It reports over 100 tok/s on a fanless 16 GB MacBook Air and full 131K context in 6.3 GB of RAM with Fermion-KV.

Anthropic removed a [Claude Desktop fraud-prevention test](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude) that ran on fewer than 10% of Free, Pro, Max, and Ultra accounts, not Team or Enterprise accounts. Anthropic says the test did not read chats, documents, or typed content and is deleting the collected information.

## Coming up

**25 February:** [Latest automatic expiration date for legacy OpenSharing open recipient tokens moved to February 25, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#latest-automatic-expiration-date-for-legacy-opensharing-open-recipient-tokens-moved-to-february-25-2027): Rotate these tokens before February 25, 2027.
