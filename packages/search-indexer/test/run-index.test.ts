import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'typesense';
import type { SearchParams } from 'typesense/lib/Typesense/Documents.js';
import { fold } from '@lde/text-normalization';
import { physicalFields, searchableFields } from '@lde/search/adapter';
import {
  CLASS_COLLECTION_ALIAS,
  DATASET_TYPE,
  ORGANIZATION_COLLECTION_ALIAS,
  SEARCH_COLLECTION_ALIAS,
  SEARCH_SCHEMA,
  SparqlClient,
  TERMINOLOGY_SOURCE_COLLECTION_ALIAS,
} from '@dataset-register/core';
import {
  createTypesenseClient,
  type TypesenseConnection,
} from '../src/typesense-client.ts';
import { runIndex } from '../src/run-index.ts';
import { QLeverContainer } from './qlever-container.ts';
import { TypesenseContainer } from './typesense-container.ts';

const REGISTRATIONS_GRAPH = 'https://example.org/registry/registrations';
const STATUS_BASE = 'https://data.netwerkdigitaalerfgoed.nl/registry/';
const TURTLE = 'https://www.iana.org/assignments/media-types/text/turtle';
const SPARQL_PROTOCOL = 'https://www.w3.org/TR/sparql11-protocol/';
const base = (slug: string) => `https://example.org/dataset/${slug}`;

interface Seed {
  slug: string;
  titleNl: string;
  descriptionNl?: string;
  publisherIri?: string;
  publisherName?: string;
  creatorIri?: string;
  creatorName?: string;
  catalogIri?: string;
  mediaType?: string;
  conformsTo?: string;
  status?: 'invalid' | 'gone';
}

const SEEDS: readonly Seed[] = [
  {
    slug: 'mohlmann',
    titleNl: 'Møhlmann',
    publisherIri: 'https://example.org/org/kb',
    publisherName: 'Koninklijke Bibliotheek',
    creatorIri: 'https://example.org/org/na',
    creatorName: 'Nationaal Archief',
    catalogIri: 'https://example.org/catalog/kb',
    mediaType: TURTLE,
    conformsTo: SPARQL_PROTOCOL,
  },
  {
    slug: 'verhaal-utrecht',
    titleNl: 'Verhaal van Utrecht',
    descriptionNl: 'Een platform met veel informatie over de stad Utrecht',
  },
  { slug: 'persoon', titleNl: 'Persoon en plaats' },
  { slug: 'fietsen-title', titleNl: 'Fietsen in Nederland' },
  {
    slug: 'fietsen-desc',
    titleNl: 'Wegen en paden',
    descriptionNl: 'Allerlei informatie over fietsen',
  },
  {
    slug: 'gone-fietsen',
    titleNl: 'Verdwenen fietsen dataset',
    status: 'gone',
  },
];

function insertQuery(seed: Seed): string {
  const iri = base(seed.slug);
  const datasetTriples = [`<${iri}> a <http://www.w3.org/ns/dcat#Dataset> ;`];
  const parts = [`  <http://purl.org/dc/terms/title> "${seed.titleNl}"@nl`];
  if (seed.descriptionNl) {
    parts.push(
      `  <http://purl.org/dc/terms/description> "${seed.descriptionNl}"@nl`,
    );
  }
  if (seed.publisherIri) {
    parts.push(`  <http://purl.org/dc/terms/publisher> <${seed.publisherIri}>`);
  }
  if (seed.creatorIri) {
    parts.push(`  <http://purl.org/dc/terms/creator> <${seed.creatorIri}>`);
  }
  if (seed.catalogIri) {
    parts.push(`  <http://purl.org/dc/terms/isPartOf> <${seed.catalogIri}>`);
  }
  if (seed.mediaType || seed.conformsTo) {
    parts.push(`  <http://www.w3.org/ns/dcat#distribution> <${iri}/dist>`);
  }
  datasetTriples.push(parts.join(' ;\n') + ' .');
  if (seed.publisherIri) {
    datasetTriples.push(
      `<${seed.publisherIri}> <http://xmlns.com/foaf/0.1/name> "${seed.publisherName}" .`,
    );
  }
  if (seed.creatorIri && seed.creatorName) {
    datasetTriples.push(
      `<${seed.creatorIri}> <http://xmlns.com/foaf/0.1/name> "${seed.creatorName}" .`,
    );
  }
  if (seed.mediaType || seed.conformsTo) {
    const distTriples = [
      `<${iri}/dist> a <http://www.w3.org/ns/dcat#Distribution>`,
    ];
    if (seed.mediaType) {
      distTriples.push(
        `  <http://www.w3.org/ns/dcat#mediaType> <${seed.mediaType}>`,
      );
    }
    if (seed.conformsTo) {
      distTriples.push(
        `  <http://purl.org/dc/terms/conformsTo> <${seed.conformsTo}>`,
      );
    }
    datasetTriples.push(distTriples.join(' ;\n') + ' .');
  }

  const registration = [
    `<${iri}/registration> a <https://schema.org/EntryPoint> ;`,
    `  <https://schema.org/about> <${iri}> ;`,
    `  <https://schema.org/datePosted> "2024-01-01T00:00:00.000Z"^^<http://www.w3.org/2001/XMLSchema#dateTime> ;`,
    `  <https://schema.org/dateRead> "2024-02-01T00:00:00.000Z"^^<http://www.w3.org/2001/XMLSchema#dateTime>`,
  ];
  if (seed.status) {
    registration.push(
      `  ; <https://schema.org/additionalType> <${STATUS_BASE}${seed.status}>`,
    );
  }
  registration.push(' .');

  return `
    INSERT DATA {
      GRAPH <${iri}> {
        ${datasetTriples.join('\n')}
      }
      GRAPH <${REGISTRATIONS_GRAPH}> {
        ${registration.join('\n')}
      }
    }`;
}

