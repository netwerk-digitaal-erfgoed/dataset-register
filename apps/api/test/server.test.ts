import nock from 'nock';
import type { Mock } from 'vitest';
import { FastifyInstance } from 'fastify';
import { Server } from 'http';
import { server } from '../src/server.js';
import { registrar } from '../src/register.js';
import {
  DatasetRemover,
  readUrl,
  RegistrationStore,
  ShaclEngineValidator,
  type InvalidDataset,
  type Valid,
  type Validator,
  validationsCounter,
} from '@dataset-register/core';
import {
  file,
  MockAllowedRegistrationDomainStore,
  MockDatasetStore,
  MockDistributionHealthStore,
  MockDistributionValidityStore,
  MockRatingStore,
  MockRegistrationStore,
  MockValidationReportStore,
} from '@dataset-register/core/test-utils';
import { Registration } from '@dataset-register/core';
import type { DatasetCore } from '@rdfjs/types';
import { fileURLToPath, URL } from 'url';
import { dirname } from 'path';
import factory from 'rdf-ext';

let httpServer: FastifyInstance<Server>;
const registrationStore = new MockRegistrationStore();
const datasetStore = new MockDatasetStore();

function remover(
  registrationStore: RegistrationStore,
  datasetStore: MockDatasetStore,
): DatasetRemover {
  return new DatasetRemover({
    registrationStore,
    datasetStore,
    ratingStore: new MockRatingStore(),
    distributionHealthStore: new MockDistributionHealthStore(),
    distributionValidityStore: new MockDistributionValidityStore(),
  });
}

/** A stored description of `datasetIri`, as the crawler or a registration would store it. */
function datasetDescription(datasetIri: URL) {
  return factory.dataset([
    factory.quad(
      factory.namedNode(datasetIri.toString()),
      factory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
      factory.namedNode('http://www.w3.org/ns/dcat#Dataset'),
    ),
  ]);
}

/**
 * The recorded fixture bodies are not byte-exact copies of the original
 * responses, so their Content-Length headers overstate them, and nock 15 waits
 * for the missing bytes forever. Drop the header so each reply ends with its body.
 */
const fixtureOptions: nock.BackOptions = {
  before: (definition) => {
    const rawHeaders: unknown = definition.rawHeaders;
    if (Array.isArray(rawHeaders)) {
      const index = rawHeaders.findIndex(
        (value, position) =>
          position % 2 === 0 &&
          String(value).toLowerCase() === 'content-length',
      );
      if (index !== -1) {
        rawHeaders.splice(index, 2);
      }
    } else if (definition.rawHeaders) {
      for (const name of Object.keys(definition.rawHeaders)) {
        if (name.toLowerCase() === 'content-length') {
          delete definition.rawHeaders[name];
        }
      }
    }
  },
};

/**
 * Parse a Server-Sent Events stream body into its individual events. This is
 * an intentionally independent parser (the browser client has its own in
 * validation.ts) so the test validates the server's wire format on its own
 * terms rather than through the client's parsing assumptions.
 */
function parseSse(body: string): { event: string; data: string }[] {
  return body
    .split('\n\n')
    .filter((block) => block.trim() !== '')
    .map((block) => {
      const event = /^event: (.*)$/m.exec(block)?.[1] ?? 'message';
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice('data: '.length))
        .join('\n');
      return { event, data };
    });
}

