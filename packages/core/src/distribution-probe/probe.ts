import factory from 'rdf-ext';
import type {
  BlankNode,
  DatasetCore,
  NamedNode,
  Quad,
  Term,
} from '@rdfjs/types';
import { Distribution } from '@lde/dataset';
import { probeMany } from '@lde/distribution-probe';
import {
  DataDumpProbeResult,
  SparqlProbeResult,
} from '@lde/distribution-probe';
import type { ProbeResultType } from '@lde/distribution-probe';
import { probeResultToVerdict } from '@lde/distribution-health';
import type { ValidityVerdict } from '@lde/distribution-health';
import { sourceFingerprint } from '@lde/pipeline';
import { dcat, dct, rdf, xsd } from '../query.ts';
import { isDeterministicFailure } from '../constants.ts';
import { shacl } from '../validator.ts';
import { classify, ndeProbe, probeOutcomes } from './outcomes.ts';
import type { ProbeVerdict } from './outcomes.ts';
import type {
  DistributionHealthRecord,
  DistributionHealthStore,
} from '../distribution-health-store.ts';
import type {
  DistributionValidityMeasurement,
  DistributionValidityStore,
} from '../distribution-validity-store.ts';
import { distributionValidityQuads } from '../distribution-validity.ts';

const schema = (property: string): NamedNode =>
  factory.namedNode(`https://schema.org/${property}`);

const SPARQL_PROTOCOL_URL = 'https://www.w3.org/TR/sparql11-protocol/';
const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Minimal structural logger used to report skipped probes. Compatible with a pino logger,
 * so callers can pass their existing logger without core depending on pino.
 */
export interface ProbeLogger {
  warn(message: string): void;
}

/**
 * The sh:severity at which each probe check reports a failure. The reachability and format-match
 * severities are read from the SHACL shapes (see {@link readProbeSeverities}) so the requirements
 * graph is the single source of truth: bumping a shape from sh:Warning to sh:Violation changes
 * runtime behaviour — a Warning informs without invalidating the dataset, a Violation invalidates
 * it – with no code change here. Two outcomes are always a sh:Warning instead, on every path
 * (see {@link severityOf}): an HTTP 429, and an HTTP 401/403 on a dataset that declares restricted
 * access.
 */
export interface ProbeSeverities {
  /** Reachability failures: network error, 4xx/5xx, SPARQL or RDF-parse failures, empty body. */
  reachable: NamedNode;
  /** The server Content-Type does not match the declared media type. */
  formatMatch: NamedNode;
}

/**
 * Notified as the probe stage advances: `completed` of `total` distinct endpoints probed. Fired
 * once with `(0, total)` before the first probe so a caller can show a determinate indicator from
 * the start, then once after each probe settles, ending at `(total, total)`. `total` counts only
 * the endpoints actually probed (representatives with a parsable URL), not synthetic candidates.
 */
export type ProbeProgressListener = (completed: number, total: number) => void;

/**
 * Optional timing/counters sink populated by {@link DistributionProbeStage.run}. It lets a caller
 * (the crawler) attribute how long a validation spent on the network (probeMany) versus the
 * health/validity store writes, without the stage depending on a logger. Durations are whole
 * milliseconds; fields are left unset when the stage does no probing (no distributions).
 */
export interface ProbeTiming {
  /** Wall-clock spent in probeMany – the network fan-out across distribution endpoints. */
  networkMs?: number;
  /** Wall-clock spent evaluating results and writing the health/validity records. */
  storeWriteMs?: number;
  /** Distinct endpoints actually probed over the network (after dedup and the maxProbes cap). */
  endpointsProbed?: number;
  /** Distinct endpoints dropped because they exceeded the maxProbes cap. */
  endpointsSkippedBeyondCap?: number;
  /** Probed endpoints whose verdict was a failure. */
  endpointsFailed?: number;
}

export interface DistributionProbeStageOptions {
  /**
   * When set, each failing probe is assessed against this store and emitted only once the
   * firstFailureAt timestamp is older than failureStreakMaxAgeMs; transient blips are
   * suppressed. When null, every failure is emitted (the registration path). Either way the
   * severity of an emitted result is governed by {@link severities}, not by this store.
   */
  healthStore?: DistributionHealthStore | null;
  /**
   * Per-probe timeout in milliseconds. Defaults to 5000.
   */
  timeoutMs?: number;
  /**
   * Minimum age of a failure streak (ms) before the health store stops suppressing a failing
   * probe and lets it be emitted. Operators tune this relative to crawl cadence. Default 7 days.
   */
  failureStreakMaxAgeMs?: number;
  /**
   * Maximum number of distribution probes to run in parallel across all hosts. Bounded
   * because a dataset can declare thousands of distributions and an unbounded fan-out
   * exhausts sockets, buffers too many response bodies, and starves the event loop. The
   * per-host burst that trips a server's rate limiter is bounded separately by
   * {@link probePerHostConcurrency}. Default 20.
   */
  probeConcurrency?: number;
  /**
   * Maximum number of probes to run in parallel against a single host, beneath the global
   * {@link probeConcurrency} cap. Bounded to be a polite client: a catalogue commonly declares
   * many distributions on one host (e.g. a download endpoint per named graph), and firing the
   * full global pool at one server trips its rate limiter (HTTP 429). Passed through to
   * @lde/distribution-probe's probeMany. Default 4.
   */
  probePerHostConcurrency?: number;
  /**
   * Maximum number of distinct distribution endpoints to probe per dataset, applied after
   * candidates are coalesced by probe target. Bounded because a single dataset can declare
   * tens of thousands of distributions; probing every endpoint stalls a crawl pass for hours.
   * Endpoints beyond the cap are skipped (and logged), never silently dropped. Default 100.
   */
  maxProbes?: number;
  /**
   * Optional logger used to report how many distinct endpoints were skipped once the
   * maxProbes cap is reached. When omitted, skipped probes are still bounded but not reported.
   */
  logger?: ProbeLogger | null;
  /**
   * The sh:severity emitted for each probe check. Pass the shapes-derived severities from
   * {@link readProbeSeverities} (as the crawler does) to let the requirements graph govern
   * severity. Omit it to emit every failure at sh:Violation — SHACL's own default severity —
   * regardless of the shapes; this is the strict mode the registration API uses so a faulty
   * distribution invalidates the dataset.
   */
  severities?: ProbeSeverities;
  /**
   * When set, the shallow RDF-validity verdict derived from each data-dump probe is recorded
   * as a DQV/PROV quality measurement in this store (the validity rail, PRD #2103). Both valid
   * and invalid verdicts are recorded, per distribution attempted, independent of the dataset's
   * overall outcome. When null (the registration API path), no measurement is persisted; instead
   * an invalid verdict surfaces as a sh:Violation in the returned report so registration rejects.
   */
  validityStore?: DistributionValidityStore | null;
  /**
   * IRI of the software credited as the producer (prov:wasAssociatedWith) of the validity
   * verdicts this stage records. Defaults to the Dataset Register crawler.
   */
  producerAgent?: string;
}

