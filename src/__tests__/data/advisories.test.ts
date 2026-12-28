import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdvisoryPackage } from "../../core/config.ts";
import { fetchAdvisories, unshownAdvisories, type Advisory } from "../../data/advisories.ts";

// GitHub's answer for these three packages, 2026-12-28, without the fields the code does not read.
const ANSWER = fs.readFileSync(
  new URL("../fixtures/advisories-2026-12-22.json", import.meta.url).pathname,
  "utf-8",
);
const PACKAGES: AdvisoryPackage[] = [
  { ecosystem: "pip", name: "mlflow", page: "data-platforms" },
  { ecosystem: "pip", name: "snowflake-connector-python", page: "data-platforms" },
  { ecosystem: "maven", name: "net.snowflake:snowflake-jdbc", page: "data-platforms" },
  { ecosystem: "pip", name: "orjson", page: "data-stack" },
];

afterEach(() => {
  vi.restoreAllMocks();
});

const answer = (body: string, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(body, { status }));

/** An answer with one advisory on the given packages: name, affected range and first fixed version. */
const answerWith = (affected: [string, string, string | null][], description: string | null = null) =>
  answer(
    JSON.stringify([
      {
        ghsa_id: "GHSA-a",
        cve_id: null,
        html_url: "https://github.com/advisories/GHSA-a",
        summary: "Leaks | much",
        description,
        severity: "high",
        github_reviewed_at: "2026-12-22T10:00:00Z",
        withdrawn_at: null,
        vulnerabilities: affected.map(([name, range, fixed]) => ({
          package: { ecosystem: "pip", name },
          vulnerable_version_range: range,
          first_patched_version: fixed,
        })),
      },
    ]),
  );
const stepFor = async (...names: string[]): Promise<string | undefined> => {
  const packages = names.map((name): AdvisoryPackage => ({ ecosystem: "pip", name, page: "data-stack" }));
  return (await fetchAdvisories(packages, "2026-12-23")).advisories[0]?.step;
};

