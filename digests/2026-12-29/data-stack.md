# Data Stack 2026-12-29

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-29) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-29/data-platforms) · **🟡 Data Stack** · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-29/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-29/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-29/policy)

> Projects: 17 | Active today: 0 | Stable releases: 0 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-29 06:56 UTC

---

> 🚨 [Mistral AI discloses breach, asks users to rotate credentials](https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/) · bleepingcomputer.com · 2026-12-28<br>Who is affected: “Paris-based artificial intelligence (AI) company Mistral AI notified customers of a security breach after attackers accessed their Vibe sandboxes in early November.” What to do: “Mistral began emailing affected customers on December 24, urging them to revoke or rotate any secrets or credentials that may have been stored in their temporary Vibe environments.”

## Highlights

- Kafka brokers using SASL/OAUTHBEARER with the default validator on kafka-clients 4.1.0–4.2.1 or 4.3.0 may accept unsigned JWTs; update to 4.2.2 or 4.3.1.
- Kafka deployments on kafka-clients 2.4.0–4.2.1 or 4.3.0–4.3.1 are affected by broker OutOfMemoryError; update to 4.2.2 or 4.3.2.
- orjson users on versions 3.10.6–3.13.0 are affected by a critical out-of-bounds write in the compact serializer; no fixed version is available yet.

---

## Security advisories

| Date | Item | Severity | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-23 | 🔓 [Apache Kafka generated protocol readers allow excessive array preallocation](https://github.com/advisories/GHSA-ppj6-m59w-vr92) (CVE-2026-111108) | Critical | Update kafka-clients to 4.2.2 (affected: `>= 3.3.0, < 4.2.2`) or 4.3.2 (affected: `>= 4.3.0, < 4.3.2`). Apache Kafka's code-generated protocol readers pre-size an array's collection from the element count declared by the sender. That count is checked only against the bytes remaining in the request buffer, which assumes about one byte per element; because most elements need several bytes, a request can declare far more elements than the buffer holds and still pass. |
| 2026-12-23 | 🔓 [Apache Kafka: Broker OutOfMemoryError via tagged-field allocation amplification in flexible protocol request parsing](https://github.com/advisories/GHSA-7xcv-9qfj-9q57) (CVE-2026-111115) | Critical | Update kafka-clients to 4.2.2 (affected: `>= 2.4.0, < 4.2.2`) or 4.3.2 (affected: `>= 4.3.0, < 4.3.2`). Apache Kafka's code-generated readers for flexible protocol versions read a tagged-field count declared by the sender and retain a RawTaggedField object for each unknown field. That count was bounded only by the outer request frame size (socket.request.max.bytes); it was not checked against the remaining buffer bytes or capped. |
| 2026-12-23 | 🔓 [Apache Kafka OAUTHBEARER default validator may accept unsigned JWTs](https://github.com/advisories/GHSA-j27v-m9ww-p89m) (CVE-2026-110985) | Critical | Update kafka-clients to 4.2.2 (affected: `>= 4.1.0, < 4.2.2`) or 4.3.1 (affected: `>= 4.3.0, < 4.3.1`). A Kafka broker using SASL/OAUTHBEARER with the default validator (sasl.oauthbearer.jwt.validator.class=DefaultJwtValidator) selects its implementation from configuration. When sasl.oauthbearer.jwks.endpoint.url is set, the validator verifies the JWT signature. |
| 2026-12-22 | 🔓 [orjson: compact serializer can write past the output buffer when closing nested arrays](https://github.com/advisories/GHSA-x24x-6cph-g679) (CVE-2026-120506) | Critical | No fixed version of orjson yet (affected: `>= 3.10.6, <= 3.13.0`). Out-of-bounds write in the compact serializer of orjson. In affected releases through 3.11.9 the flaw is in Formatter::end_array; in versions 3.12.0 and 3.13.0 it is in CompactFormatter::array_close. |
| 2026-12-22 | 🔓 [orjson can reuse the wrong JSON object key after a hash collision](https://github.com/advisories/GHSA-8w9h-qcf8-jg86) (CVE-2026-111182) | High | No fixed version of orjson yet (affected: `>= 2.0.10, <= 3.13.0`). Affects orjson 2.0.10 through 3.13.0. orjson.loads() caches JSON object keys by their 64-bit hashes. Releases beginning with 3.10.6 use XXH3, while earlier releases use WyHash or AHash; none of these hash functions are cryptographically secure. In all affected versions, the decoder reuses a cached key on a hash match without comparing the key strings. |

*Also new:* 🔓 [orjson: Heap buffer overflow in orjson.dumps() when serializing strings followed by numbers](https://github.com/advisories/GHSA-gxwc-9pfr-x84p) (CVE-2026-111186)

---

Nothing new from Open-source stack ([dbt Core](https://github.com/dbt-labs/dbt), [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [DuckDB](https://github.com/duckdb/duckdb), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Apache Spark](https://github.com/apache/spark), [Apache Arrow](https://github.com/apache/arrow), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)) today.

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*