const DEFAULT_FAILURE_STREAK_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_PROBE_CONCURRENCY = 20;
const DEFAULT_PROBE_PER_HOST_CONCURRENCY = 4;
const DEFAULT_MAX_PROBES = 100;
const DEFAULT_PRODUCER_AGENT =
  'https://datasetregister.netwerkdigitaalerfgoed.nl/#crawler';

export interface DistributionCandidate {
  distributionNode: NamedNode | BlankNode;
  urlNode: NamedNode;
  path: NamedNode;
  /**
   * The LDE Distribution this candidate probes, built once so the dedup key and the probe
   * agree by construction. Null when the access URL is not a parsable URL.
   */
  distribution: Distribution | null;
  /**
   * True when the distribution’s dataset declares dct:accessRights RESTRICTED or NON_PUBLIC, the
   * DCAT-AP-NL way to say that not everyone may retrieve its data.
   */
  restrictedAccess: boolean;
}

/**
 * Probes every distribution URL in the input graph and emits sh:ValidationResult triples
 * describing reachability and content-type-match failures. Results are merged into a
 * dataset the caller can concatenate with a SHACL validation report.
 */
export class DistributionProbeStage {
  private readonly healthStore: DistributionHealthStore | null;
  private readonly validityStore: DistributionValidityStore | null;
  private readonly producerAgent: string;
  private readonly timeoutMs: number;
  private readonly failureStreakMaxAgeMs: number;
  private readonly probeConcurrency: number;
  private readonly probePerHostConcurrency: number;
  private readonly maxProbes: number;
  private readonly logger: ProbeLogger | null;
  private readonly severities: ProbeSeverities;

  public constructor(options: DistributionProbeStageOptions = {}) {
    this.healthStore = options.healthStore ?? null;
    this.validityStore = options.validityStore ?? null;
    this.producerAgent = options.producerAgent ?? DEFAULT_PRODUCER_AGENT;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.failureStreakMaxAgeMs =
      options.failureStreakMaxAgeMs ?? DEFAULT_FAILURE_STREAK_MAX_AGE_MS;
    this.probeConcurrency =
      options.probeConcurrency ?? DEFAULT_PROBE_CONCURRENCY;
    this.probePerHostConcurrency =
      options.probePerHostConcurrency ?? DEFAULT_PROBE_PER_HOST_CONCURRENCY;
    this.maxProbes = options.maxProbes ?? DEFAULT_MAX_PROBES;
    this.logger = options.logger ?? null;
    this.severities = options.severities ?? {
      reachable: shacl('Violation'),
      formatMatch: shacl('Violation'),
    };
  }

  public async run(
    input: DatasetCore,
    onProgress?: ProbeProgressListener,
    timing?: ProbeTiming,
  ): Promise<Quad[]> {
    const candidates = collectDistributions(input);
    if (candidates.length === 0) return [];

    // Distributions frequently resolve to the same probe: a dataset commonly declares
    // one SPARQL endpoint across many distributions that differ only by a #query
    // fragment (which fetch() strips before the request) or by legacy dcat:mediaType
    // vs. dct:conformsTo. Probing each separately reissues an identical query and trips
    // the host's rate limiter, so we coalesce candidates into one probe per endpoint and
    // reuse the verdict for every member.
    const allGroups = groupByProbeTarget(candidates);

    // Cap the number of distinct endpoints probed. Dedup runs first so the cap is spent on
    // genuinely different endpoints, never on duplicates; a dataset can declare tens of
    // thousands of distributions and probing every endpoint stalls a crawl pass for hours.
    const groups = allGroups.slice(0, this.maxProbes);
    const skipped = allGroups.length - groups.length;
    if (timing) timing.endpointsSkippedBeyondCap = skipped;
    if (skipped > 0) {
      this.logger?.warn(
        `Probing ${groups.length} of ${allGroups.length} distinct distribution endpoints; skipped ${skipped} beyond the cap of ${this.maxProbes}`,
      );
    }

    // Probe every distinct endpoint — bounding total fan-out and the per-host burst so a
    // catalogue with many distributions on one server does not trip its rate limiter — then
    // evaluate each result into a verdict (and health/validity records).
    const evaluated = await this.probeGroups(groups, onProgress, timing);
    if (timing) {
      // Count failures only among network-probed endpoints (those with a parsable
      // URL), so endpointsFailed can never exceed endpointsProbed. Groups whose
      // access URL does not parse never reach the network and are excluded from
      // both counts.
      timing.endpointsFailed = evaluated.filter(
        (entry, index) =>
          groups[index].representative.distribution !== null &&
          !entry.verdict.success,
      ).length;
    }

    const quads: Quad[] = [];
    for (let index = 0; index < groups.length; index++) {
      const { members } = groups[index];
      const { verdict, record, validityVerdict } = evaluated[index];

      for (const member of members) {
        if (!verdict.success) {
          quads.push(
            ...emitProbeResult(member, verdict, record, this.severities),
          );
        }
        // When validity is not being persisted (the registration path), an
        // invalid shallow verdict surfaces as a sh:Violation so registration
        // rejects the distribution with the parse reason. When a validity store
        // is configured (the crawler path) the verdict is recorded as a DQV
        // measurement instead (see probeCandidate). Keying on validityStore —
        // not healthStore — keeps "record vs reject" a single, coherent choice.
        if (
          this.validityStore === null &&
          validityVerdict !== null &&
          !validityVerdict.valid
        ) {
          quads.push(...emitValidityViolation(member, validityVerdict));
        }
      }
    }

    return quads;
  }