describe('Server', () => {
  const register = vi.fn(
    registrar(
      registrationStore,
      datasetStore,
      remover(registrationStore, datasetStore),
    ),
  );
  const onDatasetsChanged = vi.fn<() => void>();

  /** Await the registration that `POST /datasets` runs after its response. */
  async function registered(): Promise<void> {
    expect(register).toHaveBeenCalledOnce();
    await register.mock.results[0]?.value;
  }

  beforeAll(async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    httpServer = await server(
      datasetStore,
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      new ShaclEngineValidator(shacl),
      shacl,
      '/',
      { logger: true },
      remover(registrationStore, datasetStore),
      undefined,
      onDatasetsChanged,
      register,
    );

    nock.back.fixtures = dirname(fileURLToPath(import.meta.url)) + '/http';
    nock.back.setMode('record');
  });

  beforeEach(() => {
    register.mockClear();
    onDatasetsChanged.mockClear();
  });

  // Let no registration keep writing to the shared stores while the next test runs.
  afterEach(async () => {
    await Promise.allSettled(
      register.mock.results.map((result) => result.value),
    );
  });

  afterAll(() => {
    nock.restore();
  });

  it('shows documentation as HTML', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/',
      headers: { Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(200);
    expect(response.headers['content-type']).toEqual(
      'text/html; charset=utf-8',
    );
  });

  it('shows documentation as JSON', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/json',
      headers: { Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(200);
  });

  it('rejects validation requests without URL', async () => {
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('handles malformed JSON in request body', async () => {
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: 'not valid json {',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('rejects validation requests that point to 404 URL', async () => {
    nock('https://example.com/').get('/404').reply(404);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/404',
      }),
    });
    expect(response.statusCode).toEqual(404);
  });

  it('rejects validation requests that point to URL with empty response and no well-known datacatalog', async () => {
    nock('https://example.com/')
      .get('/200')
      .reply(200, '', { 'Content-Type': 'text/turtle' });
    nock('https://example.com').get('/.well-known/datacatalog').reply(404);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/200',
      }),
    });
    expect(response.statusCode).toEqual(406);
    expect(response.payload).toEqual(
      '{"@context":"http://www.w3.org/ns/hydra/core#","@type":"Error","title":"No dataset found at URL https://example.com/200","description":"The provided URL does not contain either a schema:Dataset or a dcat:Dataset. Please ensure your submitted URL includes at least one dataset description."}',
    );
    expect(response.json()['title']).toEqual(
      'No dataset found at URL https://example.com/200',
    );
    expect(response.json()['description']).toContain(
      'The provided URL does not contain either a schema:Dataset or a dcat:Dataset.',
    );
  });

  it('discovers datasets via well-known datacatalog when URL has no dataset', async () => {
    nock('https://example.com/')
      .get('/no-dataset')
      .reply(200, '', { 'Content-Type': 'text/turtle' });
    const catalogContent = await file('dataset-dcat-valid-minimal.jsonld');
    nock('https://example.com')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/.well-known/datacatalog')
      .reply(200, catalogContent);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/no-dataset',
      }),
    });
    expect(response.statusCode).toEqual(200);
  });

  it('surfaces the fetch reason when the URL cannot be fetched (e.g. redirect loop)', async () => {
    const wrapped = new TypeError('fetch failed', {
      cause: new Error('redirect count exceeded'),
    });
    nock('https://example.com/').get('/loop').replyWithError(wrapped);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/loop',
      }),
    });
    expect(response.statusCode).toEqual(406);
    expect(response.json()['title']).toContain(
      'Could not fetch URL https://example.com/loop',
    );
    expect(response.json()['description']).toContain('redirect count exceeded');
  });

  it('rejects validation requests that point to URL with invalid Content-Type', async () => {
    nock('https://example.com/')
      .get('/invalid-content-type')
      .reply(200, '', { 'Content-Type': 'nope' });
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/invalid-content-type',
      }),
    });
    expect(response.statusCode).toEqual(406);
    expect(response.json()['title']).toEqual(
      'Invalid Content-Type at https://example.com/invalid-content-type',
    );
    expect(response.json()['description']).toContain(
      'URL returned an unrecognized or invalid Content-Type header: nope.',
    );
  });

  it('responds with 200 to valid dataset requests', async () => {
    const { nockDone } = await nock.back('valid-dataset.json', fixtureOptions);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
      }),
    });
    nockDone();
    expect(response.statusCode).toEqual(200);
    expect(response.headers['content-type']).toEqual(
      'application/ld+json; charset=utf-8',
    );
    console.log(response.body);
    expect(response.payload).not.toEqual('');
  });

  it('streams progress events then a report when the client accepts text/event-stream', async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    const progressingValidator: Validator = {
      async validate(_input, onProgress) {
        onProgress?.(0, 2);
        onProgress?.(1, 2);
        onProgress?.(2, 2);
        // `readUrl` yields a DatasetCore; cast to the report's richer Dataset
        // type – the streaming path only iterates its quads.
        return { state: 'valid', errors: shacl } as Valid;
      },
    };
    const streamingServer = await server(
      new MockDatasetStore(),
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      progressingValidator,
      shacl,
      '/',
      { logger: false },
    );
    nock('https://example.com/')
      .get('/streamed')
      .reply(200, '<https://example.com/s> <https://example.com/p> "o" .', {
        'Content-Type': 'text/turtle',
      });

    const response = await streamingServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: {
        'Content-Type': 'application/ld+json',
        Accept: 'text/event-stream',
      },
      payload: JSON.stringify({ '@id': 'https://example.com/streamed' }),
    });

    expect(response.statusCode).toEqual(200);
    expect(response.headers['content-type']).toContain('text/event-stream');

    const events = parseSse(response.payload);
    const progress = events.filter((event) => event.event === 'progress');
    expect(progress.map((event) => JSON.parse(event.data))).toEqual([
      { completed: 0, total: 2 },
      { completed: 1, total: 2 },
      { completed: 2, total: 2 },
    ]);

    const report = events.find((event) => event.event === 'report');
    expect(report).toBeDefined();
    expect(Array.isArray(JSON.parse(report?.data ?? ''))).toBe(true);
  });

  it('streams an error event when no dataset is found and the client accepts text/event-stream', async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    const noDatasetValidator: Validator = {
      async validate() {
        return { state: 'no-dataset' };
      },
    };
    const streamingServer = await server(
      new MockDatasetStore(),
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      noDatasetValidator,
      shacl,
      '/',
      { logger: false },
    );
    nock('https://example.com/')
      .get('/empty')
      .reply(200, '<https://example.com/s> <https://example.com/p> "o" .', {
        'Content-Type': 'text/turtle',
      });

    const response = await streamingServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: {
        'Content-Type': 'application/ld+json',
        Accept: 'text/event-stream',
      },
      payload: JSON.stringify({ '@id': 'https://example.com/empty' }),
    });

    expect(response.headers['content-type']).toContain('text/event-stream');
    const error = parseSse(response.payload).find(
      (event) => event.event === 'error',
    );
    expect(error).toBeDefined();
    expect(JSON.parse(error?.data ?? '{}').title).toEqual(
      'No dataset found at URL https://example.com/empty',
    );
  });

  it('ends the stream cleanly when validation throws mid-stream', async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    const failingValidator: Validator = {
      async validate(_input, onProgress) {
        onProgress?.(0, 1);
        throw new Error('probe exploded');
      },
    };
    const streamingServer = await server(
      new MockDatasetStore(),
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      failingValidator,
      shacl,
      '/',
      { logger: false },
    );
    nock('https://example.com/')
      .get('/boom')
      .reply(200, '<https://example.com/s> <https://example.com/p> "o" .', {
        'Content-Type': 'text/turtle',
      });

    const response = await streamingServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: {
        'Content-Type': 'application/ld+json',
        Accept: 'text/event-stream',
      },
      payload: JSON.stringify({ '@id': 'https://example.com/boom' }),
    });

    // The partial progress was delivered, then an error frame surfaces the
    // failure (instead of a silent close), and no report frame is sent.
    const events = parseSse(response.payload);
    expect(events.some((event) => event.event === 'progress')).toBe(true);
    expect(events.some((event) => event.event === 'report')).toBe(false);
    const error = events.find((event) => event.event === 'error');
    expect(error).toBeDefined();
    expect(JSON.parse(error?.data ?? '{}').statusCode).toEqual(500);
  });

  it('survives a client that disconnects while validation is still sending progress', async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    let clientDisconnected!: () => void;
    const disconnected = new Promise<void>((resolve) => {
      clientDisconnected = resolve;
    });
    const slowValidator: Validator = {
      async validate(_input, onProgress) {
        onProgress?.(0, 2);
        await disconnected;
        // The probe keeps reporting progress to a client that is gone.
        onProgress?.(1, 2);
        // Stay busy for a macrotask: Node reports a rejection that is still
        // unobserved by then as unhandled.
        await new Promise((resolve) => setImmediate(resolve));
        return { state: 'valid', errors: shacl } as Valid;
      },
    };
    const streamingServer = await server(
      new MockDatasetStore(),
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      slowValidator,
      shacl,
      '/',
      { logger: false },
    );
    nock('https://example.com/')
      .get('/abandoned')
      .reply(200, '<https://example.com/s> <https://example.com/p> "o" .', {
        'Content-Type': 'text/turtle',
      });
    const unhandledRejections: unknown[] = [];
    const recordUnhandledRejection = (reason: unknown) =>
      unhandledRejections.push(reason);
    process.on('unhandledRejection', recordUnhandledRejection);
    const countValidation = vi.spyOn(validationsCounter, 'add');
    // A real socket is the only way to close the connection mid-stream.
    nock.enableNetConnect('127.0.0.1');

    try {
      const serverSawClose = new Promise<void>((resolve) => {
        streamingServer.server.on('connection', (socket) =>
          socket.on('close', () => setImmediate(resolve)),
        );
      });
      const address = await streamingServer.listen({
        port: 0,
        host: '127.0.0.1',
      });
      const abortController = new AbortController();
      const response = await fetch(`${address}/datasets/validate`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/ld+json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({ '@id': 'https://example.com/abandoned' }),
        signal: abortController.signal,
      });
      // Hang up once the first progress frame arrives.
      await response.body?.getReader().read();
      abortController.abort();
      // Resume progress only once the server has seen the socket close.
      await serverSawClose;
      clientDisconnected();
      await vi.waitFor(() => expect(countValidation).toHaveBeenCalled());

      expect(unhandledRejections).toEqual([]);
      expect(countValidation).toHaveBeenCalledWith(1, { status: 499 });
    } finally {
      process.off('unhandledRejection', recordUnhandledRejection);
      countValidation.mockRestore();
      nock.disableNetConnect();
      await streamingServer.close();
    }
  });

  it('streams a report (not a 4xx) for an invalid dataset over text/event-stream', async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    const invalidValidator: Validator = {
      async validate(_input, onProgress) {
        onProgress?.(0, 1);
        // `readUrl` yields a DatasetCore; the streaming path only iterates it.
        return { state: 'invalid', errors: shacl } as InvalidDataset;
      },
    };
    const streamingServer = await server(
      new MockDatasetStore(),
      registrationStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      invalidValidator,
      shacl,
      '/',
      { logger: false },
    );
    nock('https://example.com/')
      .get('/invalid')
      .reply(200, '<https://example.com/s> <https://example.com/p> "o" .', {
        'Content-Type': 'text/turtle',
      });

    const response = await streamingServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: {
        'Content-Type': 'application/ld+json',
        Accept: 'text/event-stream',
      },
      payload: JSON.stringify({ '@id': 'https://example.com/invalid' }),
    });

    // Like the valid case, invalid datasets stream a report frame; the browser
    // reads sh:conforms to tell them apart.
    expect(response.headers['content-type']).toContain('text/event-stream');
    const report = parseSse(response.payload).find(
      (event) => event.event === 'report',
    );
    expect(report).toBeDefined();
    expect(Array.isArray(JSON.parse(report?.data ?? ''))).toBe(true);
  });

  it('returns a normal error response (not a stream) when an event-stream request cannot resolve the URL', async () => {
    nock('https://example.com/').get('/404-stream').reply(404);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: {
        'Content-Type': 'application/ld+json',
        Accept: 'text/event-stream',
      },
      payload: JSON.stringify({ '@id': 'https://example.com/404-stream' }),
    });
    // Resolution errors arrive as plain HTTP so the browser falls back to its
    // one-shot parser, exactly as for non-streaming requests.
    expect(response.statusCode).toEqual(404);
    expect(response.headers['content-type']).not.toContain('text/event-stream');
  });

  it('validates JSON-LD dataset description in request body', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: await file('dataset-schema-org-invalid.jsonld'),
    });
    expect(response.statusCode).toEqual(400);
  });

  it('parses a schema.org JSON-LD request body against the bundled context', async () => {
    // The live schema.org context no longer coerces `license` to an IRI,
    // so parsing against it would report it as a literal.
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: await file('dataset-schema-org-valid-minimal.jsonld'),
    });
    expect(response.statusCode).toEqual(200);
  });

  it('validates http://schema.org dataset description in request body', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'text/turtle' },
      payload: await file('dataset-http-schema-org-valid.ttl'),
    });
    expect(response.statusCode).toEqual(200);
  });

  it('validates Turtle dataset description in request body', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'text/turtle', Accept: 'text/turtle' },
      payload: await file('dataset-schema-org-valid.ttl'),
    });
    expect(response.statusCode).toEqual(200);
    expect(response.headers['content-type']).toEqual('text/turtle');
    expect(response.body).toContain(
      'a <http://www.w3.org/ns/shacl#ValidationReport>',
    );
  });

  it('handles invalid JSON-LD in request body', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: 'This is not JSON-LD',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('handles invalid Turtle in request body', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'text/turtle' },
      payload: 'This is not Turtle',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('responds with validation errors to invalid dataset requests', async () => {
    const { nockDone } = await nock.back(
      'invalid-dataset.json',
      fixtureOptions,
    );
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json', Accept: 'text/turtle' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2a.html',
      }),
    });
    nockDone();
    expect(response.statusCode).toEqual(400);
    expect(response.headers['content-type']).toEqual('text/turtle');
    expect(response.payload).not.toEqual('');
  });

  it('ignores UTF-8 BOMs', async () => {
    const { nockDone } = await nock.back('utf8-bom.json', fixtureOptions);
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id':
          'https://littest.hosting.deventit.net/Atlantispubliek/data/set/catalog.ttl',
      }),
    });
    nockDone();
    expect(response.statusCode).toEqual(200);
  });

  it('handles errors during streaming', async () => {
    nock('https://example.com')
      .get('/200')
      // {"@id": null} is an example to trip up JsonLdParser, which throws Found illegal @id 'null'.
      .reply(200, { '@id': null }, { 'Content-Type': 'application/ld+json' });
    const response = await httpServer.inject({
      method: 'PUT',
      url: '/datasets/validate',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://example.com/200',
      }),
    });
    expect(response.statusCode).toEqual(406);
  });

  it('rejects unauthorized domains', async () => {
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://subdomain.not-allowed.com/dataset',
      }),
    });
    expect(response.statusCode).toEqual(403);
  });

  it('accepts authorized domains', async () => {
    const { nockDone } = await nock.back('post-dataset.json', fixtureOptions);
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
      }),
    });
    nockDone();
    expect(response.statusCode).toEqual(202);
    expect(response.payload).not.toEqual('');
  });

  it('keeps the warning count when re-registering an existing URL', async () => {
    // The API stores no validation report, so it cannot produce a count the report graph
    // would agree with. Blanking it is worse than keeping the last crawl's: the dataset
    // page would read “no warnings” until the next crawl.
    const url = new URL('https://demo.netwerkdigitaalerfgoed.nl/re-registered');
    await registrationStore.store(
      new Registration(
        url,
        new Date('2025-01-01T00:00:00Z'),
        undefined,
        [],
        new Date('2025-01-02T00:00:00Z'),
        3,
      ),
    );

    const datasetContent = await file('dataset-dcat-valid-minimal.jsonld');
    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/re-registered')
      .times(2)
      .reply(200, datasetContent);

    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({ '@id': url.toString() }),
    });

    expect(response.statusCode).toEqual(202);
    await registered();
    const stored = await registrationStore.findByUrl(url);
    expect(stored?.warningCount).toBe(3);
    // The crawl clock is carried over for the same reason: reading is not crawling.
    expect(stored?.dateCrawled).toEqual(new Date('2025-01-02T00:00:00Z'));
  });

  it('removes the datasets a re-registration no longer finds', async () => {
    const url = new URL('https://demo.netwerkdigitaalerfgoed.nl/renamed');
    const previousDataset = new URL('https://example.com/previous-name');
    await datasetStore.store(datasetDescription(previousDataset));
    await registrationStore.store(
      new Registration(url, new Date('2025-01-01T00:00:00Z'), undefined, [
        previousDataset,
      ]),
    );

    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/renamed')
      .times(2)
      .reply(200, await file('dataset-dcat-valid-minimal.jsonld'));

    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({ '@id': url.toString() }),
    });

    expect(response.statusCode).toEqual(202);
    await registered();
    const stored = (await datasetStore.findAll()).map((datasetIri) =>
      datasetIri.toString(),
    );
    expect(stored).not.toContain(previousDataset.toString());
    // The descriptions found now are kept.
    const [found] = (await registrationStore.findByUrl(url))!.datasets;
    expect(stored).toContain(found!.toString());
  });

  it('keeps a re-registration when removing superseded datasets fails', async () => {
    const url = new URL('https://demo.netwerkdigitaalerfgoed.nl/renamed-again');
    await registrationStore.store(
      new Registration(url, new Date('2025-01-01T00:00:00Z'), undefined, [
        new URL('https://example.com/old-name'),
      ]),
    );
    const failingLookup = vi
      .spyOn(registrationStore, 'findListedDatasets')
      .mockRejectedValueOnce(new Error('store unavailable'));

    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/renamed-again')
      .times(2)
      .reply(200, await file('dataset-dcat-valid-minimal.jsonld'));

    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({ '@id': url.toString() }),
    });

    expect(response.statusCode).toEqual(202);
    await registered();
    expect(failingLookup).toHaveBeenCalled();
    expect(
      (await registrationStore.findByUrl(url))?.datasets,
    ).not.toContainEqual(new URL('https://example.com/old-name'));
  });

  it('discovers and registers datasets via well-known datacatalog', async () => {
    // The original URL has no dataset.
    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .get('/no-dataset')
      .reply(200, '', { 'Content-Type': 'text/turtle' });
    // The well-known datacatalog URL has a valid dataset.
    const catalogContent = await file('dataset-dcat-valid-minimal.jsonld');
    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/.well-known/datacatalog')
      .reply(200, catalogContent);
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/no-dataset',
      }),
    });
    expect(response.statusCode).toEqual(202);
  });

  it('returns 200 for a URL on an allowed domain', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=https://netwerkdigitaalerfgoed.nl/dataset',
    });
    expect(response.statusCode).toEqual(200);
  });

  it('returns 200 for a URL on a subdomain of an allowed domain', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=https://sub.netwerkdigitaalerfgoed.nl/dataset',
    });
    expect(response.statusCode).toEqual(200);
  });

  it('returns 200 for a URL on a sub-subdomain whose intermediate parent is allowed', async () => {
    // Only `allowed.parent.example` is on the list, not `parent.example`.
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=https://sub.allowed.parent.example/dataset',
    });
    expect(response.statusCode).toEqual(200);
  });

  it('returns 404 for a URL on the registrable parent of an allowed subdomain', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=https://parent.example/dataset',
    });
    expect(response.statusCode).toEqual(404);
  });

  it('returns 404 for a URL on a disallowed domain', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=https://not-allowed.com/dataset',
    });
    expect(response.statusCode).toEqual(404);
  });

  it('returns 400 when url parameter is missing', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 400 for an invalid url parameter', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/allowed-domains?url=not-a-url',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 200 when a registration already exists for the URL', async () => {
    const url = new URL('https://example.com/already-registered');
    await registrationStore.store(new Registration(url, new Date()));
    const response = await httpServer.inject({
      method: 'GET',
      url: `/datasets?url=${encodeURIComponent(url.toString())}`,
    });
    expect(response.statusCode).toEqual(200);
  });

  it('returns 404 when no registration exists for the URL', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/datasets?url=https://example.com/never-registered',
    });
    expect(response.statusCode).toEqual(404);
  });

  it('returns 400 when the url parameter is missing on the registration check', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/datasets',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 400 for an invalid url parameter on the registration check', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/datasets?url=not-a-url',
    });
    expect(response.statusCode).toEqual(400);
  });

  it('responds with validation errors when adding an invalid dataset', async () => {
    const { nockDone } = await nock.back(
      'invalid-dataset.json',
      fixtureOptions,
    );
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json', Accept: 'text/turtle' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2a.html',
      }),
    });
    nockDone();
    expect(response.statusCode).toEqual(400);
    expect(response.payload).not.toEqual('');
  });

  it('stores registration even if fetching datasets fails', async () => {
    const { nockDone } = await nock.back(
      'post-dataset-query-fails.json',
      fixtureOptions,
    );
    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://netwerkdigitaalerfgoed.nl/fails',
      }),
    });
    nockDone();

    // Validation succeeds, so 202 to the client, even if fetching datasets fails.
    expect(response.statusCode).toEqual(202);
    await registered();
    expect(
      registrationStore.isRegistered(
        new URL('https://netwerkdigitaalerfgoed.nl/fails'),
      ),
    ).toBe(true);
  });

  it('still responds with 202 when the registration fails after the response', async () => {
    register.mockRejectedValueOnce(new Error('store unavailable'));
    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/failing-registration')
      .reply(200, await file('dataset-dcat-valid-minimal.jsonld'));

    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/failing-registration',
      }),
    });

    expect(response.statusCode).toEqual(202);
    // The server logs the failure rather than leaving the rejection unhandled.
    await expect(registered()).rejects.toThrow('store unavailable');
    expect(onDatasetsChanged).not.toHaveBeenCalled();
  });

  it('fires the reindex trigger once the registration has stored its datasets', async () => {
    let finishRegistration = (): void => undefined;
    register.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishRegistration = resolve;
        }),
    );
    nock('https://demo.netwerkdigitaalerfgoed.nl')
      .defaultReplyHeaders({ 'Content-Type': 'application/ld+json' })
      .get('/registration-to-index')
      .reply(200, await file('dataset-dcat-valid-minimal.jsonld'));

    const response = await httpServer.inject({
      method: 'POST',
      url: '/datasets',
      headers: { 'Content-Type': 'application/ld+json' },
      payload: JSON.stringify({
        '@id': 'https://demo.netwerkdigitaalerfgoed.nl/registration-to-index',
      }),
    });

    // The 202 goes out while the datasets are still being stored.
    expect(response.statusCode).toEqual(202);
    expect(onDatasetsChanged).not.toHaveBeenCalled();

    finishRegistration();
    await registered();
    expect(onDatasetsChanged).toHaveBeenCalledOnce();
  });

  it('returns SHACL graph', async () => {
    const response = await httpServer.inject({
      method: 'GET',
      url: '/shacl',
    });
    expect(response.statusCode).toEqual(200);
    expect(response.payload).not.toEqual('');
    expect(response.json().length).toBeGreaterThan(100);
  });
});