const PERSON_CLASS = 'http://schema.org/Person';
const AAT = 'https://vocab.getty.edu/aat/';
const CIDOC_CRM = 'http://www.cidoc-crm.org/cidoc-crm/';

/** Seed the DKG store with void enrichment for a dataset, keyed by its IRI. */
function dkgInsertQuery(slug: string, classes: readonly string[]): string {
  const iri = base(slug);
  const partitions = classes
    .map(
      (classIri, index) => `
      <${iri}> <http://rdfs.org/ns/void#classPartition> <${iri}/partition/${index}> .
      <${iri}/partition/${index}> <http://rdfs.org/ns/void#class> <${classIri}> .`,
    )
    .join('\n');
  return `INSERT DATA {${partitions}\n}`;
}

const VOID = 'http://rdfs.org/ns/void#';
const DCT = 'http://purl.org/dc/terms/';
const DQV = 'http://www.w3.org/ns/dqv#';
const METRIC = 'https://def.nde.nl/metric#';
const IIIF_PRESENTATION_API = 'http://iiif.io/api/presentation/';
const XSD_BOOLEAN = 'http://www.w3.org/2001/XMLSchema#boolean';

/** A `dqv:hasQualityMeasurement` of a metric carrying a typed value, keyed to a
 *  fresh measurement node so several metrics coexist on one subject. Defaults to
 *  hanging the measurement off the dataset; pass `subject` to attach it to a
 *  subset (the IIIF measurements hang off the IIIF `void:subset`). */
function measurement(
  slug: string,
  metric: string,
  value: string,
  subject: string = base(slug),
): string {
  const measurementNode = `${subject}/measurement/${metric}`;
  return `
    <${subject}> <${DQV}hasQualityMeasurement> <${measurementNode}> .
    <${measurementNode}> <${DQV}isMeasurementOf> <${METRIC}${metric}> ;
      <${DQV}value> ${value} .`;
}

/** Seed the DKG store with the NDE compatibility DQV measurements (and the IIIF
 *  subset) so every “vinkje” boolean is exercised for one dataset. */
function dqvInsertQuery(slug: string): string {
  const iri = base(slug);
  const iiifSubset = `${iri}/subset/iiif`;
  return `INSERT DATA {
    <${iri}> <${VOID}subset> <${iiifSubset}> .
    <${iiifSubset}> <${DCT}conformsTo> <${IIIF_PRESENTATION_API}> ;
      <${VOID}entities> 5 .
    ${measurement(slug, 'manifests-sampled', '5', iiifSubset)}
    ${measurement(slug, 'manifests-validated', '5', iiifSubset)}
    ${measurement(slug, 'quads-validated', '42')}
    ${measurement(slug, 'schema-ap-nde-sample-conformance', `"true"^^<${XSD_BOOLEAN}>`)}
    ${measurement(slug, 'subject-uris-sampled', '10')}
    ${measurement(slug, 'subject-uris-resolved', '10')}
  }`;
}