  private async probeGroups(
    groups: ProbeGroup[],
    onProgress?: ProbeProgressListener,
    timing?: ProbeTiming,
  ): Promise<EvaluatedProbe[]> {
    // Probe the representatives that have a parsable URL via probeMany, which bounds total
    // fan-out (probeConcurrency) and the per-host burst (probePerHostConcurrency). A
    // representative without a Distribution never reaches the network and is evaluated
    // synthetically. Opt into shallow RDF body validation — @lde/distribution-probe makes it
    // opt-in (reachability is settled from the response alone by default) — so an empty or
    // unparseable data-dump body yields a failureReason that feeds the validity rail and the
    // registration-path sh:Violation.
    const probeable = groups
      .map((group, index) => ({
        index,
        distribution: group.representative.distribution,
      }))
      .filter(
        (entry): entry is { index: number; distribution: Distribution } =>
          entry.distribution !== null,
      );
    if (timing) timing.endpointsProbed = probeable.length;
    // Announce the total up front — probeMany only reports after each probe settles — so a caller
    // can render a determinate indicator from 0 before the first endpoint responds.
    onProgress?.(0, probeable.length);
    const networkStart = performance.now();
    const results = await probeMany(
      probeable.map((entry) => entry.distribution),
      {
        timeoutMs: this.timeoutMs,
        validateRdfContent: true,
        concurrency: this.probeConcurrency,
        perHostConcurrency: this.probePerHostConcurrency,
        onProgress,
      },
    );
    if (timing) timing.networkMs = Math.round(performance.now() - networkStart);
    const resultByGroup: (ProbeResultType | null)[] = new Array(
      groups.length,
    ).fill(null);
    probeable.forEach((entry, position) => {
      resultByGroup[entry.index] = results[position];
    });

    // Evaluate each probe into a verdict (and health/validity records), then write the records
    // of the whole batch at once. The store’s cost is per update request, not per triple – QLever
    // handles updates one at a time and each takes longer as the day’s updates pile up – so the
    // existing health records are read in one query and each rail is written in one update,
    // rather than one per endpoint.
    const storeWriteStart = performance.now();
    const existingHealth = await this.fetchExistingHealth(groups);
    const evaluated = groups.map((group, index) =>
      this.evaluateProbe(
        group.representative,
        resultByGroup[index],
        existingHealth,
      ),
    );
    // The reachability rail is authoritative and written first; the validity rail is best-effort
    // enrichment recorded afterwards.
    await this.writeHealth(evaluated);
    await this.writeValidity(evaluated);
    if (timing) {
      timing.storeWriteMs = Math.round(performance.now() - storeWriteStart);
    }
    return evaluated;
  }

  /**
   * Fetch the stored health records for every probeable group in one query, keyed by canonical
   * probe URL. Returns an empty map when no health store is configured (the registration API path),
   * so {@link evaluateProbe} treats every endpoint as unseen; returns null when the read itself
   * failed, so {@link evaluateProbe} skips the health write rather than overwriting state it could
   * not read.
   */
  private async fetchExistingHealth(
    groups: ProbeGroup[],
  ): Promise<Map<string, DistributionHealthRecord> | null> {
    const store = this.healthStore;
    if (store === null) return new Map();
    const urls = new Map<string, URL>();
    for (const group of groups) {
      const { distribution } = group.representative;
      if (distribution !== null) {
        const probeUrl = canonicalProbeUrl(distribution.accessUrl);
        urls.set(probeUrl.toString(), probeUrl);
      }
    }
    if (urls.size === 0) return new Map();
    try {
      return await store.getMany([...urls.values()]);
    } catch (error) {
      // A health-store read outage must not fail the whole batch — nor corrupt state. Return null
      // so evaluateProbe skips the health write: probe verdicts still emit, but a failing endpoint's
      // persisted streak (firstFailureAt/consecutiveFailures) is left intact rather than overwritten
      // with a reset record — which would also flip a broken distribution back to healthy through
      // the grace window. The per-endpoint read this replaced threw before its write, same effect.
      this.logger?.warn(
        `Failed to read distribution health, skipping health writes this batch: ${String(error)}`,
      );
      return null;
    }
  }

