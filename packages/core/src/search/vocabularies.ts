const SCHEMA_ORG_HTTP = 'http://schema.org/';
const SCHEMA_ORG = 'https://schema.org/';

/**
 * The vocabulary namespaces the facet offers for a dataset’s `void:vocabulary`
 * values: RDF and RDFS left out, and Schema.org’s http and https namespaces
 * counted as one, so a dataset using either shows up under the same value.
 */
export function facetVocabularies(namespaces: readonly string[]): string[] {
  return [
    ...new Set(
      namespaces
        .filter((namespace) => !UNFACETED_VOCABULARIES.has(namespace))
        .map((namespace) =>
          namespace === SCHEMA_ORG_HTTP ? SCHEMA_ORG : namespace,
        ),
    ),
  ];
}

/**
 * Prefixes the browser shortens IRIs with on top of `@zazuko/prefixes`, so a
 * class, terminology source or vocabulary reads as `edm:ProvidedCHO` rather
 * than as a bare IRI: namespaces Zazuko lacks that heritage datasets use, and
 * `schema` for Schema.org’s https namespace, where Zazuko has the http one.
 */
export const HERITAGE_PREFIXES: Readonly<Record<string, string>> = {
  aat: 'http://vocab.getty.edu/aat/',
  edm: 'http://www.europeana.eu/schemas/edm/',
  omekas: 'http://omeka.org/s/vocabs/o#',
  ore: 'https://openarchives.org/ore/terms/',
  pico: 'https://personsincontext.org/model#',
  pnv: 'https://w3id.org/pnv#',
  schema: SCHEMA_ORG,
};

/**
 * Display names for vocabularies, by namespace IRI, as the facet and a
 * dataset’s detail page show them. Covers every vocabulary more than a handful
 * of datasets use; the browser falls back to a vocabulary’s prefix for the rest.
 */
export const VOCABULARY_NAMES: Readonly<Record<string, string>> = {
  [SCHEMA_ORG]: 'Schema.org',
  // The facet folds this into https, but a dataset’s own description may not.
  [SCHEMA_ORG_HTTP]: 'Schema.org',
  // Not in the facet, but listed on a dataset’s detail page.
  'http://www.w3.org/1999/02/22-rdf-syntax-ns#': 'RDF',
  'http://www.w3.org/2000/01/rdf-schema#': 'RDF Schema',
  'http://www.w3.org/ns/prov#': 'PROV-O',
  'http://purl.org/dc/terms/': 'Dublin Core Terms',
  'http://www.cidoc-crm.org/cidoc-crm/': 'CIDOC-CRM',
  'http://www.w3.org/2004/02/skos/core#': 'SKOS',
  'http://xmlns.com/foaf/0.1/': 'FOAF',
  'http://www.w3.org/ns/shacl#': 'SHACL',
  'http://purl.org/dc/elements/1.1/': 'Dublin Core Elements',
  'http://www.w3.org/2002/07/owl#': 'OWL',
  'https://linked.art/ns/terms/': 'Linked Art',
  'https://www.ica.org/standards/RiC/ontology#': 'Records in Contexts (RiC-O)',
  'http://semanticweb.cs.vu.nl/2009/11/sem/': 'Simple Event Model (SEM)',
  'http://www.europeana.eu/schemas/edm/': 'Europeana Data Model (EDM)',
  'http://www.opengis.net/ont/geosparql#': 'GeoSPARQL',
  'http://rdfs.org/ns/void#': 'VoID',
  'https://personsincontext.org/model#': 'Persons in Context (PiCo)',
  'http://www.w3.org/2003/01/geo/wgs84_pos#': 'WGS84 Geo Positioning',
  'http://www.w3.org/2008/05/skos-xl#': 'SKOS-XL',
};

/**
 * Vocabularies left out of the vocabulary facet: they describe RDF itself
 * rather than a dataset’s content, and nearly every dataset uses them (583 and
 * 473 of the 586 the DKG describes), so they would top the facet without
 * helping anyone find a dataset.
 */
const UNFACETED_VOCABULARIES: ReadonlySet<string> = new Set([
  'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  'http://www.w3.org/2000/01/rdf-schema#',
]);
