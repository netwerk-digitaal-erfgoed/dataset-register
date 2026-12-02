import {
  DATASET_TYPE,
  SEARCH_SCHEMA,
  type SparqlClient,
} from '@dataset-register/core';
import type { RootType } from '@lde/search';
import type { Quad } from '@rdfjs/types';
import { irAliasOf, rootTypeOf } from './ir-alias.js';

/** The dataset type the emitted IR Aliases are minted against. */
const DATASET: RootType = rootTypeOf(SEARCH_SCHEMA, DATASET_TYPE);

/** `‹field›` as the IR Alias predicate the projection reads it back under. */
const ir = (field: string): string => irAliasOf(DATASET, field);

const VOID = 'http://rdfs.org/ns/void#';
const DCT = 'http://purl.org/dc/terms/';
const DQV = 'http://www.w3.org/ns/dqv#';
const METRIC = 'https://def.nde.nl/metric#';
const IIIF_PRESENTATION_API = 'http://iiif.io/api/presentation/';

/**
 * Reads facet enrichment (class partitions, terminology sources, vocabularies,
 * size) for every dataset from the Dataset Knowledge Graph store as frameable
 * RDF. Decoupled from the register read: the rebuild merges this into the
 * same per-dataset subgraph by dataset IRI, so register correctness never
 * depends on DKG availability.
 */
export class DkgSource {
  constructor(private readonly client: SparqlClient) {}

  /**
   * CONSTRUCT the DKG enrichment as dataset-keyed IR Alias triples (facets plus
   * the NDE compatibility DQV measurements) so it merges, by dataset IRI, into
   * the same per-dataset subgraph the register CONSTRUCT produces – one unified
   * frame, no separate post-processing. Each multi-valued property is its own
   * UNION branch to avoid a cross-product; the single-valued DQV measurements and
   * IIIF entity count each get their own branch too, since a dataset that lacks a
   * given measurement must not suppress the others (OPTIONAL within one branch
   * would still emit, but separate branches keep every measurement independent).
   */
  async readQuads(): Promise<Quad[]> {
    return this.client.constructQuads(`
      PREFIX void: <${VOID}>
      PREFIX dct: <${DCT}>
      PREFIX dqv: <${DQV}>
      PREFIX metric: <${METRIC}>
      CONSTRUCT {
        ?dataset ${ir('class_iri')} ?class ;
          ${ir('terminology_source')} ?terminologySource ;
          ${ir('vocabulary_iri')} ?vocabulary ;
          ${ir('size')} ?size ;
          ${ir('iiif_entities')} ?iiifEntities ;
          ${ir('manifests_sampled')} ?manifestsSampled ;
          ${ir('manifests_validated')} ?manifestsValidated ;
          ${ir('quads_validated')} ?quadsValidated ;
          ${ir('schema_ap_nde_conformant')} ?schemaApNdeConformant ;
          ${ir('subject_uris_sampled')} ?subjectUrisSampled ;
          ${ir('subject_uris_resolved')} ?subjectUrisResolved ;
          ${ir('subject_namespace_durable')} ?subjectNamespaceDurable .
      } WHERE {
        { ?dataset void:classPartition/void:class ?class }
        UNION { [] a void:Linkset ; void:subjectsTarget ?dataset ; void:objectsTarget ?terminologySource }
        UNION { ?dataset void:vocabulary ?vocabulary }
        UNION { ?dataset void:triples ?size }
        UNION {
          ?dataset void:subset ?iiifSubset .
          ?iiifSubset dct:conformsTo <${IIIF_PRESENTATION_API}> ; void:entities ?iiifEntities .
        }
        UNION {
          ?dataset void:subset ?iiifSubset .
          ?iiifSubset dct:conformsTo <${IIIF_PRESENTATION_API}> ;
            dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:manifests-sampled ; dqv:value ?manifestsSampled ] .
        }
        UNION {
          ?dataset void:subset ?iiifSubset .
          ?iiifSubset dct:conformsTo <${IIIF_PRESENTATION_API}> ;
            dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:manifests-validated ; dqv:value ?manifestsValidated ] .
        }
        UNION { ?dataset dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:quads-validated ; dqv:value ?quadsValidated ] }
        UNION { ?dataset dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:schema-ap-nde-sample-conformance ; dqv:value ?schemaApNdeConformant ] }
        UNION { ?dataset dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:subject-uris-sampled ; dqv:value ?subjectUrisSampled ] }
        UNION { ?dataset dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:subject-uris-resolved ; dqv:value ?subjectUrisResolved ] }
        UNION { ?dataset dqv:hasQualityMeasurement [ dqv:isMeasurementOf metric:subject-namespace-durable ; dqv:value ?subjectNamespaceDurable ] }
      }`);
  }

  /**
   * CONSTRUCT `?terminologySource dct:title ?label` for every terminology source
   * a linkset points at, feeding the sidecar `labels` collection (mirrors the
   * browser’s `dct:title` label on the terminology-source facet).
   */
  async readTerminologyLabelQuads(): Promise<Quad[]> {
    return this.client.constructQuads(`
      PREFIX void: <${VOID}>
      PREFIX dct: <http://purl.org/dc/terms/>
      CONSTRUCT { ?source dct:title ?label } WHERE {
        [] a void:Linkset ; void:objectsTarget ?source .
        ?source dct:title ?label .
      }`);
  }

  /**
   * CONSTRUCT `?class rdfs:label ?label` for every class used in a partition that
   * carries a label, feeding the sidecar `labels` collection so the class facet
   * can show a real name rather than only a shortened IRI.
   */
  async readClassLabelQuads(): Promise<Quad[]> {
    return this.client.constructQuads(`
      PREFIX void: <${VOID}>
      PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
      CONSTRUCT { ?class rdfs:label ?label } WHERE {
        [] void:class ?class .
        ?class rdfs:label ?label .
      }`);
  }
}