  /**
   * Turn one probe result into a verdict plus the health record and validity verdict it implies.
   * Writes nothing: {@link writeHealth} and {@link writeValidity} persist the whole batch.
   */
  private evaluateProbe(
    candidate: DistributionCandidate,
    result: ProbeResultType | null,
    existingHealth: Map<string, DistributionHealthRecord> | null,
  ): EvaluatedProbe {
    const { distribution } = candidate;
    if (distribution === null || result === null) {
      return failedEvaluation(
        `Distribution access URL is not a valid URL: ${candidate.urlNode.value}`,
      );
    }

    // An error while evaluating one endpoint must not reject the whole batch: isolate it and
    // surface it as a NetworkError for that endpoint only.
    try {
      const verdict = classify(result);

      // The source-change fingerprint is the shared key across both rails: it is
      // recorded on the reachability health record and on the validity
      // measurement, so the staleness gate can match them by value.
      const fingerprint =
        result instanceof SparqlProbeResult
          ? SPARQL_FINGERPRINT
          : sourceFingerprint(distribution, result);
      const validityVerdict = hasValidityRail(result)
        ? probeResultToVerdict(result, fingerprint)
        : null;

      const probeUrl = canonicalProbeUrl(distribution.accessUrl);

      // Skip the health write when there is no store (registration API path) or the batched read
      // failed (existingHealth === null) – in the latter case writing would reset streaks we could
      // not read. The probe verdict below is still authoritative from the live probe.
      const health =
        this.healthStore === null || existingHealth === null
          ? null
          : this.nextHealth(
              probeUrl,
              verdict,
              fingerprint,
              existingHealth.get(probeUrl.toString()) ?? null,
            );
      const record = health?.record ?? null;

      return {
        verdict:
          record === null ? verdict : this.applyPromotion(verdict, record),
        record,
        validityVerdict,
        healthWrite: health?.needsWrite ? health.record : null,
        // The validity rail is independent of the health-write dedup: a source can keep the same
        // reachability outcome and fingerprint (date|size) while its RDF body validity changes
        // (e.g. a Content-Type flip makes a dump unparseable). So the validity write is due on
        // every probe, never gated on whether the health record is rewritten. A data dump or
        // SPARQL endpoint without a verdict gets an empty measurement, which clears the stored
        // one – so a named graph that has since been filled no longer shows as empty.
        validityWrite:
          validityVerdict !== null
            ? {
                accessUrl: probeUrl,
                quads: distributionValidityQuads(validityVerdict, {
                  distributionUrl: probeUrl.toString(),
                  generatedAt: new Date(),
                  producer: this.producerAgent,
                }),
              }
            : hasValidityRail(result)
              ? { accessUrl: probeUrl, quads: [] }
              : null,
      };
    } catch (reason) {
      this.logger?.warn(
        `Failed to evaluate the probe of ${distribution.accessUrl.toString()}: ${String(reason)}`,
      );
      return failedEvaluation(String(reason));
    }
  }

  /**
   * Persist the health records of a batch in one update. A store failure must not reject the
   * batch: every endpoint whose record could not be written surfaces as a NetworkError instead,
   * as it did when each record was written on its own. Its validity write still goes ahead.
   */
  private async writeHealth(evaluated: EvaluatedProbe[]): Promise<void> {
    const store = this.healthStore;
    if (store === null) return;
    // Keyed by URL: two groups can share a canonical probe URL, and one subject must not get the
    // triples of two records.
    const records = new Map<string, DistributionHealthRecord>();
    for (const { healthWrite } of evaluated) {
      if (healthWrite !== null) {
        records.set(healthWrite.url.toString(), healthWrite);
      }
    }
    if (records.size === 0) return;
    try {
      await store.storeMany([...records.values()]);
    } catch (reason) {
      evaluated.forEach((entry, index) => {
        if (entry.healthWrite !== null) {
          evaluated[index] = {
            ...failedEvaluation(String(reason)),
            validityWrite: entry.validityWrite,
          };
        }
      });
    }
  }

  /**
   * Persist the shallow validity verdicts of a batch as DQV/PROV measurements (both valid and
   * invalid, per distribution attempted) in one update. No-op when no validity store is
   * configured (the registration API path, which instead emits a sh:Violation).
   * When a probe carried no validity signal (probeResultToVerdict returned
   * null) the measurement is cleared for a data dump or SPARQL endpoint – so a
   * verdict that disappears (e.g. a dump that grew past the parse limit, or a
   * named graph that was filled) does not leave a stale measurement behind –
   * and skipped for a network failure, which never has a measurement.
   * Best-effort: a store failure is logged, never thrown, so the reachability
   * rail is unaffected.
   */
  private async writeValidity(evaluated: EvaluatedProbe[]): Promise<void> {
    const store = this.validityStore;
    if (store === null) return;
    const writes = evaluated
      .map(({ validityWrite }) => validityWrite)
      .filter(
        (write): write is DistributionValidityMeasurement => write !== null,
      );
    // Keyed by URL for the same reason as the health records. Clears go in first, so when two
    // groups share a URL a measurement replaces a clear rather than the other way round.
    const measurements = new Map(
      [
        ...writes.filter((write) => write.quads.length === 0),
        ...writes.filter((write) => write.quads.length > 0),
      ].map((write) => [write.accessUrl.toString(), write]),
    );
    try {
      await store.storeMany([...measurements.values()]);
    } catch (error) {
      this.logger?.warn(
        `Failed to record distribution validity for ${[...measurements.keys()].join(', ')}: ${String(error)}`,
      );
    }
  }

