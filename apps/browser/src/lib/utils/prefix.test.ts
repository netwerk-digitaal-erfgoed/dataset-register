import { describe, expect, it } from 'vitest';
import { shortenUri, vocabularyName } from './prefix';

describe('shortenUri', () => {
  it('shortens with the register’s heritage prefixes', () => {
    expect(shortenUri('http://www.europeana.eu/schemas/edm/ProvidedCHO')).toBe(
      'edm:ProvidedCHO',
    );
  });

  it('keeps an IRI no prefix covers', () => {
    expect(shortenUri('https://example.org/thing')).toBe(
      'https://example.org/thing',
    );
  });
});

describe('vocabularyName', () => {
  it('names a known vocabulary', () => {
    expect(vocabularyName('http://www.cidoc-crm.org/cidoc-crm/')).toBe(
      'CIDOC-CRM',
    );
  });

  it('names Schema.org by either namespace', () => {
    expect(vocabularyName('http://schema.org/')).toBe('Schema.org');
    expect(vocabularyName('https://schema.org/')).toBe('Schema.org');
  });

  it('falls back to the vocabulary’s prefix', () => {
    expect(vocabularyName('http://purl.org/ontology/bibo/')).toBe('bibo');
  });

  it('falls back to the namespace without a prefix', () => {
    expect(vocabularyName('https://example.org/ns#')).toBe(
      'https://example.org/ns#',
    );
  });
});