describe('POST /allowed-domains', () => {
  let httpServerWithAuth: FastifyInstance<Server>;
  let allowedDomainStore: MockAllowedRegistrationDomainStore;
  const testToken = 'test-api-token';

  beforeAll(async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    allowedDomainStore = new MockAllowedRegistrationDomainStore();
    httpServerWithAuth = await server(
      new MockDatasetStore(),
      new MockRegistrationStore(),
      new MockValidationReportStore(),
      allowedDomainStore,
      new ShaclEngineValidator(shacl),
      shacl,
      '/',
      { logger: false },
      remover(new MockRegistrationStore(), new MockDatasetStore()),
      testToken,
    );
  });

  it('returns 401 without Authorization header', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: { 'Content-Type': 'application/json', Accept: '*/*' },
      payload: JSON.stringify({ domain: 'example.com' }),
    });
    expect(response.statusCode).toEqual(401);
  });

  it('returns 401 with invalid token', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: 'Bearer invalid-token',
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'example.com' }),
    });
    expect(response.statusCode).toEqual(401);
  });

  it('returns 400 without domain in body', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({}),
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 400 for an invalid domain', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'not a domain' }),
    });
    expect(response.statusCode).toEqual(400);
  });

  it('adds a subdomain when its registrable parent is not on the list', async () => {
    expect(await allowedDomainStore.contains('sub.subdomain-only.com')).toBe(
      false,
    );
    expect(await allowedDomainStore.contains('subdomain-only.com')).toBe(false);

    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'sub.subdomain-only.com' }),
    });

    expect(response.statusCode).toEqual(204);
    expect(await allowedDomainStore.contains('sub.subdomain-only.com')).toBe(
      true,
    );
    // The registrable parent must not have been added.
    expect(await allowedDomainStore.contains('subdomain-only.com')).toBe(false);
  });

  it('is a no-op for a subdomain whose registrable parent is already allowed', async () => {
    await allowedDomainStore.add('parent-allowed.com');

    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'sub.parent-allowed.com' }),
    });

    expect(response.statusCode).toEqual(204);
    // The subdomain must not have been stored, since the parent already covers it.
    expect(await allowedDomainStore.contains('sub.parent-allowed.com')).toBe(
      false,
    );
  });

  it('is a no-op for a sub-subdomain whose intermediate parent is already allowed', async () => {
    await allowedDomainStore.add('mid.parent-allowed.org');

    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'sub.mid.parent-allowed.org' }),
    });

    expect(response.statusCode).toEqual(204);
    expect(
      await allowedDomainStore.contains('sub.mid.parent-allowed.org'),
    ).toBe(false);
  });

  it('returns 204 and adds a registrable domain', async () => {
    expect(await allowedDomainStore.contains('newly-allowed.com')).toBe(false);

    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'newly-allowed.com' }),
    });

    expect(response.statusCode).toEqual(204);
    expect(await allowedDomainStore.contains('newly-allowed.com')).toBe(true);
  });

  it('returns 204 when adding a domain that is already allowed', async () => {
    await allowedDomainStore.add('already-allowed.com');

    const response = await httpServerWithAuth.inject({
      method: 'POST',
      url: '/allowed-domains',
      headers: {
        Authorization: `Bearer ${testToken}`,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
      payload: JSON.stringify({ domain: 'already-allowed.com' }),
    });

    expect(response.statusCode).toEqual(204);
    expect(await allowedDomainStore.contains('already-allowed.com')).toBe(true);
  });
});