  private nextHealth(
    probeUrl: URL,
    verdict: ProbeVerdict,
    fingerprint: string | null,
    existing: DistributionHealthRecord | null,
  ): { record: DistributionHealthRecord; needsWrite: boolean } {
    const now = new Date();

    const record: DistributionHealthRecord = verdict.success
      ? {
          url: probeUrl,
          lastProbedAt: now,
          lastOutcome: null,
          lastSuccessAt: now,
          firstFailureAt: null,
          consecutiveFailures: 0,
          sourceFingerprint: fingerprint,
        }
      : {
          url: probeUrl,
          lastProbedAt: now,
          lastOutcome: verdict.outcome,
          lastSuccessAt: existing?.lastSuccessAt ?? null,
          firstFailureAt: existing?.firstFailureAt ?? now,
          consecutiveFailures: (existing?.consecutiveFailures ?? 0) + 1,
          sourceFingerprint: fingerprint,
        };

    // Dedup the store write. The register re-probes every distribution each crawl, but the health
    // record only carries new signal when the reachability outcome or the source fingerprint
    // changes. Otherwise the write is pure churn – a DELETE+INSERT on QLever, the dominant
    // per-registration cost. Skip it while the record is unchanged, refreshing at most once per
    // HEALTH_REWRITE_MAX_STALENESS_MS so lastProbedAt (surfaced as the distribution's last-checked
    // time) never drifts further than that.
    return {
      record,
      needsWrite:
        existing === null || healthRecordNeedsWrite(existing, record, now),
    };
  }

  private applyPromotion(
    verdict: ProbeVerdict,
    record: DistributionHealthRecord,
  ): ProbeVerdict {
    if (verdict.success) return verdict;

    // Deterministic content defects (empty body, unparseable graph, wrong or
    // missing Content-Type) cannot change by waiting, so surface them within one
    // probe cycle. Only transient reachability failures ride out the grace window.
    // A failure verdict always carries an outcome (classify never returns null on
    // failure), so the assertion is safe.
    if (isDeterministicFailure(verdict.outcome!.value)) return verdict;

    const streakAgeMs =
      record.firstFailureAt === null
        ? 0
        : Date.now() - record.firstFailureAt.getTime();

    const persistent = streakAgeMs >= this.failureStreakMaxAgeMs;

    return persistent ? verdict : { ...verdict, success: true };
  }
}

// An unchanged health record is rewritten at most this often, purely to keep lastProbedAt (the
// distribution's last-checked time) reasonably fresh. Bounding staleness by elapsed time rather
// than a calendar day keeps it correct regardless of the viewer's timezone.
const HEALTH_REWRITE_MAX_STALENESS_MS = 12 * 60 * 60 * 1000;

/**
 * Whether a freshly built health record must be persisted, or is redundant with the stored one. A
 * write is warranted when the reachability outcome or the source fingerprint changed (genuinely new
 * signal), or when the stored probe is older than {@link HEALTH_REWRITE_MAX_STALENESS_MS} – so
 * lastProbedAt does not drift. `lastProbedAt` and `consecutiveFailures` churn on every probe and, on
 * their own, are not worth a QLever DELETE+INSERT.
 */
function healthRecordNeedsWrite(
  existing: DistributionHealthRecord,
  next: DistributionHealthRecord,
  now: Date,
): boolean {
  const outcomeChanged =
    (existing.lastOutcome?.value ?? null) !== (next.lastOutcome?.value ?? null);
  const fingerprintChanged =
    existing.sourceFingerprint !== next.sourceFingerprint;
  const stale =
    now.getTime() - existing.lastProbedAt.getTime() >=
    HEALTH_REWRITE_MAX_STALENESS_MS;
  return outcomeChanged || fingerprintChanged || stale;
}

const probeReachableMarker = ndeProbe('probeReachable');
const probeFormatMatchMarker = ndeProbe('probeFormatMatch');

/**
 * Read the sh:severity declared for the reachability and format-match probe checks from the
 * SHACL shapes graph. A property shape opts a check in by carrying nde-probe:probeReachable or
 * nde-probe:probeFormatMatch; the shape's sh:severity is the severity the probe emits for that
 * check. Falls back to sh:Violation — SHACL's own default when a shape omits sh:severity — when
 * the marker is absent or the marked shapes disagree, so a misconfigured graph fails closed.
 */
export function readProbeSeverities(shaclGraph: DatasetCore): ProbeSeverities {
  return {
    reachable: severityForMarker(shaclGraph, probeReachableMarker),
    formatMatch: severityForMarker(shaclGraph, probeFormatMatchMarker),
  };
}

function severityForMarker(
  shaclGraph: DatasetCore,
  marker: NamedNode,
): NamedNode {
  const declared = new Set<string>();
  for (const quad of shaclGraph) {
    if (!quad.predicate.equals(marker)) continue;
    for (const severityQuad of shaclGraph) {
      if (
        severityQuad.subject.equals(quad.subject) &&
        severityQuad.predicate.equals(shacl('severity')) &&
        severityQuad.object.termType === 'NamedNode'
      ) {
        declared.add(severityQuad.object.value);
      }
    }
  }
  return declared.size === 1
    ? factory.namedNode([...declared][0]!)
    : shacl('Violation');
}

interface ProbeGroup {
  /** The candidate actually probed; its verdict is reused for every member. */
  representative: DistributionCandidate;
  members: DistributionCandidate[];
}

/**
 * Coalesce candidates that resolve to an identical probe so the endpoint is hit once.
 * Candidates keep their own focus node and path, so every member still receives its own
 * sh:ValidationResult — only the network request and verdict are shared.
 */
function groupByProbeTarget(candidates: DistributionCandidate[]): ProbeGroup[] {
  const groups = new Map<string, ProbeGroup>();
  for (const candidate of candidates) {
    const key = probeKey(candidate);
    const existing = groups.get(key);
    if (existing === undefined) {
      groups.set(key, { representative: candidate, members: [candidate] });
    } else {
      existing.members.push(candidate);
    }
  }
  return [...groups.values()];
}

/**
 * Identity of the probe a candidate triggers, derived from the same Distribution that is
 * probed so the key can never disagree with the actual request. A SPARQL endpoint issues
 * an identical request regardless of how it is declared, so it is keyed by URL alone; a
 * data dump negotiates on its media type, so that is part of the key. Fields are joined
 * with a newline, which cannot appear in a URL or media type, so they cannot run together
 * into a colliding key.
 */
