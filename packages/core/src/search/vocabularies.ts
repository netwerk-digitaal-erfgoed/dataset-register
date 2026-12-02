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

const SCHEMA_ORG_HTTP = 'http://schema.org/';
const SCHEMA_ORG = 'https://schema.org/';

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
