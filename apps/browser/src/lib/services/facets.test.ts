import { describe, expect, it } from 'vitest';
import { mapFacets } from './facets';
import type { RawFacets } from './search/datasets';

// A GraphQL facet response as the browser query actually shapes it: reference
// facets (publisher, class, terminology_source) select `label`, so their buckets
// carry it; token facets (format, status) do NOT select it, so the response
// omits the field entirely – the bucket has no `label` key at all, which reads
// back as `undefined` (not `null`). Building the buckets literally, without a
// `label`, reproduces that shape.
function rawFacets(): RawFacets {
  return {
    publisher: {
      buckets: [
        {
          value: 'https://example.org/org',
          count: 5,
          label: [{ language: 'nl', value: 'Voorbeeld' }],
        },
      ],
    },
    format: {
      buckets: [
        { value: 'group:sparql', count: 7 },
        { value: 'text/turtle', count: 2 },
      ],
    },
    class: { buckets: [{ value: 'group:person', count: 4 }] },
    terminology_source: {
      buckets: [
        {
          value: 'http://vocab.getty.edu/aat',
          count: 1,
          label: [{ language: 'en', value: 'AAT' }],
        },
      ],
    },
    vocabulary: {
      buckets: [
        { value: 'https://schema.org/', count: 9 },
        { value: 'http://purl.org/ontology/bibo/', count: 1 },
      ],
    },
    status: {
      buckets: [
        { value: 'valid', count: 100 },
        { value: 'invalid', count: 2 },
      ],
    },
    // A boolean check facet: the field is indexed only when the check is met, so
    // Typesense returns a `true` bucket only. The API buckets a boolean field by
    // its real value, so this is `true`, not the string `'true'`.
    nde_schema_ap: [{ value: true, count: 3 }],
    size: { buckets: [{ count: 8, min: 1000, max: 10000 }] },
  };
}

describe('mapFacets', () => {
  // Regression: a bucket whose `label` field is absent (token facets the query
  // does not select it for) must not throw. It previously reached
  // `localizedRecord` as `undefined`, which only guarded `null`, so `for…of`
  // threw “values is not iterable” and the whole listing rendered empty.
  it('maps facets whose buckets have no label without throwing', () => {
    const facets = mapFacets(rawFacets());

    expect(facets.format).toEqual([
      { value: 'group:sparql', count: 7 },
      { value: 'text/turtle', count: 2 },
    ]);
  });

  it('keeps the resolved label on reference facet buckets', () => {
    const facets = mapFacets(rawFacets());

    expect(facets.publisher).toEqual([
      {
        value: 'https://example.org/org',
        count: 5,
        label: { nl: 'Voorbeeld' },
      },
    ]);
  });

  it('names the vocabulary facet’s namespaces', () => {
    const facets = mapFacets(rawFacets());

    expect(facets.vocabulary).toEqual([
      { value: 'https://schema.org/', count: 9, label: { '': 'Schema.org' } },
      {
        value: 'http://purl.org/ontology/bibo/',
        count: 1,
        label: { '': 'bibo' },
      },
    ]);
  });

  it('folds the boolean check facets into one automated-checks facet', () => {
    const facets = mapFacets(rawFacets());

    expect(facets.checks).toEqual([{ value: 'nde_schema_ap', count: 3 }]);
  });

  it('counts the boolean true bucket, not a stringified one', () => {
    // Regression: the API buckets a boolean facet by its real value. Matching
    // the string `'true'` silently counted zero, so the automated-checks facet
    // disappeared from the sidebar rather than failing loudly.
    const facets = mapFacets({
      ...rawFacets(),
      nde_schema_ap: [
        { value: false, count: 97 },
        { value: true, count: 3 },
      ],
    });

    expect(facets.checks).toEqual([{ value: 'nde_schema_ap', count: 3 }]);
  });

  it('leaves out a check no dataset passes', () => {
    const facets = mapFacets({ ...rawFacets(), nde_schema_ap: [] });

    expect(facets.checks).toEqual([]);
  });

  it('lists only the non-default statuses as toggles', () => {
    const facets = mapFacets(rawFacets());

    expect(facets.status).toEqual([{ value: 'invalid', count: 2 }]);
  });
});