function probeKey(candidate: DistributionCandidate): string {
  const { distribution } = candidate;
  if (distribution === null) return `invalid\n${candidate.urlNode.value}`;
  const url = canonicalProbeUrl(distribution.accessUrl).toString();
  return distribution.isSparql()
    ? `sparql\n${url}`
    : `dump\n${url}\n${distribution.mimeType ?? ''}`;
}

/**
 * The URL fetch() actually requests: the fragment is dropped because it is never sent, so
 * distributions that differ only by a #query fragment share one probe and one health record.
 */
export function canonicalProbeUrl(accessUrl: URL): URL {
  const canonical = new URL(accessUrl.toString());
  canonical.hash = '';
  return canonical;
}

/**
 * Collect every distribution URL worth probing.
 *
 * Performance: every lookup goes through `input.match(subject, predicate, null)` rather
 * than iterating the whole graph. The datasets we receive are `@rdfjs/dataset` instances,
 * which maintain a subject/predicate/object index, so each `match()` is O(matches) and the
 * whole pass is O(graph size). A previous version hand-rolled `for (const quad of input)`
 * scans inside the per-distribution helpers, which is O(distributions × graph size) —
 * quadratic — and stalled a crawl pass for ~16 minutes on a 13,789-distribution catalogue.
 *
 * Two tests guard this and MUST keep passing: "collects distributions through the index
 * without scanning the whole dataset" fails if a lookup reverts to iterating the dataset,
 * and "collects a large catalogue in roughly linear time" fails if `match()` ever loses its
 * index. Do not replace these `match()` calls with manual iteration over `input`.
 */
export function collectDistributions(
  input: DatasetCore,
): DistributionCandidate[] {
  const candidates: DistributionCandidate[] = [];
  for (const profile of ['dcat', 'schema'] as const) {
    const distributionPath =
      profile === 'dcat' ? dcat('distribution') : schema('distribution');
    for (const quad of input.match(null, distributionPath, null)) {
      const distributionNode = quad.object;
      if (
        distributionNode.termType !== 'NamedNode' &&
        distributionNode.termType !== 'BlankNode'
      ) {
        continue;
      }
      candidates.push(
        ...candidatesFor(
          input,
          distributionNode,
          profile,
          declaresRestrictedAccess(input, quad.subject),
        ),
      );
    }
  }
  return candidates;
}

/** One probe result evaluated into a verdict, with what its batch still has to persist. */
interface EvaluatedProbe {
  verdict: ProbeVerdict;
  record: DistributionHealthRecord | null;
  validityVerdict: ValidityVerdict | null;
  /** The health record to write: {@link record} when it carries new signal, null otherwise. */
  healthWrite: DistributionHealthRecord | null;
  /**
   * The validity measurement to write: the probe’s verdict, or no quads to clear the stored
   * measurement of a data dump or SPARQL endpoint that produced none.
   */
  validityWrite: DistributionValidityMeasurement | null;
}

/**
 * The source fingerprint the register records for a SPARQL endpoint, on both
 * rails. A live endpoint has no change signal, so `sourceFingerprint` gives
 * `null`, which the staleness gate never treats as fresh. A constant makes the
 * shallow verdict of the latest probe apply until the next one replaces or
 * clears it, and stays stable so it does not defeat the health-write dedup.
 * Only the register reads it; deep verdicts keep a `null` fingerprint and
 * so never match.
 */
const SPARQL_FINGERPRINT = 'sparql';

/**
 * Whether a probe result has a validity measurement that each probe writes or
 * clears: a data dump’s parsed body, or a SPARQL endpoint’s named graph.
 */
function hasValidityRail(
  result: ProbeResultType,
): result is DataDumpProbeResult | SparqlProbeResult {
  return (
    result instanceof DataDumpProbeResult || result instanceof SparqlProbeResult
  );
}

function failedEvaluation(detail: string): EvaluatedProbe {
  return {
    verdict: {
      success: false,
      outcome: probeOutcomes.NetworkError,
      detail,
    },
    record: null,
    validityVerdict: null,
    healthWrite: null,
    validityWrite: null,
  };
}

const restrictedAccessRights = [
  'http://publications.europa.eu/resource/authority/access-right/RESTRICTED',
  'http://publications.europa.eu/resource/authority/access-right/NON_PUBLIC',
];

/**
 * Whether a dataset declares restricted access. Only the declared dct:accessRights counts, never
 * the PUBLIC default the register stores when it is absent.
 */
function declaresRestrictedAccess(input: DatasetCore, dataset: Term): boolean {
  return iriValues(input, dataset, dct('accessRights')).some((accessRights) =>
    restrictedAccessRights.includes(accessRights.value),
  );
}