describe('DELETE /datasets', () => {
  let httpServerWithAuth: FastifyInstance<Server>;
  let deleteRegistrationStore: MockRegistrationStore;
  let deleteDatasetStore: MockDatasetStore;
  let deleteValidationReportStore: MockValidationReportStore;
  let shacl: DatasetCore;
  const testToken = 'test-api-token';

  beforeAll(async () => {
    shacl = await readUrl('../../requirements/shacl.ttl');
    deleteRegistrationStore = new MockRegistrationStore();
    deleteDatasetStore = new MockDatasetStore();
    deleteValidationReportStore = new MockValidationReportStore();
    httpServerWithAuth = await server(
      deleteDatasetStore,
      deleteRegistrationStore,
      deleteValidationReportStore,
      new MockAllowedRegistrationDomainStore(),
      new ShaclEngineValidator(shacl),
      shacl,
      '/',
      { logger: false },
      remover(deleteRegistrationStore, deleteDatasetStore),
      testToken,
    );
  });

  beforeEach(async () => {
    // Clear any existing registrations and add a test registration before each test
    const testUrl = new URL(
      'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
    );
    // First delete if exists
    await deleteRegistrationStore.delete(testUrl);
    // Then add fresh registration with linked datasets to cover the delete loop
    const registration = new Registration(testUrl, new Date()).read({
      datasets: [new URL('https://example.com/dataset1')],
      statusCode: 200,
      valid: true,
    });
    await deleteRegistrationStore.store(registration);
    // Any dataset stands in for the report; only its presence is asserted.
    await deleteValidationReportStore.store(testUrl, shacl);
  });

  it('returns 401 without Authorization header', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets?url=https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
      headers: { Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(401);
  });

  it('returns 401 with invalid token', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets?url=https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
      headers: { Authorization: 'Bearer invalid-token', Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(401);
  });

  it('returns 400 without url parameter', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets',
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 400 with invalid url parameter', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets?url=not-a-valid-url',
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(400);
  });

  it('returns 404 for non-existent registration', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets?url=https://example.com/nonexistent',
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });
    expect(response.statusCode).toEqual(404);
  });

  it('returns 204 and deletes existing registration', async () => {
    const testUrl = new URL(
      'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
    );

    // Verify registration exists before deletion
    expect(deleteRegistrationStore.isRegistered(testUrl)).toBe(true);

    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: `/datasets?url=${testUrl.toString()}`,
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(204);

    // Verify registration was deleted
    expect(deleteRegistrationStore.isRegistered(testUrl)).toBe(false);
  });

  it('deletes the registration’s datasets, but not one another registration lists', async () => {
    const testUrl = new URL(
      'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
    );
    const sharedDataset = new URL('https://example.com/shared');
    await deleteRegistrationStore.store(
      new Registration(testUrl, new Date()).read({
        datasets: [new URL('https://example.com/dataset1'), sharedDataset],
        statusCode: 200,
        valid: true,
      }),
    );
    await deleteRegistrationStore.store(
      new Registration(new URL('https://example.com/other'), new Date()).read({
        datasets: [sharedDataset],
        statusCode: 200,
        valid: true,
      }),
    );
    await deleteDatasetStore.store(
      datasetDescription(new URL('https://example.com/dataset1')),
    );
    await deleteDatasetStore.store(datasetDescription(sharedDataset));

    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: `/datasets?url=${testUrl.toString()}`,
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(204);
    expect(
      (await deleteDatasetStore.findAll()).map((datasetIri) =>
        datasetIri.toString(),
      ),
    ).toEqual([sharedDataset.toString()]);
  });

  it('deletes the registration’s validation report', async () => {
    const testUrl = new URL(
      'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
    );

    expect(deleteValidationReportStore.reports.has(testUrl.toString())).toBe(
      true,
    );

    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: `/datasets?url=${testUrl.toString()}`,
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(204);
    expect(deleteValidationReportStore.reports.has(testUrl.toString())).toBe(
      false,
    );
  });

  it('keeps the registration when deleting its validation report fails', async () => {
    const testUrl = new URL(
      'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
    );
    vi.spyOn(deleteValidationReportStore, 'delete').mockRejectedValueOnce(
      new Error('SPARQL endpoint unavailable'),
    );

    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: `/datasets?url=${testUrl.toString()}`,
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(500);
    // Still registered, so the delete can be retried.
    expect(deleteRegistrationStore.isRegistered(testUrl)).toBe(true);
  });
});