describe("fetchAdvisories", () => {
  it("asks once for every package and keeps the high and critical ones reviewed in the last 7 days", async () => {
    const fetchSpy = answer(ANSWER);
    const { advisories, fetchSuccess } = await fetchAdvisories(PACKAGES, "2026-12-23");

    expect(fetchSuccess).toBe(true);
    expect(fetchSpy).toHaveBeenCalledOnce();
    const url = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/advisories");
    expect(url.searchParams.get("affects")).toBe(
      "mlflow,snowflake-connector-python,net.snowflake:snowflake-jdbc,orjson",
    );
    expect(url.searchParams.get("updated")).toBe(">=2026-12-16");
    // Left out: the withdrawn duplicate, orjson's medium one, and MLflow's of August that was edited in December.
    expect(advisories.map((a) => [a.id, a.page, a.severity, a.date])).toEqual([
      ["advisory:GHSA-x24x-6cph-g679", "data-stack", "critical", "2026-12-22"],
      ["advisory:GHSA-q57w-g8rw-8595", "data-platforms", "high", "2026-12-22"],
      ["advisory:GHSA-28fh-3wp4-rx6v", "data-platforms", "high", "2026-12-22"],
    ]);
  });

  it("says what to update to, for the listed packages only, then what is wrong", async () => {
    answer(ANSWER);
    const { advisories } = await fetchAdvisories(PACKAGES, "2026-12-23");
    const step = (id: string) => advisories.find((a) => a.id === `advisory:${id}`)?.step;
    expect(step("GHSA-q57w-g8rw-8595")).toBe(
      "Update snowflake-connector-python to 4.7.3 (affected: `>= 3.14.1, < 4.7.3`) and snowflake-jdbc to 4.3.4 " +
        "(affected: `>= 3.24.0, < 4.3.4`). In affected Snowflake drivers, WORKLOAD_IDENTITY authentication requests a cloud " +
        "workload-identity token and attaches it to the login request without verifying that the configured host is a " +
        "Snowflake endpoint. An attacker who can modify the connection configuration can cause the driver to mint a " +
        "fresh attestation and send it to a host they control.",
    );
    expect(step("GHSA-x24x-6cph-g679")).toMatch(
      /^No fixed version of orjson yet \(affected: `>= 3\.10\.6, <= 3\.13\.0`\)\. Out-of-bounds write in the compact serializer of orjson\./,
    );
  });

  it("joins the packages with one fix, and reads the Summary section of an advisory with headings", async () => {
    answerWith(
      [
        ["apache-airflow", "< 3.2.2", "3.2.2"],
        ["apache-airflow-core", "< 3.2.2", "3.2.2"],
      ],
      "### Affected\nAll of it.\n\n### Summary\n\nThe [API](https://x.example) shows `secrets`.\n\n```py\ncode\n```\n\n### Impact\nBad.",
    );
    expect(await stepFor("apache-airflow", "apache-airflow-core")).toBe(
      "Update apache-airflow and apache-airflow-core to 3.2.2 (affected: `< 3.2.2`). The API shows `secrets`.",
    );
  });

  // GHSA-ppj6-m59w-vr92 of 2026-12-23: "to 4.2.2 … and to 4.3.2" asked a reader to do both.
  it("gives the fixes of one package's release lines as a choice", async () => {
    answerWith([
      ["kafka-clients", ">= 3.3.0, < 4.2.2", "4.2.2"],
      ["kafka-clients", ">= 4.3.0, < 4.3.2", "4.3.2"],
      ["kafka_2.13", ">= 3.3.0, < 4.2.2", "4.2.2"],
      ["kafka_2.13", ">= 4.3.0, < 4.3.2", "4.3.2"],
      ["kafka_2.12", ">= 3.3.0, < 4.2.2", "4.2.2"],
      ["kafka_2.12", ">= 3.3.0, <= 3.9.2", null],
    ]);
    expect(await stepFor("kafka-clients", "kafka_2.13", "kafka_2.12")).toBe(
      "Update kafka-clients and kafka_2.13 to 4.2.2 (affected: `>= 3.3.0, < 4.2.2`) or 4.3.2 (affected: `>= 4.3.0, < 4.3.2`) " +
        "and kafka_2.12 to 4.2.2 (affected: `>= 3.3.0, < 4.2.2`). " +
        "No fixed version of kafka_2.12 yet (affected: `>= 3.3.0, <= 3.9.2`).",
    );
  });

  it("matches the ecosystem too: npm has other packages by these names", async () => {
    answer(ANSWER);
    const npm: AdvisoryPackage[] = [{ ecosystem: "npm", name: "mlflow", page: "data-platforms" }];
    expect((await fetchAdvisories(npm, "2026-12-23")).advisories).toEqual([]);
  });

  it("asks nothing without packages, and gives none, logged, when GitHub refuses", async () => {
    const fetchSpy = answer("no", 403);
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await fetchAdvisories([], "2026-12-23")).toEqual({ advisories: [], fetchSuccess: true });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await fetchAdvisories(PACKAGES, "2026-12-23")).toEqual({ advisories: [], fetchSuccess: false });
    expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/\[advisories\] WARN .*403/));
  });

  it("warns when the answer is as long as GitHub gives, as advisories can be missing", async () => {
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    const [first] = JSON.parse(ANSWER) as object[];
    answer(JSON.stringify(Array.from({ length: 99 }, () => first)));
    await fetchAdvisories(PACKAGES, "2026-12-23");
    expect(warnings).not.toHaveBeenCalled();
    answer(JSON.stringify(Array.from({ length: 100 }, () => first)));
    expect((await fetchAdvisories(PACKAGES, "2026-12-23")).fetchSuccess).toBe(true);
    expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/\[advisories\] WARN .*100/));
  });
});

describe("unshownAdvisories", () => {
  it("leaves out one an earlier report showed and keeps today's for a re-run", () => {
    const [a, b, c] = ["a", "b", "c"].map((id) => ({ id: `advisory:${id}` }) as Advisory);
    const reported = { "advisory:a": "2026-12-22", "advisory:b": "2026-12-23" };
    expect(unshownAdvisories([a!, b!, c!], reported, "2026-12-23")).toEqual([b, c]);
  });
});