function candidatesFor(
  input: DatasetCore,
  distributionNode: NamedNode | BlankNode,
  profile: 'dcat' | 'schema',
  restrictedAccess: boolean,
): DistributionCandidate[] {
  const mediaType =
    literalValue(input, distributionNode, dcat('mediaType')) ??
    literalValue(input, distributionNode, dct('format')) ??
    literalValue(input, distributionNode, schema('encodingFormat'));
  // The compression format the register split off the declared media type on
  // ingest (e.g. `application/n-quads+gzip` becomes media type
  // `application/n-quads` plus this gzip compress format). The probe needs it so
  // the content-type check accepts a server that serves the compressed form.
  const compressFormat = literalValue(
    input,
    distributionNode,
    dcat('compressFormat'),
  );
  const conformsTo = declaredConformsTo(input, distributionNode);
  // The register's declared change signals, fed into the source fingerprint so a
  // verdict can be matched against the currently-observed source even before the
  // probe's HTTP Last-Modified / Content-Length are known.
  const modified =
    literalValue(input, distributionNode, dct('modified')) ??
    literalValue(input, distributionNode, schema('dateModified'));
  const byteSize =
    literalValue(input, distributionNode, dcat('byteSize')) ??
    literalValue(input, distributionNode, schema('contentSize'));

  const urlPaths: NamedNode[] =
    profile === 'dcat'
      ? [dcat('accessURL'), dcat('downloadURL')]
      : [schema('contentUrl')];

  // When a DCAT distribution declares a downloadURL, its dcat:mediaType describes that file, and a
  // different accessURL is typically a landing page (DCAT allows this). Such an accessURL is
  // probed for reachability only: holding an HTML landing page to the file’s media type would
  // reject a valid description.
  const downloadUrls = new Set(
    profile === 'dcat'
      ? iriValues(input, distributionNode, dcat('downloadURL')).map((urlTerm) =>
          probeUrlValue(urlTerm.value),
        )
      : [],
  );

  const found: DistributionCandidate[] = [];
  for (const path of urlPaths) {
    for (const urlTerm of iriValues(input, distributionNode, path)) {
      let distribution = toDistribution(
        urlTerm.value,
        mediaType,
        conformsTo,
        compressFormat,
        modified,
        byteSize,
      );
      const isLandingPage =
        path.equals(dcat('accessURL')) &&
        downloadUrls.size > 0 &&
        distribution?.isSparql() === false &&
        !downloadUrls.has(canonicalProbeUrl(distribution.accessUrl).toString());
      if (isLandingPage) {
        // The declared change signals describe the file too, so they stay off the page’s probe.
        distribution = toDistribution(
          urlTerm.value,
          undefined,
          conformsTo,
          undefined,
          undefined,
          undefined,
        );
      }
      found.push({
        distributionNode,
        urlNode: urlTerm,
        path,
        distribution,
        restrictedAccess,
      });
    }
  }
  return found;
}

/** The URL a probe would request for an IRI value, or the raw value when it does not parse. */
function probeUrlValue(value: string): string {
  try {
    return canonicalProbeUrl(new URL(value)).toString();
  } catch {
    return value;
  }
}

function iriValues(
  input: DatasetCore,
  subject: Term,
  predicate: NamedNode,
): NamedNode[] {
  const values: NamedNode[] = [];
  for (const quad of input.match(subject, predicate, null)) {
    if (quad.object.termType === 'NamedNode') {
      values.push(quad.object);
    }
  }
  return values;
}

/**
 * The specifications a distribution declares it conforms to, such as the SPARQL protocol beside
 * an application profile, in any order. Values that are not parsable URLs are dropped.
 */
function declaredConformsTo(input: DatasetCore, distributionNode: Term): URL[] {
  return [
    ...iriValues(input, distributionNode, dct('conformsTo')),
    ...iriValues(input, distributionNode, schema('usageInfo')),
  ].flatMap((term) => (URL.canParse(term.value) ? [new URL(term.value)] : []));
}

function literalValue(
  input: DatasetCore,
  subject: Term,
  predicate: NamedNode,
): string | undefined {
  for (const quad of input.match(subject, predicate, null)) {
    if (
      quad.object.termType === 'Literal' ||
      quad.object.termType === 'NamedNode'
    ) {
      return quad.object.value;
    }
  }
  return undefined;
}

/**
 * Build the Distribution we probe. When no dct:conformsTo is declared, a SPARQL-flavoured
 * media type is mapped to the SPARQL protocol so Distribution.isSparql() recognizes the
 * endpoint — the legacy signal we still honor; modern descriptions declare conformsTo
 * directly. Returns null when the access URL is not a parsable URL, so the caller surfaces
 * a reachability violation instead of throwing.
 */
function toDistribution(
  accessUrl: string,
  mediaType: string | undefined,
  conformsTo: readonly URL[],
  compressFormat: string | undefined,
  modified: string | undefined,
  byteSize: string | undefined,
): Distribution | null {
  let url: URL;
  try {
    url = new URL(accessUrl);
  } catch {
    return null;
  }
  const resolvedConformsTo =
    conformsTo.length === 0 &&
    mediaType !== undefined &&
    /sparql/i.test(mediaType)
      ? [new URL(SPARQL_PROTOCOL_URL)]
      : conformsTo;
  const distribution = new Distribution(url, mediaType, resolvedConformsTo);
  if (compressFormat !== undefined) {
    distribution.compressFormat = compressFormat;
  }
  // A malformed declared value must not become a fingerprint component.
  // sourceFingerprint already drops an Invalid Date, so lastModified is passed
  // through as-is; but its NaN guard only covers the probe's Content-Length, not
  // the declared byteSize fallback, so a non-numeric dcat:byteSize would yield a
  // "<date>|NaN" fingerprint. Guard it here: a non-finite size is left unset.
  if (modified !== undefined) {
    distribution.lastModified = new Date(modified);
  }
  if (byteSize !== undefined) {
    const parsedByteSize = Number(byteSize);
    if (Number.isFinite(parsedByteSize)) {
      distribution.byteSize = parsedByteSize;
    }
  }
  return distribution;
}

/**
 * The probe check a verdict belongs to: a content-type outcome is a format-match failure; every
 * other outcome (unreachable, server error, SPARQL/parse failure) is a reachability failure. The
 * verdict outcome decides this, not the result path, because the path always carries the
 * access/download/content URL — never the media-type property.
 */
function checkKind(verdict: ProbeVerdict): keyof ProbeSeverities {
  const outcome = verdict.outcome;
  if (
    outcome !== null &&
    (outcome.equals(probeOutcomes.ContentTypeMismatch) ||
      outcome.equals(probeOutcomes.ContentTypeMissing))
  ) {
    return 'formatMatch';
  }
  return 'reachable';
}