describe('DELETE /datasets reindex trigger', () => {
  let httpServerWithAuth: FastifyInstance<Server>;
  let triggerStore: MockRegistrationStore;
  let onDatasetsChanged: Mock<() => void>;
  const testToken = 'test-api-token';
  const testUrl = new URL(
    'https://demo.netwerkdigitaalerfgoed.nl/datasets/kb/2.html',
  );

  beforeAll(async () => {
    const shacl = await readUrl('../../requirements/shacl.ttl');
    triggerStore = new MockRegistrationStore();
    onDatasetsChanged = vi.fn<() => void>();
    httpServerWithAuth = await server(
      new MockDatasetStore(),
      triggerStore,
      new MockValidationReportStore(),
      new MockAllowedRegistrationDomainStore(),
      new ShaclEngineValidator(shacl),
      shacl,
      '/',
      { logger: false },
      remover(triggerStore, new MockDatasetStore()),
      testToken,
      onDatasetsChanged,
    );
  });

  beforeEach(async () => {
    onDatasetsChanged.mockClear();
    await triggerStore.delete(testUrl);
    const registration = new Registration(testUrl, new Date()).read({
      datasets: [new URL('https://example.com/dataset1')],
      statusCode: 200,
      valid: true,
    });
    await triggerStore.store(registration);
  });

  it('fires the reindex trigger after deleting a registration', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: `/datasets?url=${testUrl.toString()}`,
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(204);
    expect(onDatasetsChanged).toHaveBeenCalledTimes(1);
  });

  it('does not fire the reindex trigger when nothing was deleted', async () => {
    const response = await httpServerWithAuth.inject({
      method: 'DELETE',
      url: '/datasets?url=https://example.com/nonexistent',
      headers: { Authorization: `Bearer ${testToken}`, Accept: '*/*' },
    });

    expect(response.statusCode).toEqual(404);
    expect(onDatasetsChanged).not.toHaveBeenCalled();
  });
});