// Query the new index through the shared schema's physical field names, derived
// from SEARCH_SCHEMA exactly as the query engine derives them, so this exercises
// the same fields a search sends.
const DATASET_SEARCH_TYPE = SEARCH_SCHEMA.get(DATASET_TYPE);
if (DATASET_SEARCH_TYPE === undefined) {
  throw new Error(
    `SEARCH_SCHEMA does not declare the dataset type ${DATASET_TYPE}.`,
  );
}
const SEARCHABLE = searchableFields(DATASET_SEARCH_TYPE);
const QUERY_BY = SEARCHABLE.flatMap(
  (field) => physicalFields(field).search,
).join(',');
const QUERY_BY_WEIGHTS = SEARCHABLE.flatMap((field) =>
  physicalFields(field).search.map(() => field.searchable.weight),
).join(',');

describe('runIndex acceptance (QLever + Typesense)', () => {
  const qlever = new QLeverContainer();
  const dkg = new QLeverContainer();
  const typesense = new TypesenseContainer();
  let client: Client;
  let connection: TypesenseConnection;
  let sparqlUrl: string;
  let knowledgeGraphUrl: string;

  beforeAll(async () => {
    sparqlUrl = await qlever.start();
    knowledgeGraphUrl = await dkg.start();
    connection = await typesense.start();
    client = createTypesenseClient(connection);

    const sparql = new SparqlClient(sparqlUrl, qlever.accessToken);
    for (const seed of SEEDS) {
      await sparql.update(insertQuery(seed));
    }

    const dkgSparql = new SparqlClient(knowledgeGraphUrl, dkg.accessToken);
    await dkgSparql.update(dkgInsertQuery('mohlmann', [PERSON_CLASS]));
    await dkgSparql.update(
      dkgInsertQuery('fietsen-title', ['http://example.org/UngroupedThing']),
    );
    await dkgSparql.update(`INSERT DATA {
      <${base('mohlmann')}> a <http://rdfs.org/ns/void#Dataset> ;
        <http://rdfs.org/ns/void#triples> 12345 ;
        <http://rdfs.org/ns/void#vocabulary> <${CIDOC_CRM}>, <http://schema.org/> .
      <${base('mohlmann')}/linkset/aat> a <http://rdfs.org/ns/void#Linkset> ;
        <http://rdfs.org/ns/void#subjectsTarget> <${base('mohlmann')}> ;
        <http://rdfs.org/ns/void#objectsTarget> <${AAT}> .
      <${AAT}> <http://purl.org/dc/terms/title> "Art & Architecture Thesaurus" .
      <${PERSON_CLASS}> <http://www.w3.org/2000/01/rdf-schema#label> "Person"@en .
    }`);

    // NDE compatibility (“vinkjes”) DQV measurements for mohlmann: every
    // criterion met. The IIIF subset declares manifests (the count the card shows)
    // and every sampled manifest validated (driving the working-IIIF boolean);
    // SCHEMA-AP-NDE validated quads and conformed (drives nde_schema_ap and,
    // together with void:triples above, linked_data); the terminology-source
    // linkset above drives terms; all sampled subject URIs resolved with no
    // non-durable flag, driving persistent_uris.
    await dkgSparql.update(dqvInsertQuery('mohlmann'));

    await runIndex({
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      knowledgeGraphEndpoint: knowledgeGraphUrl,
      typesense: connection,
    });
  }, 240_000);

  afterAll(async () => {
    await Promise.all([qlever.stop(), dkg.stop(), typesense.stop()]);
  });

  async function search(
    text: string,
    extra: Partial<SearchParams<object>> = {},
  ): Promise<string[]> {
    const params: SearchParams<object> = {
      q: fold(text),
      query_by: QUERY_BY,
      query_by_weights: QUERY_BY_WEIGHTS,
      per_page: 50,
      ...extra,
    };
    const response = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents()
      .search(params);
    return (response.hits ?? []).map(
      (hit) => (hit.document as { id: string }).id,
    );
  }

  it('indexed every registered dataset', async () => {
    const collection = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .retrieve();
    expect(collection.num_documents).toBe(SEEDS.length);
  });

  it('finds Møhlmann when searching “Mohlmann” and vice versa (#1661)', async () => {
    expect(await search('Mohlmann')).toContain(base('mohlmann'));
    expect(await search('Møhlmann')).toContain(base('mohlmann'));
  });

  it('tolerates a typo (#1684 fuzzy)', async () => {
    expect(await search('mohlman')).toContain(base('mohlmann'));
  });

  it('matches non-adjacent multi-word queries across title and description (#2071)', async () => {
    expect(await search('verhaal utrecht')).toContain(base('verhaal-utrecht'));
    expect(await search('platform utrecht')).toContain(base('verhaal-utrecht'));
  });

  it('matches Dutch inflections via stemming (#2071)', async () => {
    expect(await search('verhalen')).toContain(base('verhaal-utrecht'));
  });

  it('treats persoon/person as synonyms (#1684)', async () => {
    expect(await search('person')).toContain(base('persoon'));
  });

  it('ranks a title match above a description match (#1684 weighting)', async () => {
    const ids = await search('fietsen', { filter_by: 'status:=valid' });
    const titleRank = ids.indexOf(base('fietsen-title'));
    const descriptionRank = ids.indexOf(base('fietsen-desc'));
    expect(titleRank).toBeGreaterThanOrEqual(0);
    expect(descriptionRank).toBeGreaterThan(titleRank);
  });

  it('supports the default valid-status filter', async () => {
    expect(await search('fietsen')).toContain(base('gone-fietsen'));
    expect(
      await search('fietsen', { filter_by: 'status:=valid' }),
    ).not.toContain(base('gone-fietsen'));
  });

  it('projects DCAT distribution formats and the combined publisher facet', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    // The format facet folds the granular media types and the derived
    // `group:*` tokens into one field (no separate `format_group`).
    expect(document.format).toEqual(
      expect.arrayContaining(['text/turtle', 'group:rdf', 'group:sparql']),
    );
    expect(document.format_group).toBeUndefined();
    // The publisher facet merges dct:publisher and dct:creator organizations.
    expect(document.publisher).toEqual(
      expect.arrayContaining([
        'https://example.org/org/kb',
        'https://example.org/org/na',
      ]),
    );
    // The catalog facet carries the dct:isPartOf catalog membership IRIs.
    expect(document.catalog).toEqual(['https://example.org/catalog/kb']);
    expect(document.status).toBe('valid');
  });

  it('builds the typed Organization collection from publisher and creator org names', async () => {
    // The org names are untagged; the projection re-tags them into both locales
    // (nl → en → untagged fallback) so a facet bucket resolves in either locale.
    const publisher = (await client
      .collections(ORGANIZATION_COLLECTION_ALIAS)
      .documents('https://example.org/org/kb')
      .retrieve()) as Record<string, unknown>;
    expect(publisher.label_nl).toBe('Koninklijke Bibliotheek');
    expect(publisher.label_en).toBe('Koninklijke Bibliotheek');

    // Creator organizations are labelled too, not just publishers.
    const creator = (await client
      .collections(ORGANIZATION_COLLECTION_ALIAS)
      .documents('https://example.org/org/na')
      .retrieve()) as Record<string, unknown>;
    expect(creator.label_nl).toBe('Nationaal Archief');
  });

  it('builds the typed TerminologySource and Class collections from DKG labels', async () => {
    const terminologySource = (await client
      .collections(TERMINOLOGY_SOURCE_COLLECTION_ALIAS)
      .documents(AAT)
      .retrieve()) as Record<string, unknown>;
    expect(terminologySource.label_nl).toBe('Art & Architecture Thesaurus');

    // The Person class carries only an `@en` label; it resolves in en and falls
    // back to the same value for nl.
    const personClass = (await client
      .collections(CLASS_COLLECTION_ALIAS)
      .documents(PERSON_CLASS)
      .retrieve()) as Record<string, unknown>;
    expect(personClass.label_en).toBe('Person');
    expect(personClass.label_nl).toBe('Person');
  });

  it('returns native facet counts', async () => {
    const response = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents()
      .search({
        q: '*',
        query_by: QUERY_BY,
        facet_by: 'status',
        per_page: 0,
      });
    const statusFacet = response.facet_counts?.find(
      (facet) => facet.field_name === 'status',
    );
    const valid = statusFacet?.counts.find((count) => count.value === 'valid');
    expect(valid?.count).toBe(SEEDS.length - 1);
  });

  it('counts and filters the boolean check facets the sidebar reads', async () => {
    // The browser’s “automated checks” facet reads the count off the `true`
    // bucket of a boolean field and narrows with an `is` filter on that same
    // field. Both only work because the field is indexed exclusively when the
    // check is met, so assert the pair against a real Typesense.
    const response = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents()
      .search({
        q: '*',
        query_by: QUERY_BY,
        facet_by: 'nde_schema_ap',
        per_page: 0,
      });
    const checkFacet = response.facet_counts?.find(
      (facet) => facet.field_name === 'nde_schema_ap',
    );
    expect(checkFacet?.counts).toEqual([
      expect.objectContaining({ value: 'true', count: 1 }),
    ]);

    expect(await search('*', { filter_by: 'nde_schema_ap:=true' })).toEqual([
      base('mohlmann'),
    ]);
  });

  it('enriches a document with the DKG class facet, joined by dataset IRI', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    // The class facet folds the granular class IRI and its derived `group:*`
    // token into one field (no separate `class_group`).
    expect(document.class).toEqual(
      expect.arrayContaining([PERSON_CLASS, 'group:person']),
    );
    expect(document.class_group).toBeUndefined();
  });

  it('enriches a document with DKG terminology sources (void:Linkset)', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(document.terminology_source).toEqual([AAT]);
  });

  it('enriches a document with the DKG vocabularies, normalized', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(document.vocabulary).toEqual(
      expect.arrayContaining([CIDOC_CRM, 'https://schema.org/']),
    );
  });

  it('pairs each publisher and terminology source with its label, so a facet query can match it', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(document.publisher_match).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^Koninklijke Bibliotheek .*https:\/\/example\.org\/org\/kb$/,
        ),
        expect.stringMatching(
          /^Nationaal Archief .*https:\/\/example\.org\/org\/na$/,
        ),
      ]),
    );
    expect(document.terminology_source_match).toEqual([
      expect.stringMatching(
        /^Art Architecture Thesaurus .*https:\/\/vocab\.getty\.edu\/aat\/$/,
      ),
    ]);

    const response = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents()
      .search({
        q: '*',
        query_by: QUERY_BY,
        facet_by: 'publisher_match',
        facet_query: 'publisher_match:biblio',
        per_page: 0,
      });
    const facet = response.facet_counts?.find(
      (counts) => counts.field_name === 'publisher_match',
    );
    expect(facet?.counts).toEqual([
      expect.objectContaining({
        value: expect.stringMatching(/https:\/\/example\.org\/org\/kb$/),
        count: 1,
      }),
    ]);
  });

  it('enriches a document with the DKG size (void:triples)', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(document.size).toBe(12345);
  });

  it('derives the NDE compatibility booleans from DKG DQV measurements', async () => {
    const met = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(met.iiif).toBe(true);
    expect(met.iiif_manifest_count).toBe(5);
    expect(met.nde_schema_ap).toBe(true);
    expect(met.linked_data).toBe(true);
    expect(met.terms).toBe(true);
    expect(met.persistent_uris).toBe(true);

    // A dataset without DQV measurements has no compatibility booleans set.
    const unmet = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('fietsen-title'))
      .retrieve()) as Record<string, unknown>;
    expect(unmet.iiif).toBeUndefined();
    expect(unmet.iiif_manifest_count).toBeUndefined();
    expect(unmet.nde_schema_ap).toBeUndefined();
    expect(unmet.linked_data).toBeUndefined();
    expect(unmet.terms).toBeUndefined();
    expect(unmet.persistent_uris).toBeUndefined();
  });

  it('sets the granular class but no group token for an ungrouped class', async () => {
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('fietsen-title'))
      .retrieve()) as Record<string, unknown>;
    // An ungrouped class contributes no `group:*` token, so the class facet
    // holds only the granular IRI.
    expect(document.class).toEqual(['http://example.org/UngroupedThing']);
    expect(document.class_group).toBeUndefined();
  });

  it('releases the per-index rebuild lock so a back-to-back run succeeds', async () => {
    const options = {
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      knowledgeGraphEndpoint: knowledgeGraphUrl,
      typesense: connection,
    };
    expect((await runIndex(options)).mode).toBe('rebuild');
    // A second sequential run proves the indexer’s lock was released (no deadlock).
    expect((await runIndex(options)).mode).toBe('rebuild');

    const collection = await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .retrieve();
    expect(collection.num_documents).toBe(SEEDS.length);
    expect(await search('Mohlmann')).toContain(base('mohlmann'));
  });

  it('hands the rebuild off when another already holds the cross-pod lock', async () => {
    const alias = 'datasets_locked';
    // Simulate a concurrent rebuild by pre-taking this index’s single-flight
    // lock (the marker document `@lde/search-typesense` creates on `openRun`).
    await client
      .collections('rebuild_locks')
      .documents()
      .upsert({ id: alias, acquired_at: Date.now() });

    const result = await runIndex({
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      knowledgeGraphEndpoint: knowledgeGraphUrl,
      typesense: connection,
      collectionAlias: alias,
    });

    // The lock is held, so the run records a request for the holder and returns
    // rather than fails.
    expect(result).toEqual({ mode: 'skipped', reason: 'handed-off' });
    const request = await client
      .collections('rebuild_requests')
      .documents(alias)
      .retrieve();
    expect(request).toMatchObject({ id: alias });
    await client.collections('rebuild_locks').documents(alias).delete();
  });

  // Runs before the final (DKG-less) rebuild: a configured DKG that returns
  // nothing – here an unreachable endpoint – must not strip enrichment off the
  // live index. The run is skipped and the last-good enriched index is kept (#2151).
  it('keeps the last-good enriched index when the configured DKG returns nothing', async () => {
    const result = await runIndex({
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      knowledgeGraphEndpoint: 'http://127.0.0.1:1/',
      typesense: connection,
    });

    // The run is a no-op: the previous run’s enriched index stays live and intact,
    // rather than being swapped for an enrichment-less one.
    expect(result.mode).toBe('skipped');
    expect(result).toMatchObject({ reason: 'empty-knowledge-graph' });
    expect(await search('Mohlmann')).toContain(base('mohlmann'));
    const document = (await client
      .collections(SEARCH_COLLECTION_ALIAS)
      .documents(base('mohlmann'))
      .retrieve()) as Record<string, unknown>;
    expect(document.class).toEqual(expect.arrayContaining([PERSON_CLASS]));
  });

  // A cold start (no live index yet) with a configured but unreachable DKG still
  // builds register-only: there is no enriched index to protect, so the guard must
  // not skip into an empty search. Fresh aliases simulate a first run.
  it('builds register-only on a cold start when the DKG is unreachable', async () => {
    const result = await runIndex({
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      knowledgeGraphEndpoint: 'http://127.0.0.1:1/',
      typesense: connection,
      collectionAlias: 'datasets_coldstart',
      labelAliases: {
        organization: 'organizations_coldstart',
        class: 'classes_coldstart',
        terminologySource: 'terminology-sources_coldstart',
      },
    });

    expect(result.mode).toBe('rebuild');
    const collection = await client
      .collections('datasets_coldstart')
      .retrieve();
    expect(collection.num_documents).toBe(SEEDS.length);
  });

  // Runs last: it mutates the store, then a full rebuild re-derives the index.
  it('reflects added and removed datasets after a full rebuild', async () => {
    const sparql = new SparqlClient(sparqlUrl, qlever.accessToken);

    // Add a brand-new dataset.
    await sparql.update(`
      INSERT DATA {
        GRAPH <${base('rebuild-new')}> {
          <${base('rebuild-new')}> a <http://www.w3.org/ns/dcat#Dataset> ;
            <http://purl.org/dc/terms/title> "Nieuwe toevoeging"@nl .
        }
        GRAPH <${REGISTRATIONS_GRAPH}> {
          <${base('rebuild-new')}/registration> a <https://schema.org/EntryPoint> ;
            <https://schema.org/about> <${base('rebuild-new')}> ;
            <https://schema.org/datePosted> "2024-05-01T00:00:00.000Z"^^<http://www.w3.org/2001/XMLSchema#dateTime> ;
            <https://schema.org/dateRead> "2024-05-01T00:00:00.000Z"^^<http://www.w3.org/2001/XMLSchema#dateTime> .
        }
      }`);

    // Remove an existing dataset’s registration so it is no longer enumerated.
    await sparql.update(`
      DELETE WHERE {
        GRAPH <${REGISTRATIONS_GRAPH}> {
          <${base('persoon')}/registration> ?p ?o .
        }
      }`);

    const result = await runIndex({
      sparqlUrl,
      registrationsGraphIri: REGISTRATIONS_GRAPH,
      typesense: connection,
    });

    // A blue/green rebuild re-derives the whole collection from canonical RDF:
    // the new dataset is present and the removed one is simply not projected –
    // a hard delete needs no special-case handling.
    expect(result.mode).toBe('rebuild');
    expect(await search('Nieuwe')).toContain(base('rebuild-new'));
    expect(await search('persoon')).not.toContain(base('persoon'));
  });
});