/**
 * The sh:severity of a failed probe. Two outcomes are not a publisher defect, so they are always a
 * sh:Warning – on the strict registration path too, and whatever severity the shapes declare: an
 * HTTP 429, because the Register was throttled while probing, and an HTTP 401/403 on a dataset
 * that declares restricted access, because refusing anonymous requests is then the declared
 * policy. An undeclared 401/403 is a reachability failure like any other.
 */
function severityOf(
  outcome: NamedNode,
  kind: keyof ProbeSeverities,
  candidate: DistributionCandidate,
  severities: ProbeSeverities,
): NamedNode {
  const isDeclaredRestriction =
    outcome.equals(probeOutcomes.AuthRequired) && candidate.restrictedAccess;
  return outcome.equals(probeOutcomes.RateLimited) || isDeclaredRestriction
    ? shacl('Warning')
    : severities[kind];
}

function emitProbeResult(
  candidate: DistributionCandidate,
  verdict: ProbeVerdict,
  record: DistributionHealthRecord | null,
  severities: ProbeSeverities,
): Quad[] {
  const resultNode = factory.blankNode();
  const outcome = verdict.outcome ?? probeOutcomes.NetworkError;
  const kind = checkKind(verdict);
  const constraintComponent =
    kind === 'formatMatch'
      ? ndeProbe('DistributionFormatMatchConstraintComponent')
      : ndeProbe('DistributionReachableConstraintComponent');

  const quads: Quad[] = [
    factory.quad(resultNode, rdf('type'), shacl('ValidationResult')),
    factory.quad(resultNode, shacl('focusNode'), candidate.distributionNode),
    factory.quad(resultNode, shacl('resultPath'), candidate.path),
    factory.quad(resultNode, shacl('value'), candidate.urlNode),
    factory.quad(
      resultNode,
      shacl('resultSeverity'),
      severityOf(outcome, kind, candidate, severities),
    ),
    factory.quad(
      resultNode,
      shacl('sourceConstraintComponent'),
      constraintComponent,
    ),
    factory.quad(resultNode, ndeProbe('probeOutcome'), outcome),
  ];

  if (verdict.detail !== null) {
    quads.push(
      factory.quad(
        resultNode,
        shacl('resultMessage'),
        factory.literal(
          verdict.detail + sparqlWebPageRemedy(candidate, verdict),
          'en',
        ),
      ),
    );
  }

  if (record !== null) {
    if (record.firstFailureAt !== null) {
      quads.push(
        factory.quad(
          resultNode,
          ndeProbe('firstFailureAt'),
          factory.literal(record.firstFailureAt.toISOString(), xsd('dateTime')),
        ),
      );
    }
    quads.push(
      factory.quad(
        resultNode,
        ndeProbe('consecutiveFailures'),
        factory.literal(String(record.consecutiveFailures), xsd('integer')),
      ),
    );
  }

  return quads;
}

// The SHACL constraint component reported for an invalid-RDF validity violation.
// It sits alongside the reachability and format-match markers under nde-probe so
// the register's SHACL validation report keeps a single vocabulary, even though
// the validity verdict itself is recorded under the metric:/failure: validity
// vocabulary on the crawler rail (the two are separate concerns: how the register
// validates, versus what it records).
const distributionValidConstraintComponent = ndeProbe(
  'DistributionValidConstraintComponent',
);

/**
 * A sh:Violation describing an invalid-RDF shallow validity verdict. Emitted only
 * on the registration path (no health/validity store configured) so a distribution
 * whose body does not parse invalidates the dataset, with the reason and – where
 * the parser provided one – the parser message. The crawler path records the same
 * verdict as a DQV quality measurement instead of emitting this.
 */
function emitValidityViolation(
  candidate: DistributionCandidate,
  verdict: ValidityVerdict,
): Quad[] {
  const resultNode = factory.blankNode();
  return [
    factory.quad(resultNode, rdf('type'), shacl('ValidationResult')),
    factory.quad(resultNode, shacl('focusNode'), candidate.distributionNode),
    factory.quad(resultNode, shacl('resultPath'), candidate.path),
    factory.quad(resultNode, shacl('value'), candidate.urlNode),
    factory.quad(resultNode, shacl('resultSeverity'), shacl('Violation')),
    factory.quad(
      resultNode,
      shacl('sourceConstraintComponent'),
      distributionValidConstraintComponent,
    ),
    factory.quad(
      resultNode,
      shacl('resultMessage'),
      factory.literal(validityViolationMessage(verdict), 'en'),
    ),
  ];
}

function validityViolationMessage(verdict: ValidityVerdict): string {
  const base =
    verdict.reason === 'empty'
      ? 'This distribution is empty: it contains no RDF triples.'
      : 'This distribution could not be parsed as RDF.';
  return verdict.message !== undefined ? `${base} ${verdict.message}` : base;
}

/**
 * A profile-specific remedy appended to the sh:resultMessage when a SPARQL endpoint answered
 * with an HTML page – the tell-tale sign that the access URL points at a SPARQL query web UI
 * rather than the protocol endpoint. The remedy names the right property because the machine
 * endpoint and its human-facing page live under different vocabularies: schema:contentUrl +
 * schema:documentation for a Schema.org description, dcat:accessURL + foaf:page for a DCAT one.
 * Returns an empty string for every other failure, so the diagnostic stands on its own.
 */
function sparqlWebPageRemedy(
  candidate: DistributionCandidate,
  verdict: ProbeVerdict,
): string {
  if (verdict.sparqlWebPage !== true) return '';
  return candidate.path.equals(schema('contentUrl'))
    ? ' Put the SPARQL protocol endpoint in schema:contentUrl and move the query UI to schema:documentation.'
    : ' Put the SPARQL protocol endpoint in dcat:accessURL and move the query UI to foaf:page.';
}
