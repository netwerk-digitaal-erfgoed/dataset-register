import {
  InvalidDataset,
  readUrl,
  shacl,
  ShaclEngineValidator,
  Valid,
} from '../src/validator.js';
import { StreamParser } from 'n3';
import { Transform } from 'stream';
import { MicrodataRdfParser } from 'microdata-rdf-streaming-parser/lib/MicrodataRdfParser.js';
import { RdfaParser } from 'rdfa-streaming-parser/lib/RdfaParser.js';
import rdf from 'rdf-ext';
import type { Dataset } from '@rdfjs/types';
import { file } from '../src/test-utils.js';
import { createJsonLdParser } from '../src/dataset.js';
import { Readable } from 'node:stream';

const validator = await ShaclEngineValidator.fromUrl(
  '../../requirements/shacl.ttl',
);

describe('Validator', () => {
  it('accepts minimal valid Schema.org dataset', async () => {
    const report = (await validate(
      'dataset-schema-org-valid-minimal.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/description']);
    expectViolations(report, ['https://schema.org/distribution']);
    expect(
      report.errors.match(
        null,
        shacl('conforms'),
        rdf.literal(
          'false',
          rdf.namedNode('http://www.w3.org/2001/XMLSchema#boolean'),
        ),
      ).size,
    ).toEqual(1);
  });

  it('accepts minimal valid Schema.org dataset in Turtle', async () => {
    const report = await validate(
      'dataset-http-schema-org-valid.ttl',
      new StreamParser(),
    );
    expect(report.state).toEqual('valid');
  });

  it('accepts minimal valid Schema.org dataset in Microdata', async () => {
    const report = await validate(
      'dataset-schema-org-valid-microdata.html',
      new MicrodataRdfParser(),
    );
    expect(report.state).toEqual('valid');
  });

  it('accepts minimal valid Schema.org dataset in HTML+RDFa', async () => {
    const report = await validate(
      'dataset-schema-org-valid-rdfa.html',
      new RdfaParser(),
    );
    expect(report.state).toEqual('valid');
  });

  it('accepts minimal valid Schema.org dataset with separate organization', async () => {
    const report = await validate(
      'dataset-schema-org-valid-plus-organization.jsonld',
    );
    expect(report.state).toEqual('valid');
  });

  it('accepts valid Schema.org dataset', async () => {
    const report = (await validate(
      '../../../../requirements/examples/dataset-schema-org-valid.jsonld',
    )) as Valid;

    const blankNode = rdf.blankNode();
    const expectedDataset = rdf.dataset([
      rdf.quad(
        blankNode,
        rdf.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
        shacl('ValidationReport'),
      ),
      rdf.quad(
        blankNode,
        shacl('conforms'),
        rdf.literal(
          'true',
          rdf.namedNode('http://www.w3.org/2001/XMLSchema#boolean'),
        ),
      ),
    ]) as unknown as Dataset;
    expect(report.errors.toCanonical()).toEqual(expectedDataset.toCanonical());
  });

  it('reports invalid Schema.org dataset', async () => {
    const report = (await validate(
      'dataset-schema-org-invalid.jsonld',
    )) as InvalidDataset;
    expect(report.state).toBe('invalid');
    expectViolations(report, ['https://schema.org/contentUrl']);
    expectViolations(report, ['https://schema.org/dateCreated']);
    expectViolations(report, ['https://schema.org/datePublished']);
    expectViolations(report, ['https://schema.org/dateModified']);
  });

  it('accepts valid HTTP Schema.org dataset', async () => {
    const report = await validate('dataset-http-schema-org-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('reports invalid HTTP Schema.org dataset', async () => {
    const report = await validate('dataset-http-schema-org-invalid.jsonld');
    expect(report.state).toBe('invalid');
    expectViolations(report as InvalidDataset, ['https://schema.org/name']);
    expectViolations(report as InvalidDataset, [
      'https://schema.org/publisher',
    ]);
  });

  it('reports invalid ContactPoint (recommended but must meet criteria if provided)', async () => {
    const report = await validate(
      'dataset-schema-org-invalid-contactpoint.jsonld',
    );
    expect(report.state).toBe('invalid');
    expectViolations(report as InvalidDataset, ['https://schema.org/email']);
  });

  it('accepts valid DCAT dataset', async () => {
    const report = await validate('dataset-dcat-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('accepts the full DCAT example from the requirements without any results', async () => {
    const report = (await validate(
      '../../../../requirements/examples/dataset-dcat-valid.jsonld',
    )) as Valid;

    expect(report.state).toEqual('valid');
    expect(
      report.errors.match(null, shacl('result')).size,
      report.errors.toCanonical(),
    ).toBe(0);
  });

  it('accepts valid DCAT dataset with untagged organization name', async () => {
    const report = await validate('dataset-dcat-valid-no-lang-tag.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('reports invalid DCAT dataset', async () => {
    const report = await validate('dataset-dcat-invalid.jsonld');
    expect(report.state).toBe('invalid');
  });

  it('accepts valid Schema.org catalog', async () => {
    const report = await validate('catalog-schema-org-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('reports empty Schema.org catalog', async () => {
    const report = await validate('catalog-schema-org-no-dataset.jsonld');
    expect(report.state).toEqual('no-dataset');
  });

  it('reports invalid Schema.org catalog', async () => {
    const report = await validate('catalog-schema-org-invalid.jsonld');
    expect(report.state).toEqual('invalid');
    expectViolations(report as InvalidDataset, ['https://schema.org/name'], 2);
  });

  it('warns when a Schema.org catalog does not list the datasets in its document', async () => {
    // Issue #2530: the catalog of Regionaal Archief Nijmegen, trimmed. Its catalog wrapper declares
    // http://schema.org/ and lists no datasets; each dataset redeclares https://schema.org/.
    const report = (await validator.validate(
      await readUrl('test/datasets/catalog-schema-org-unlinked-datasets.rdf'),
    )) as Valid;

    expect(report.state).toEqual('valid');
    // The catalog result can only fire if the http://schema.org/DataCatalog type was normalised.
    expect(catalogLinkResults(report)).toEqual([
      {
        focusNode: '_:blank',
        path: 'https://schema.org/dataset',
        message:
          'Add schema:dataset with the URI of each dataset in this data catalog. A data catalog consists of dataset descriptions',
      },
      {
        focusNode:
          'https://studiezaal.nijmegen.nl/AtlantisPubliek/data/dataset/LOD+Beelddocumenten',
        path: undefined,
        message: datasetNotInSchemaCatalog,
      },
      {
        focusNode:
          'https://studiezaal.nijmegen.nl/AtlantisPubliek/data/dataset/RAN_Archieven_en_archiefvormers',
        path: undefined,
        message: datasetNotInSchemaCatalog,
      },
    ]);
  });

  it('warns when a DCAT catalog does not list the datasets in its document', async () => {
    const report = (await validate(
      'catalog-dcat-unlinked-datasets.jsonld',
    )) as Valid;

    expect(report.state).toEqual('valid');
    expect(catalogLinkResults(report)).toEqual([
      {
        focusNode: 'http://data.bibliotheken.nl/id/dataset/rise-alba',
        path: undefined,
        message:
          'The data catalog in this document does not list this dataset. Add dcat:dataset with this dataset’s URI to the data catalog, so the catalog is complete',
      },
      {
        focusNode: 'https://example.com/catalog',
        path: 'http://www.w3.org/ns/dcat#dataset',
        message:
          'Add dcat:dataset with the URI of each dataset in this data catalog. A data catalog consists of dataset descriptions',
      },
    ]);
  });

  it('does not warn about catalog links when the catalog lists its datasets', async () => {
    for (const fixture of [
      'catalog-schema-org-valid.jsonld',
      'catalog-dcat-valid.jsonld',
      'dataset-schema-org-valid-included-in-data-catalog.jsonld',
    ]) {
      const report = (await validate(fixture)) as Valid;
      expect(catalogLinkResults(report)).toEqual([]);
    }
  });

  it('accepts valid DCAT catalog', async () => {
    const report = await validate('catalog-dcat-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('reports invalid DCAT catalog', async () => {
    const report = await validate('catalog-dcat-invalid.jsonld');
    expect(report.state).toEqual('no-dataset');
  });

  it('accepts a list of valid Schema.org datasets', async () => {
    const report = await validate('datasets-schema-org-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('rejects a list that contains at least one invalid Schema.org dataset', async () => {
    const report = await validate('datasets-schema-org-invalid.jsonld');
    expect(report).not.toBeNull();
  });

  it('accepts a list of valid DCAT datasets', async () => {
    const report = await validate('datasets-dcat-valid.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('rejects a list that contains at least one invalid DCAT dataset', async () => {
    const report = await validate('datasets-dcat-invalid.jsonld');
    expect(report).not.toBeNull();
  });

  it('rejects empty RDF', async () => {
    const report = await validate('empty.jsonld');
    expect(report.state).toEqual('no-dataset');
  });

  it('rejects RDF that contains no dataset', async () => {
    const report = await validate('no-dataset.jsonld');
    expect(report.state).toEqual('no-dataset');
  });

  it('reports a dataset that is a blank node (no IRI) as invalid', async () => {
    // A blank-node dataset reaches SHACL and fails the nodeKind/pattern
    // constraints, surfacing a clear web-URI message rather than the misleading
    // `no-dataset` state.
    const report = await validate('dataset-invalid-no-iri.jsonld');
    expect(report.state).toEqual('invalid');
  });

  it('rejects a dataset that has no HTTP IRI', async () => {
    const report = await validate('dataset-invalid-no-http-iri.jsonld');
    expect(report.state).toEqual('no-dataset');
  });

  it('SPARQL-constrained Organization checks produce fully structured results', async () => {
    const report = (await validate(
      'dataset-schema-org-gouda-tijdmachine.ttl',
      new StreamParser(),
    )) as Valid;

    const first = (predicate: ReturnType<typeof shacl>, object: unknown) =>
      [...report.errors.match(null, predicate, object as never)][0]?.subject;
    const literal = (subject: unknown, predicate: ReturnType<typeof shacl>) =>
      [...report.errors.match(subject as never, predicate, null)][0]?.object
        .value;

    const contactPointResult = first(
      shacl('resultPath'),
      rdf.namedNode('https://schema.org/contactPoint'),
    );
    const identifierResult = first(
      shacl('resultPath'),
      rdf.namedNode('https://schema.org/identifier'),
    );
    expect(contactPointResult).toBeDefined();
    expect(identifierResult).toBeDefined();

    for (const [result, expectedSeverity, expectedMessage] of [
      [
        contactPointResult,
        'http://www.w3.org/ns/shacl#Warning',
        'Add a contact point with a name and email address, preferably of the department that manages the dataset or catalogue',
      ],
      [
        identifierResult,
        'http://www.w3.org/ns/shacl#Info',
        'Add an identifier for the organisation, such as a Chamber of Commerce number or ISIL',
      ],
    ] as const) {
      expect(literal(result, shacl('focusNode'))).toEqual(
        'https://www.goudatijdmachine.nl/omeka/api/items/232',
      );
      expect(literal(result, shacl('resultSeverity'))).toEqual(
        expectedSeverity,
      );
      expect(literal(result, shacl('sourceConstraintComponent'))).toEqual(
        'http://www.w3.org/ns/shacl#SPARQLConstraintComponent',
      );
      expect(
        [...report.errors.match(result, shacl('resultMessage'), null)].some(
          (quad) =>
            quad.object.termType === 'Literal' &&
            quad.object.language === 'en' &&
            quad.object.value === expectedMessage,
        ),
      ).toBe(true);
    }
  });

  it('SPARQL-constrained Organization checks skip Person publishers/creators', async () => {
    // Person instances legitimately lack contactPoint and identifier, so the
    // Organization-targeted SPARQL shapes must not fire against them – including
    // when contactPoint is promoted to Violation at v2.0.
    const report = (await validate(
      'dataset-dcat-valid-minimal.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/contactPoint'], 0);
    expectViolations(report, ['https://schema.org/identifier'], 0);
  });

  it('accepts foaf:Agent publishers, per DCAT-AP’s foaf:Agent range for dct:publisher', async () => {
    const report = (await validate(
      'dataset-dcat-valid-agent-publisher.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    expectViolations(report, ['http://purl.org/dc/terms/publisher'], 0);
  });

  it('warns on publisher/creator IRIs that identify something other than the organization', async () => {
    // Collection software addresses and Wikidata wiki pages resolve, but neither
    // identifies the organization; the canonical Wikidata entity IRI does, and a
    // look-alike host is not a supplier’s.
    const report = (await validate(
      'dataset-schema-org-organization-iris.ttl',
      new StreamParser(),
    )) as Valid;
    expect(report.state).toEqual('valid');

    const nonDurable =
      'Use a URI that identifies the organization itself, not an address of its collection software or software supplier';
    const wikidataPage =
      'Use the Wikidata entity URI (such as http://www.wikidata.org/entity/Q474563), not the Wikidata web page';
    const nodeLevelResults = formatReport(report)
      .split('\n')
      .filter((line) => line.includes(']  on <'));
    expect(nodeLevelResults).toEqual([
      `[Warning]  on <https://LITtest.hosting.deventit.net:443/>: ${nonDurable}`,
      `[Warning]  on <https://kleksi.com/>: ${nonDurable}`,
      `[Warning]  on <https://m.wikidata.org/wiki/Q12013217>: ${wikidataPage}`,
      `[Warning]  on <https://valk.hosting.deventit.net/>: ${nonDurable}`,
      `[Warning]  on <https://www.example.org/Atlantispubliek/organisatie>: ${nonDurable}`,
      '[Warning]  on <https://www.wikidata.org/entity/Q17190029>: Use http:// (not https://) in the Wikidata entity URI',
      `[Warning]  on <https://www.wikidata.org/wiki/Q474563>: ${wikidataPage}`,
    ]);
  });

  it('warns on a language tag that is not well-formed', async () => {
    // JSON-LD admits any @language, so `nederlands` (over 8 characters) and `dutch`
    // (no language subtag is that long) reach validation; nl and en-GB pass.
    const report = (await validate(
      'dataset-schema-org-invalid-language-tag.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');

    const languageTag = 'Use a valid language tag, such as nl or en';
    const nodeLevelResults = formatReport(report)
      .split('\n')
      .filter((line) => line.includes(languageTag));
    expect(nodeLevelResults).toEqual([
      `[Warning] https://schema.org/description on <http://data.bibliotheken.nl/id/dataset/rise-alba>: ${languageTag}`,
      `[Warning] https://schema.org/name on <https://example.com/publisher>: ${languageTag}`,
    ]);
  });

  it('captures full SHACL feedback for Gouda Tijdmachine fixture', async () => {
    const report = (await validate(
      'dataset-schema-org-gouda-tijdmachine.ttl',
      new StreamParser(),
    )) as Valid;

    expect(report.state).toEqual('valid');
    expect(formatReport(report)).toMatchInlineSnapshot(`
      "[Info] https://schema.org/about on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: Add a URI describing the dataset’s subject matter or material type (for example from the Network of Terms)
      [Info] https://schema.org/identifier on <https://www.goudatijdmachine.nl/omeka/api/items/232>: Add an identifier for the organisation, such as a Chamber of Commerce number or ISIL
      [Info] https://schema.org/inLanguage on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: Enter the language or languages of the dataset
      [Warning] https://schema.org/contactPoint on <https://www.goudatijdmachine.nl/omeka/api/items/232>: Add a contact point with a name and email address, preferably of the department that manages the dataset or catalogue
      [Warning] https://schema.org/encodingFormat on <https://www.goudatijdmachine.nl/omeka/api/items/3030722>: Remove the SPARQL MIME type from schema:encodingFormat; SPARQL endpoints are declared via schema:usageInfo
      [Warning] https://schema.org/genre on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: schema:genre is deprecated; use schema:about with a URI (for example from the Network of Terms)
      [Warning] https://schema.org/license on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: End the Creative Commons license URI with a slash
      [Warning] https://schema.org/license on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: Use one of the Creative Commons licenses, such as http://creativecommons.org/publicdomain/zero/1.0/ (CC0) or http://creativecommons.org/licenses/by/4.0/ (CC BY 4.0)
      [Warning] https://schema.org/temporalCoverage on <https://www.goudatijdmachine.nl/omeka/api/items/3030723>: Use an ISO 8601 date or time interval (such as ‘2011/2012’, ‘-0431/-0404’ for BCE, or ‘1440/..’) or a web URI
      [Warning] https://schema.org/usageInfo on <https://www.goudatijdmachine.nl/omeka/api/items/3030722>: Add the SPARQL protocol URI (https://www.w3.org/TR/sparql11-protocol/) to schema:usageInfo for SPARQL endpoints"
    `);
  });

  it('warns on a bare compression encodingFormat and on a non-IANA x- prefix', async () => {
    // A dump declared as a bare zip container names how the bytes are packed but
    // not the RDF serialization inside, so it cannot be imported; and the
    // x- prefixed type is not registered with IANA. Both fire as warnings, so the
    // dataset stays valid while the provider is told to declare, for example,
    // application/rdf+xml+zip.
    const report = (await validate(
      'dataset-schema-org-bare-compression-distribution.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');

    const encodingFormatResults = [
      ...report.errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('https://schema.org/encodingFormat'),
      ),
    ].map((quad) => quad.subject);
    // One result per warning shape: bare-compression and non-IANA x- prefix.
    expect(encodingFormatResults).toHaveLength(2);

    for (const result of encodingFormatResults) {
      expect(
        [...report.errors.match(result, shacl('resultSeverity'), null)][0]
          ?.object.value,
      ).toEqual('http://www.w3.org/ns/shacl#Warning');
    }

    const messages = encodingFormatResults.flatMap((result) =>
      [...report.errors.match(result, shacl('resultMessage'), null)]
        .filter(
          (quad) =>
            quad.object.termType === 'Literal' && quad.object.language === 'en',
        )
        .map((quad) => quad.object.value),
    );
    expect(messages).toContain(
      'A bare compression type (such as application/zip or application/gzip) does not indicate the media type of the packaged file(s). Declare the actual media type with a compression suffix, such as application/rdf+xml+zip or text/csv+gzip',
    );
    expect(messages).toContain(
      'Use a registered IANA media type. Media types with the x- prefix (such as application/x-zip-compressed) are not registered with IANA; use the registered type, such as application/zip',
    );
  });

  it('accepts ISO 8601 shortened-end temporal coverage notation', async () => {
    const report = (await validate(
      'dataset-schema-org-temporal-shortened.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    const temporalResults = report.errors.match(
      null,
      shacl('resultPath'),
      rdf.namedNode('https://schema.org/temporalCoverage'),
    );
    expect(temporalResults.size).toEqual(0);
  });

  it('accepts archaeological-scale BCE temporal coverage', async () => {
    const report = (await validate(
      'dataset-schema-org-temporal-archaeological.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    const temporalResults = report.errors.match(
      null,
      shacl('resultPath'),
      rdf.namedNode('https://schema.org/temporalCoverage'),
    );
    expect(temporalResults.size).toEqual(0);
  });

  it('accepts dct:temporal as a dct:PeriodOfTime structured value', async () => {
    // The register rewrites ISO 8601 dct:temporal literals into dct:PeriodOfTime
    // blank nodes (see normalizeTemporalCoverage), which is the canonical DCAT
    // form rendered on the dataset page. The warning shape must treat that
    // structured value as valid; otherwise the crawler flags a spurious warning
    // that the /validate endpoint (which sees the raw literal) never reports.
    const dcatValid = await file('dataset-dcat-valid.jsonld');
    const withPeriod = dcatValid.replace(
      '"dct:temporal": "1939/1945",',
      `"dct:temporal": {
        "@type": "dct:PeriodOfTime",
        "dcat:startDate": { "@value": "1939", "@type": "http://www.w3.org/2001/XMLSchema#gYear" },
        "dcat:endDate": { "@value": "1945", "@type": "http://www.w3.org/2001/XMLSchema#gYear" }
      },`,
    );
    const input = (await rdf
      .dataset()
      .import(
        Readable.from(withPeriod).pipe(createJsonLdParser()),
      )) as unknown as Dataset;
    const report = (await validator.validate(input)) as Valid;
    expect(report.state).toEqual('valid');
    const temporalResults = report.errors.match(
      null,
      shacl('resultPath'),
      rdf.namedNode('http://purl.org/dc/terms/temporal'),
    );
    expect(temporalResults.size).toEqual(0);
  });

  it('warns that schema:genre is deprecated', async () => {
    const report = (await validate(
      'dataset-schema-org-genre-deprecated.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    const genreResults = [
      ...report.errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('https://schema.org/genre'),
      ),
    ].map((quad) => quad.subject);
    expect(genreResults).toHaveLength(1);
    const [genreResult] = genreResults;
    expect(
      [...report.errors.match(genreResult, shacl('resultSeverity'), null)][0]
        ?.object.value,
    ).toEqual('http://www.w3.org/ns/shacl#Warning');
    const messages = [
      ...report.errors.match(genreResult, shacl('resultMessage'), null),
    ]
      .filter(
        (quad) =>
          quad.object.termType === 'Literal' && quad.object.language === 'en',
      )
      .map((quad) => quad.object.value);
    expect(messages).toContain(
      'schema:genre is deprecated; use schema:about with a URI (for example from the Network of Terms)',
    );
  });

  it('accepts schema:about with a SKOS concept URI without warnings', async () => {
    const report = (await validate(
      'dataset-schema-org-about-iri.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/about'], 0);
    expectViolations(report, ['https://schema.org/genre'], 0);
  });

  it('rejects schema:about as a literal with two specific violation messages', async () => {
    const stringAboutFixture = (await file(
      'dataset-schema-org-about-iri.jsonld',
    )) as string;
    const literalAboutJson = stringAboutFixture.replace(
      '"about": { "@id": "http://vocab.getty.edu/aat/300046300" }',
      '"about": "photographs"',
    );
    const input = (await rdf
      .dataset()
      .import(
        Readable.from(literalAboutJson).pipe(createJsonLdParser()),
      )) as unknown as Dataset;
    const report = (await validator.validate(input)) as InvalidDataset;
    expect(report.state).toEqual('invalid');
    // Split shapes: nodeKind and pattern each fire as their own violation with
    // a specific message.
    expectViolations(report, ['https://schema.org/about'], 2);
    const aboutResults = [
      ...report.errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('https://schema.org/about'),
      ),
    ].map((quad) => quad.subject);
    for (const result of aboutResults) {
      expect(
        [...report.errors.match(result, shacl('resultSeverity'), null)][0]
          ?.object.value,
      ).toEqual('http://www.w3.org/ns/shacl#Violation');
    }
  });

  it('validates PropertyValue identifier sub-constraints (propertyID, value, name)', async () => {
    // PropertyValue identifiers carry their own internal structure: propertyID
    // (must be IRI), value (must be xsd:string), name (must be string/langString
    // if present). The fixture has a PropertyValue identifier missing all three –
    // each constraint should fire as its own top-level result. String identifiers
    // would not match the SPARQL filter $this a schema:PropertyValue.
    const report = (await validate(
      'dataset-schema-org-invalid-property-value-identifier.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/propertyID']);
    expectViolations(report, ['https://schema.org/value']);
    expectViolations(report, ['https://schema.org/name']);
  });

  it('reports nested violations', async () => {
    const report = (await validate(
      'dataset-schema-org-multiple-alternate-names.ttl',
      new StreamParser(),
    )) as Valid;

    expect(report.state).toEqual('valid');

    // Once on the organization, regardless of how many predicates reference it.
    expectViolations(report, ['https://schema.org/alternateName']);

    // If dataset is valid, any parent violations must be removed.
    expect(
      report.errors.match(null, shacl('resultSeverity'), shacl('Violation'))
        .size,
    ).toEqual(0);
  });

  it('does not validate inline DataCatalog from includedInDataCatalog', async () => {
    const report = await validate(
      'dataset-schema-org-valid-included-in-data-catalog.jsonld',
    );

    expect(report.state).toEqual('valid');
  });

  it('reports includedInDataCatalog as string literal instead of IRI', async () => {
    const report = (await validate(
      'dataset-schema-org-invalid-included-in-data-catalog.jsonld',
    )) as Valid;

    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/includedInDataCatalog'], 2);
  });

  it('reports spatialCoverage as string literal instead of IRI', async () => {
    const report = (await validate(
      'dataset-schema-org-invalid-spatial-coverage.jsonld',
    )) as Valid;

    expect(report.state).toEqual('valid');
    expectViolations(report, ['https://schema.org/spatialCoverage'], 2);
  });

  it('reports sameAs as string literal instead of IRI', async () => {
    const report = (await validate(
      'dataset-schema-org-invalid-sameas.ttl',
      new StreamParser(),
    )) as Valid;

    expect(report.state).toEqual('valid');
    // Once on the organization, independent of its creator/publisher usage.
    expectViolations(report, ['https://schema.org/sameAs']);
  });

  it('reports non-canonical Creative Commons license URI as warning, not violation', async () => {
    const report = (await validate(
      'dataset-schema-org-license-deed.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    // https://, deed.nl and the missing Creative Commons list entry.
    expectViolations(report, ['https://schema.org/license'], 3);
  });

  it('warns about a Creative Commons license IRI on https://, not on http://', async () => {
    const schemaReport = await validateTurtle(`
      @prefix schema: <https://schema.org/> .

      <https://example.com/dataset> a schema:Dataset ;
        schema:name "Dataset"@en ;
        schema:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        schema:publisher <https://example.com/publisher> ;
        schema:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a schema:Organization ;
        schema:name "Publisher"@en .

      <https://example.com/distribution> a schema:DataDownload ;
        schema:contentUrl <https://example.com/dataset.ttl> ;
        schema:encodingFormat "text/turtle" ;
        schema:license <http://creativecommons.org/publicdomain/zero/1.0/> .
    `);
    expect(schemaReport.state).toEqual('valid');
    expect(
      warningMessages(schemaReport as Valid).filter(
        (message) =>
          message ===
          'Use http:// in the Creative Commons license URI, not https://',
      ),
    ).toHaveLength(1);

    const dcatReport = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:publisher <https://example.com/publisher> ;
        dcat:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/distribution> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.ttl> ;
        dcat:mediaType <https://www.iana.org/assignments/media-types/text/turtle> ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> .
    `);
    expect(dcatReport.state).toEqual('valid');
    expect(warningMessages(dcatReport as Valid)).toContain(
      'Use http:// in the Creative Commons license URL, not https://',
    );
  });

  it('reports split date and IRI failures with specific messages, not generic sh:node fallback', async () => {
    // Regression: a previous refactor moved the datatype/pattern checks into
    // reusable NodeShapes referenced via sh:node, which caused shacl-engine to
    // emit the generic "Value does not have shape …" message. The checks must
    // be inlined as separate property shapes so each carries its own sh:message.
    const report = (await validate(
      'dataset-schema-org-invalid-date-and-iri.ttl',
      new StreamParser(),
    )) as Valid;

    const messagesFor = (path: string) =>
      [...report.errors.match(null, shacl('resultPath'), rdf.namedNode(path))]
        .map((quad) => quad.subject)
        .flatMap((resultNode) => [
          ...report.errors.match(
            resultNode as never,
            shacl('resultMessage'),
            null,
          ),
        ])
        .filter(
          (quad) =>
            quad.object.termType === 'Literal' && quad.object.language === 'en',
        )
        .map((quad) => quad.object.value)
        .sort();

    // datePublished "not-a-date": wrong datatype AND wrong format
    expect(messagesFor('https://schema.org/datePublished')).toEqual([
      'Use a value of type xsd:date, xsd:dateTime, schema:Date or schema:DateTime',
      'Use an ISO 8601 date, such as 2026-04-14 or 2026-04-14T10:30:00',
    ]);

    // dateModified "2024-01-15": plain string literal (wrong datatype) but
    // lexical form matches the ISO pattern – exactly one message expected.
    expect(messagesFor('https://schema.org/dateModified')).toEqual([
      'Use a value of type xsd:date, xsd:dateTime, schema:Date or schema:DateTime',
    ]);

    // spatialCoverage "Netherlands": not an IRI and does not start with http(s)
    expect(messagesFor('https://schema.org/spatialCoverage')).toEqual([
      'Use a value of type URI (RDF resource), not text',
      'Use a web URI starting with http:// or https://',
    ]);

    // includedInDataCatalog "ftp://…": literal with non-http(s) scheme
    expect(messagesFor('https://schema.org/includedInDataCatalog')).toEqual([
      'Use a value of type URI (RDF resource), not text',
      'Use a web URI starting with http:// or https://',
    ]);

    // No generic sh:node fallback leaked through.
    const allMessages = [
      ...report.errors.match(null, shacl('resultMessage'), null),
    ].map((quad) => quad.object.value);
    expect(allMessages).not.toContain('Value does not have shape');
    expect(
      allMessages.some((message) =>
        message.startsWith('Value does not have shape'),
      ),
    ).toBe(false);
  });

  it('reports multiple publishers with a max-count message, not the min-count message', async () => {
    // Regression: min-count and max-count on schema:publisher previously shared
    // a single sh:message ("Add a publisher"), so a dataset with two publishers
    // returned a misleading result message. Each failure mode must carry its
    // own message.
    const report = (await validate(
      'dataset-schema-org-multiple-publishers.jsonld',
    )) as InvalidDataset;

    expect(report.state).toBe('invalid');

    const publisherMessages = [
      ...report.errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('https://schema.org/publisher'),
      ),
    ]
      .map((quad) => quad.subject)
      .flatMap((resultNode) => [
        ...report.errors.match(
          resultNode as never,
          shacl('resultMessage'),
          null,
        ),
      ])
      .filter(
        (quad) =>
          quad.object.termType === 'Literal' && quad.object.language === 'en',
      )
      .map((quad) => quad.object.value);

    expect(publisherMessages).toContain('Use at most one publisher');
    expect(publisherMessages).not.toContain('Add a publisher');
  });

  it('reports invalid encoding format', async () => {
    const report = await validate(
      'dataset-schema-org-invalid-encoding-format.jsonld',
    );
    expect(report.state).toBe('invalid');
    expectViolations(report as InvalidDataset, [
      'https://schema.org/encodingFormat',
    ]);
  });

  it('reports a distribution with neither encodingFormat nor usageInfo', async () => {
    // Guards the specific message of the node-level sh:or on DistributionShape.
    // It does not guard the shape’s well-formedness: shacl-engine also accepted
    // the earlier path-less variant that pySHACL and Jena rejected.
    const report = await validate(
      'dataset-schema-org-distribution-missing-format-or-usage.jsonld',
    );
    expect(report.state).toBe('invalid');
    const results = [
      ...(report as InvalidDataset).errors.match(
        null,
        shacl('resultMessage'),
        rdf.literal(
          'Specify the dataset format in schema:encodingFormat (such as application/n-triples) or the API protocol in schema:usageInfo (such as https://www.w3.org/TR/sparql11-protocol/)',
          'en',
        ),
      ),
    ];
    expect(results).toHaveLength(1);
  });

  it('flags non-https documentation on a distribution', async () => {
    const jsonld = JSON.stringify({
      '@context': 'https://schema.org/',
      '@type': 'Dataset',
      '@id': 'https://example.com/dataset/distribution-documentation',
      name: 'Dataset with distribution documentation',
      license: 'https://creativecommons.org/publicdomain/zero/1.0/',
      publisher: {
        '@type': 'Organization',
        '@id': 'https://example.com/publisher',
        name: 'Example Publisher',
      },
      distribution: [
        {
          '@type': 'DataDownload',
          encodingFormat: 'text/turtle',
          contentUrl: 'https://example.com/dataset.ttl',
          documentation: 'http://example.com/dataset/docs',
        },
      ],
    });
    const input = (await rdf
      .dataset()
      .import(
        Readable.from(jsonld).pipe(createJsonLdParser()),
      )) as unknown as Dataset;
    const report = (await validator.validate(input)) as InvalidDataset;
    expect(report.state).toEqual('invalid');
    expectViolations(report, ['https://schema.org/documentation']);
  });

  it('reports missing class', async () => {
    const report = await validate(
      'dataset-schema-missing-publisher-class.ttl',
      new StreamParser(),
    );
    expect(report.state).toEqual('invalid');
  });

  it('reports dataset with no license on either dataset or distribution', async () => {
    const report = await validate('dataset-schema-org-no-license.jsonld');
    expect(report.state).toBe('invalid');
  });

  it('accepts dataset with license on dataset but not on distribution', async () => {
    const report = await validate('dataset-schema-org-valid-minimal.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('accepts a DCAT distribution that has only a dcat:downloadURL', async () => {
    const report = await validate('dataset-dcat-download-url-only.jsonld');
    expect(report.state).toEqual('valid');
  });

  it('does not warn when dataset license is absent but distribution carries one', async () => {
    // DCAT-AP-NL places license on the distribution. The schema.org
    // DatasetShape requires schema:license, but this fixture is pure DCAT
    // (dcat:Dataset) so the schema.org shape does not fire on it.
    const report = (await validate(
      'dataset-dcat-license-on-distribution.jsonld',
    )) as Valid;
    expect(report.state).toEqual('valid');
    const licenseResults = [
      ...report.errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('https://schema.org/license'),
      ),
    ];
    expect(licenseResults).toHaveLength(0);
  });

  it('emits uniqueLang violation once per focus node, not once per shape', async () => {
    // Regression: Organization and Person shapes both targeted objects of
    // dct:publisher and dct:creator with identical foaf:name constraints, so
    // every uniqueLang violation fired twice on the same focus node.
    const report = (await validate(
      'dataset-dcat-organization-person-duplicate-shapes.jsonld',
    )) as Valid;
    const foafName = rdf.namedNode('http://xmlns.com/foaf/0.1/name');
    const uniqueLangResults = [
      ...report.errors.match(null, shacl('resultPath'), foafName),
    ]
      .map((quad) => quad.subject)
      .filter(
        (resultNode) =>
          [
            ...report.errors.match(
              resultNode as never,
              shacl('sourceConstraintComponent'),
              shacl('UniqueLangConstraintComponent'),
            ),
          ].length > 0,
      );
    expect(uniqueLangResults).toHaveLength(1);
  });

  it('does not emit spurious foaf:name violations when publisher equals creator', async () => {
    const report = (await validate(
      'dataset-dcat-publisher-equals-creator.jsonld',
    )) as Valid;
    const foafName = rdf.namedNode('http://xmlns.com/foaf/0.1/name');
    const foafNameResults = [
      ...report.errors.match(null, shacl('resultPath'), foafName),
    ];
    expect(foafNameResults).toHaveLength(0);
  });

  it('rejects a dcat:Dataset that is a blank node instead of an http(s) IRI', async () => {
    // The dcat:DatasetShape requires a web IRI as the dataset identifier, just
    // like the schema.org DatasetShape – a blank-node dataset has no stable,
    // dereferenceable identifier the register can index.
    const report = (await validate(
      'dataset-dcat-blank-node.jsonld',
    )) as InvalidDataset;
    expect(report.state).toEqual('invalid');
    const nodeKindViolations = [
      ...report.errors.match(
        null,
        shacl('sourceConstraintComponent'),
        shacl('NodeKindConstraintComponent'),
      ),
    ];
    expect(nodeKindViolations).toHaveLength(1);
  });

  it('warns about the version 2.0 rules that tighten an existing property on a Schema.org description', async () => {
    // Version 2.0 rejects these; until then each must surface as a warning so
    // publishers can prepare, rather than pass silently.
    const report = await validateTurtle(`
      @prefix schema: <https://schema.org/> .
      @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

      [] a schema:DataCatalog ;
        schema:name "Catalog"@en ;
        schema:dataset <https://example.com/dataset> .

      <https://example.com/dataset> a schema:Dataset ;
        schema:name "Dataset"@en ;
        schema:license "CC0" ;
        schema:inLanguage "Dutch" ;
        schema:publisher <https://example.com/publisher> ;
        schema:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a schema:Organization ;
        schema:name "Publisher"@en .

      <https://example.com/distribution> a schema:DataDownload ;
        schema:contentUrl "https://example.com/dataset.ttl"^^xsd:anyURI ;
        schema:encodingFormat "text/turtle", "application/n-triples" ;
        schema:license "CC0" ;
        schema:inLanguage "Dutch" .
    `);

    expect(report.state).toEqual('valid');
    const messages = warningMessages(report as Valid);
    expect(messages).toContain('Give the data catalog a URI');
    expect(messages).toContain('Use at most one MIME type per distribution');
    expect(
      messages.filter(
        (message) => message === 'Use a BCP 47 language code, such as nl or en',
      ),
    ).toHaveLength(2);
    // The dataset license, the distribution license and the contentUrl.
    expect(
      messages.filter(
        (message) =>
          message === 'Use a value of type URI (RDF resource), not text',
      ),
    ).toHaveLength(3);
  });

  it('warns about the version 2.0 rules for media type and language on a DCAT description', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        dct:language "nl" ;
        dct:publisher <https://example.com/publisher> ;
        dcat:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/distribution> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.ttl> ;
        dcat:mediaType "text/turtle", "application/n-triples" ;
        dct:language <https://example.com/language/nl> .
    `);

    expect(report.state).toEqual('valid');
    const messages = warningMessages(report as Valid);
    expect(messages).toContain('Use at most one media type per distribution');
    // One per dct:language value: the language code and the IRI outside the list.
    expect(
      messages.filter((message) =>
        message.startsWith('Use a language URI from the EU list'),
      ),
    ).toHaveLength(2);
  });

  it('warns about a placeholder or doubly prefixed email address on a Schema.org contact point', async () => {
    // Reserved names are template defaults nobody filled in; a real domain
    // that merely contains or starts with one of them is fine.
    const report = await validateTurtle(`
      @prefix schema: <https://schema.org/> .

      <https://example.com/dataset> a schema:Dataset ;
        schema:name "Dataset"@en ;
        schema:license <http://creativecommons.org/publicdomain/zero/1.0/> ;
        schema:publisher <https://example.com/publisher> ;
        schema:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a schema:Organization ;
        schema:name "Publisher"@en ;
        schema:email "info@example.org" ;
        schema:contactPoint [
          a schema:ContactPoint ;
          schema:name "Datasets"@en ;
          schema:email
            "info@example.org",
            "info@museum.test",
            "mailto:mailto:datasets@kb.nl",
            "info@myexample.org",
            "info@example.nl",
            "info@example.org.nl",
            "info@example-museum.nl",
            "info@testmuseum.nl"
        ] .

      <https://example.com/distribution> a schema:DataDownload ;
        schema:contentUrl <https://example.com/dataset.ttl> ;
        schema:encodingFormat "text/turtle" .
    `);

    expect(report.state).toEqual('valid');
    // The organization’s own schema:email is not a contact point’s.
    expect(flaggedValues(report as Valid, placeholderEmail)).toEqual([
      'info@example.org',
      'info@museum.test',
    ]);
    expect(flaggedValues(report as Valid, doubleMailto)).toEqual([
      'mailto:mailto:datasets@kb.nl',
    ]);
  });

  it('warns about a placeholder or doubly prefixed email address on a DCAT contact point', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      @prefix vcard: <http://www.w3.org/2006/vcard/ns#> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        dct:publisher <https://example.com/publisher> ;
        dcat:contactPoint [
          a vcard:Kind ;
          vcard:fn "Datasets"@en ;
          vcard:hasEmail
            <mailto:datasets@Mail.Example.COM>,
            <mailto:info@example.org,datasets@kb.nl>,
            <mailto:info@example.org?subject=Datasets>,
            <mailto:mailto:collections@kb.nl>,
            <mailto:%20mailto:archive@kb.nl>,
            <mailto:library@kb.nl>,
            <mailto:info@example.org.nl>
        ] ;
        dcat:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/distribution> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.ttl> ;
        dcat:mediaType <https://www.iana.org/assignments/media-types/text/turtle> .
    `);

    expect(report.state).toEqual('valid');
    expect(flaggedValues(report as Valid, placeholderEmail)).toEqual([
      'mailto:datasets@Mail.Example.COM',
      'mailto:info@example.org,datasets@kb.nl',
      'mailto:info@example.org?subject=Datasets',
    ]);
    expect(flaggedValues(report as Valid, doubleMailto)).toEqual([
      'mailto:%20mailto:archive@kb.nl',
      'mailto:mailto:collections@kb.nl',
    ]);
  });

  it('warns about a DCAT catalog without a URI, as about a Schema.org one', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .

      [] a dcat:Catalog ;
        dct:title "Blank catalog"@en ;
        dct:publisher <https://example.com/publisher> ;
        dcat:dataset <https://example.com/dataset> .

      <https://example.com/catalog> a dcat:Catalog ;
        dct:title "Catalog"@en ;
        dct:publisher <https://example.com/publisher> ;
        dcat:dataset <https://example.com/dataset> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        dct:publisher <https://example.com/publisher> ;
        dcat:distribution <https://example.com/distribution> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/distribution> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.ttl> ;
        dcat:mediaType <https://www.iana.org/assignments/media-types/text/turtle> .
    `);

    expect(report.state).toEqual('valid');
    const messages = warningMessages(report as Valid);
    expect(
      messages.filter((message) => message === 'Give the data catalog a URI'),
    ).toHaveLength(1);
  });

  it('warns about compression in a DCAT media type, which belongs in dcat:compressFormat', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        dct:publisher <https://example.com/publisher> ;
        dcat:distribution <https://example.com/bare>, <https://example.com/suffix>,
          <https://example.com/compressed> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/bare> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.zip> ;
        dcat:mediaType <https://www.iana.org/assignments/media-types/application/zip> .

      <https://example.com/suffix> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.ttl.gz> ;
        dcat:mediaType "text/turtle+gzip" .

      <https://example.com/compressed> a dcat:Distribution ;
        dcat:accessURL <https://example.com/dataset.csv.gz> ;
        dcat:mediaType <https://www.iana.org/assignments/media-types/text/csv> ;
        dcat:compressFormat <https://www.iana.org/assignments/media-types/application/gzip> .
    `);

    expect(report.state).toEqual('valid');
    const messages = warningMessages(report as Valid);
    expect(
      messages.filter((message) =>
        message.startsWith('Give the compression type'),
      ),
    ).toHaveLength(1);
    expect(
      messages.filter((message) =>
        message.startsWith('Move the compression suffix'),
      ),
    ).toHaveLength(1);
  });

  it('recommends an identifier for a DCAT organization, not for a person', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> ;
        dct:publisher <https://example.com/publisher> ;
        dct:creator <https://example.com/creator>, <https://example.com/identified> .

      <https://example.com/publisher> a foaf:Organization ;
        foaf:name "Publisher"@en .

      <https://example.com/creator> a foaf:Person ;
        foaf:name "Creator"@en .

      <https://example.com/identified> a foaf:Organization ;
        foaf:name "Identified"@en ;
        dct:identifier "NL-AmISG" .
    `);

    expect(report.state).toEqual('valid');
    const focusNodes = [
      ...(report as Valid).errors.match(
        null,
        shacl('resultPath'),
        rdf.namedNode('http://purl.org/dc/terms/identifier'),
      ),
    ].map(
      (quad) =>
        [...(report as Valid).errors.match(quad.subject, shacl('focusNode'))][0]
          ?.object.value,
    );
    expect(focusNodes).toEqual(['https://example.com/publisher']);
  });

  it('rejects a DCAT description without a publisher', async () => {
    const report = await validateTurtle(`
      @prefix dcat: <http://www.w3.org/ns/dcat#> .
      @prefix dct: <http://purl.org/dc/terms/> .

      <https://example.com/dataset> a dcat:Dataset ;
        dct:title "Dataset"@en ;
        dct:license <https://creativecommons.org/publicdomain/zero/1.0/> .
    `);

    expect(report.state).toEqual('invalid');
  });
});

export const validate = async (filename: string, parser?: Transform) =>
  validator.validate(await dataset(filename, parser));

export const dataset = async (filename: string, parser?: Transform) => {
  const content = await file(filename);
  const stream = Readable.from(content);

  return (await rdf
    .dataset()
    .import(stream.pipe(parser ?? createJsonLdParser()))) as unknown as Dataset;
};

const validateTurtle = async (turtle: string) =>
  validator.validate(
    (await rdf
      .dataset()
      .import(
        Readable.from(turtle).pipe(new StreamParser()),
      )) as unknown as Dataset,
  );

const warningMessages = (report: InvalidDataset | Valid): string[] =>
  [...report.errors.match(null, shacl('resultSeverity'), shacl('Warning'))]
    .flatMap((quad) => [
      ...report.errors.match(quad.subject, shacl('resultMessage'), null),
    ])
    .filter(
      (quad) =>
        quad.object.termType === 'Literal' && quad.object.language === 'en',
    )
    .map((quad) => quad.object.value);

const datasetNotInSchemaCatalog =
  'The data catalog in this document does not list this dataset. Add schema:dataset with this dataset’s URI to the data catalog, so the catalog is complete';

const catalogLinkShapes = new Set([
  'https://def.nde.nl/dataset#DatacatalogWithoutDatasetShape',
  'https://def.nde.nl/dataset#DatasetNotInCatalogShape',
  'http://www.w3.org/ns/dcat#CatalogWithoutDatasetShape',
  'http://www.w3.org/ns/dcat#DatasetNotInCatalogShape',
]);

/**
 * Results of the shapes that check whether a catalog lists the datasets in its document, as
 * Warnings sorted by focus node; a blank focus node is shown as `_:blank`.
 */
const catalogLinkResults = (report: InvalidDataset | Valid) =>
  [...report.errors.match(null, shacl('sourceShape'), null)]
    .filter((quad) => catalogLinkShapes.has(quad.object.value))
    .map((quad) => {
      const object = (property: string) =>
        [...report.errors.match(quad.subject, shacl(property), null)].map(
          (result) => result.object,
        );
      expect(object('resultSeverity')[0]?.value).toEqual(
        'http://www.w3.org/ns/shacl#Warning',
      );
      const [focusNode] = object('focusNode');
      return {
        focusNode:
          focusNode?.termType === 'BlankNode' ? '_:blank' : focusNode?.value,
        path: object('resultPath')[0]?.value,
        message: object('resultMessage').find(
          (message) =>
            message.termType === 'Literal' && message.language === 'en',
        )?.value,
      };
    })
    .sort((a, b) => ((a.focusNode ?? '') < (b.focusNode ?? '') ? -1 : 1));

const placeholderEmail =
  'Replace the placeholder email address of the contact point with a real one';
const doubleMailto =
  'Remove the duplicate mailto: from the email address of the contact point';

const flaggedValues = (
  report: InvalidDataset | Valid,
  message: string,
): string[] =>
  [...report.errors.match(null, shacl('resultMessage'), null)]
    .filter(
      (quad) =>
        quad.object.termType === 'Literal' &&
        quad.object.language === 'en' &&
        quad.object.value === message,
    )
    .flatMap((quad) => [
      ...report.errors.match(quad.subject, shacl('value'), null),
    ])
    .map((quad) => quad.object.value)
    .sort();

const formatReport = (report: InvalidDataset | Valid): string => {
  const literal = (subject: unknown, predicate: ReturnType<typeof shacl>) =>
    [...report.errors.match(subject as never, predicate, null)][0]?.object
      .value ?? '';

  const resultNodes = [
    ...report.errors.match(null, rdfType, shacl('ValidationResult')),
  ].map((quad) => quad.subject);

  const lines = resultNodes.map((node) => {
    const severity =
      literal(node, shacl('resultSeverity')).split('#').pop() ?? '';
    const path = literal(node, shacl('resultPath'));
    const focus = literal(node, shacl('focusNode'));
    const message =
      [...report.errors.match(node, shacl('resultMessage'), null)].find(
        (quad) =>
          quad.object.termType === 'Literal' && quad.object.language === 'en',
      )?.object.value ?? '';
    return `[${severity}] ${path} on <${focus}>: ${message}`;
  });

  return lines.sort().join('\n');
};

const rdfType = rdf.namedNode(
  'http://www.w3.org/1999/02/22-rdf-syntax-ns#type',
);

const expectViolations = (
  report: InvalidDataset | Valid,
  violationPaths: string[],
  number = 1,
) =>
  violationPaths.forEach((violationPath) => {
    const violations = report.errors.match(
      null,
      shacl('resultPath'),
      rdf.namedNode(violationPath),
    );

    expect(violations.size).toEqual(number);
  });
