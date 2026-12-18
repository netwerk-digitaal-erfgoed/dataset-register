# Changelog

## [0.4.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/core-0.3.1...core-0.4.0) (2026-12-18)


### ⚠ BREAKING CHANGES

* **deps:** in the GraphQL API, the publisher, class, terminology_source, language, format and status facets return an object instead of a bucket list. Select their buckets with `facets { publisher { buckets { value count } } }`; each also takes optional limit and query arguments and reports totalValues. The size facet’s RangeBucket is now IntRangeBucket, with Int bounds.
* **deps:** the GraphQL search API types date_posted as ISO8601Date instead of String, and serves it at its source precision once the index is rebuilt. Clients that name the type must use ISO8601Date.

### build

* **deps:** upgrade every [@lde](https://github.com/lde) package to its latest version ([#2520](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2520)) ([347cccc](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/347cccc4dc45d4c5e26c5133cd612d2f7ec06e08))


### Features

* **browser:** add a vocabulary facet to the dataset search ([#2561](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2561)) ([3de5d7e](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3de5d7ec20dad47fefc02e6ebd20f44aac0e2da8))
* **browser:** name the vocabularies on the dataset detail page ([#2562](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2562)) ([1c49e6c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1c49e6cb1a97d07f4be1fb2328686e67908d8f50))
* **core:** add a vocabulary facet and filter to the dataset search API ([#2560](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2560)) ([47d470c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/47d470c4f9b578435ff9550cbbbac6753b76a6a0))
* **core:** show an empty SPARQL named graph as empty ([#2583](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2583)) ([b55a7ca](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b55a7caa2488583111eb53b3c43d3e818ee03602))
* **core:** store a content hash with each dataset description ([#2521](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2521)) ([e58acbf](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/e58acbf5f027d0f85ba721124b9aed7b7dc1d01b))
* **deps:** upgrade the LDE packages ([#2549](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2549)) ([b9b6914](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b9b6914944775a8c2f685fb3e9baf633f644eede))
* rebuild the search index after a registration and hand off locked rebuilds ([#2501](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2501)) ([a58d2e0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a58d2e0d10dc82791e7a6beb64a6e8c8a93cb012))
* **requirements:** make https Creative Commons license IRIs a violation in 2.0 ([#2570](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2570)) ([834406f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/834406f2e41d67c5aae666f4aec57c6fe2214ce4))
* **requirements:** warn about Creative Commons license IRIs on https ([#2569](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2569)) ([f5c72ed](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f5c72edb793300212bdd7e3571f9446a99d8ad5c))


### Bug Fixes

* **core:** accept landing-page access URLs and declared restricted access ([#2548](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2548)) ([fb78faa](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/fb78faa864cfb909f465e9242d6ea3caae764af5))
* **core:** count only a canonicalization limit as unhashable ([#2525](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2525)) ([d2b7c88](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d2b7c884cb89151c7bbf8649c0ea675a6274e32b))
* **core:** keep one contact point per dataset ([#2542](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2542)) ([17bb9b4](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/17bb9b44198d72517fb63c129c7fceba4e1932ba))
* **core:** probe a SPARQL distribution as SPARQL whatever the order of its conformsTo values ([#2580](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2580)) ([1bd5cc8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1bd5cc8d302438678fadf7b4eb5650be3e974fae))
* **core:** skip triples the parser rejects in CONSTRUCT results ([#2537](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2537)) ([225d23d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/225d23dde3871aaf6dc3b347afbd1dab033bde26))
* **deps:** upgrade [@lde](https://github.com/lde) packages so graph-scoped SPARQL distributions probe as reachable ([#2581](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2581)) ([0a67521](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0a67521e8ca18517e7adce0291f0ed843ca7ed0a))
* remove unnecessary line that causes metashacl validation violation ([#2506](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2506)) ([f958b52](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f958b52f409db95f739f2b59c5932de3df54ab4f))
* **requirements:** warn about a DCAT catalog without a URI ([#2514](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2514)) ([7162537](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/7162537f505667249c06abbec32549567969d4c9))
* **requirements:** warn about a language subtag longer than 3 letters ([#2552](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2552)) ([86b3c6b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/86b3c6bee2f556bf18136953ab328a0825e86305))
* **requirements:** warn about a language tag that is not well-formed ([#2538](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2538)) ([1ccc744](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1ccc744f15b4b9381ca7ca055604ba59c9332084))
* **requirements:** warn about placeholder and doubly prefixed contact e-mail addresses ([#2511](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2511)) ([06ce2c5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/06ce2c53409946d4a0bcd7b0451270532612fa7b))

## [0.3.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/core-0.3.0...core-0.3.1) (2026-10-28)


### Bug Fixes

* **requirements:** hold DCAT and Schema.org properties to the same rules ([#2484](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2484)) ([6f336e8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6f336e87bd946106c5419f33a4f47863bec51c9a))
* **requirements:** label every v2.0 media type rule in the spec ([#2489](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2489)) ([b47a403](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b47a403255c29a6f8f8076a2ad5e729470f91261))
* **requirements:** recommend an identifier for DCAT organizations too ([#2491](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2491)) ([3ed2023](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3ed2023404c6e32fef683f5715ab98f672e026e9))

## [0.3.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/core-0.2.0...core-0.3.0) (2026-10-26)


### ⚠ BREAKING CHANGES

* **deps:** the GraphQL search API names the reference types after their targets. Agent becomes OrganizationReference and Vocabulary becomes TerminologySourceReference; the AgentFilter and VocabularyFilter inputs become OrganizationFilter and TerminologySourceFilter. Field names and shapes are unchanged, so only clients that name these types (fragment type conditions, typed variables) need to rename them.

### build

* **deps:** bump the lde group across 1 directory with 8 updates ([#2333](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2333)) ([10c45f2](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/10c45f21ed520b16b3d3ae6ae767c673ca74e2a5))


### Features

* **core:** export the duration of SPARQL updates per store ([#2456](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2456)) ([be8fd82](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/be8fd821b38e118b5dc93fcb5b22058a48346672))
* **requirements:** define what makes a good organization IRI ([#2385](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2385)) ([b43b50a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b43b50ae6b644384231df51aeab4b0b2c4d886dd))
* **requirements:** document DCAT-AP-NL 3.0 alongside Schema.org ([#2425](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2425)) ([ecf4716](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ecf47166b9ecbe52053a08c96d8f75be09d61d85))
* **requirements:** warn about every version 2.0 rule ([#2417](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2417)) ([8b1218d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8b1218d35d864667c03fd9dc1f6474e49796766c))


### Bug Fixes

* **api:** delete the validation report when a registration is deleted ([#2415](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2415)) ([6e09d29](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6e09d295085b6ae667284dd433d893ddc73a59ac))
* convert nested DCAT nodes and align the DCAT checks with Schema.org ([#2475](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2475)) ([ef1ce3a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ef1ce3ae9b46d26cc7c95053f3926b685dafff4c))
* **core:** keep a registration described at its own URL on update ([#2447](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2447)) ([06da3bb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/06da3bbd1fa844b432211adf2d0a46c8b01f7939))
* **core:** rate only missing properties as missing ([8b1218d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8b1218d35d864667c03fd9dc1f6474e49796766c))
* **core:** strip any Creative Commons deed and add the trailing license slash ([#2441](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2441)) ([2bbb6d0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2bbb6d0f007700348d0ada32c8dc14510c14b2ee))
* **crawler:** don’t re-create a registration deleted during its crawl ([#2429](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2429)) ([0100bed](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0100bed0abea59fada7d90b17f7aa72c8f9d096e))
* delete probe records before the dataset graphs that name them ([#2471](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2471)) ([95fa631](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/95fa63173ea08c6f0cc3309c6b9a61498cea66f1))
* remove the datasets a registration no longer lists ([#2470](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2470)) ([dfd9ff7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/dfd9ff76f5fcda6c139451fdf206168205eb6902))
* **requirements:** accept http:// and https:// Creative Commons IRIs, store http:// ([#2438](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2438)) ([4380e99](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4380e993714b9d6b5adeafdfde27137a8bc598e4))

## [0.2.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/core-0.1.0...core-0.2.0) (2026-10-13)


### ⚠ BREAKING CHANGES

* **api:** Registration.read(datasets, statusCode, valid, date, warningCount, mediaType) now takes a single RegistrationObservation object: read({ datasets, statusCode, valid, date?, warningCount?, mediaType? }).
* **deps:** the published GraphQL search API changes shape. `id` is now the `IRI` scalar rather than `String`; `StringFilter` is replaced by filters typed by what their field keys on (`IRIFilter`, `KeywordFilter`, and the entity-named `DatasetFilter`, `AgentFilter`, `VocabularyFilter`); and the facets keyed on IRIs
    - publisher, class, terminology_source - return `IRIBucket` rather than
    `ValueBucket`. A consumer that names those input or output types must follow. The
    `{ in: [...] }` shape is unchanged, so a consumer that only sends and reads
    values is unaffected.
* **crawler:** CRAWLER_SCHEDULE is removed. The crawler now runs a single pass and exits; schedule recurring crawls externally (a k8s CronJob or cron).
* **core:** ProbeSeverities gains a required rateLimited member. Code that constructs a ProbeSeverities literal must add it; readProbeSeverities and the stage default already do.

### build

* **deps:** bump the lde group with 4 updates ([#2317](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2317)) ([10fb18a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/10fb18a18c4a95c5c20f9f0d39a2be76f5fc7cc8))


### Features

* add an Automated checks search facet ([#2283](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2283)) ([c8c9762](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c8c97626acb7dd88a75f1408f8c347cf26795b8e))
* add dct:accrualPeriodicity support for datasets ([#1793](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1793)) ([8eebd71](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8eebd71cb674a344016808a723ad89de33e4ccbb))
* add default [@nl](https://github.com/nl) language tag to untagged literals at ingest ([#1824](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1824)) ([f4c4fef](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f4c4fef7e49423c04e78095e80b54d99c0f2d51c))
* **api:** add POST /allowed-domains endpoint ([#1990](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1990)) ([d9f45a8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d9f45a8df5d6869e24c8c8911d481434fdb2c07b))
* **browser:** add a public /changes changelog page ([#2199](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2199)) ([f882fb5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f882fb5e5f02328aa7f2067a0a9284101ab89bfd))
* **browser:** replace validate page ([#1432](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1432)) ([#1893](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1893)) ([84aded5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/84aded5501bed022fa45db17f6b81fca566da9b8))
* **browser:** show keywords on the dataset detail page ([#2261](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2261)) ([cc91e3f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cc91e3f98a6ab5c7a47da7b13d1560a1c7acaeb4))
* **browser:** treat content-type mismatch as unavailable and prefer compressed downloads ([#2075](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2075)) ([93f1d0b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/93f1d0b861900eaed7838c5894035c9097f619f2))
* **core:** bundle the search schema as a mountable declaration module ([#2308](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2308)) ([78e05e6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/78e05e69ecbc8fc0554f446f08dfbeba859aaf62))
* **core:** cap distribution probes per host via probeMany ([16f6782](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/16f67829c60a9cb6870b0a6db58596d239d6f1d4))
* **core:** commit the published GraphQL contract ([#2307](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2307)) ([34a10ec](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/34a10ecca25bbab107e20b156c8052d1ffc7f22c))
* **core:** differentiate API and download distributions per DCAT-AP-NL ([#1728](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1728)) ([ba22143](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ba22143eb73aa8fb711b5b8892e15a080e7df398))
* **core:** map schema:temporalCoverage to dct:PeriodOfTime ([#1863](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1863)) ([a700556](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a700556f29831d19d0780f43de0658639833c179))
* **core:** normalize BCP 47 language codes to EU Language Authority URIs ([#1722](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1722)) ([cbf1932](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cbf1932741db10d3aab784114a87383cd003d1b9))
* **core:** probe distribution URLs during validation ([#1919](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1919)) ([d0d82c0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d0d82c014221e25c996e1b59786cbd8cba0d3333))
* **core:** SearchSchema for the dataset index (search→GraphQL slice 1) ([#2222](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2222)) ([2d035f8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2d035f80aa2af7cb9dc3f9243be5f40452e8df30))
* **core:** support +zip suffix alongside +gzip in mediaType ([#1859](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1859)) ([a6c6b7a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a6c6b7a182da41d26e7e77b181a0aee8b3cd90a2))
* **core:** thread onProgress through the probe stage and validator ([#2168](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2168)) ([c747fa9](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c747fa9867929fd7ce75c5d9500c4a39b38c3436))
* **core:** warn on bare compression and non-IANA x- media types in encodingFormat ([#2204](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2204)) ([c01ed4a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c01ed4a9f9e907a49f56fb70feae0628f72caa6a))
* **crawler:** log per-phase crawl timing to attribute stalls ([#2234](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2234)) ([afe9748](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/afe97487ce703383768c5e35180451befb231449))
* **crawler:** record the media type a registration was served as ([#2383](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2383)) ([d84907d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d84907d833ccadf1b810d0f0d2d38335608d867a))
* **crawler:** run as a one-shot process scheduled externally ([#2237](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2237)) ([1451581](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1451581fb8bc2bd52aa4c159a01a36434c52fc56))
* discover datasets via .well-known/datacatalog fallback ([#1792](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1792)) ([4cc0653](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4cc0653d2896ebcd33f248ffa0ef1c254ec4ff29))
* drive distribution availability from the register's health probe ([#2068](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2068)) ([131b661](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/131b661d77d760138ef4b1d1a0b77f278601049e))
* preserve user-provided dcat:theme from DCAT input ([#1788](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1788)) ([343b176](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/343b176b3ebad609e88ef3f33501196e95bf3c98))
* record validation warnings per registration ([#2060](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2060)) ([dd055e1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/dd055e16eb05b9d00611f9421e0de28be5adda6d))
* remove dct:title from Distribution ([#1784](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1784)) ([d957e44](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d957e4410f2243d85714c832d89eaf2bf281339a))
* **requirements:** drop keywords from the dataset requirements ([#2256](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2256)) ([e787d17](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/e787d178422d6801b7c13d7bf6c326a29ab070a7))
* **requirements:** recommended a set of canonical license URIs ([#1797](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1797)) ([ec38c3a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ec38c3ac4c5ebdcdded7d816e4490156a399ee35))
* **search:** serve browser search from the GraphQL API and typed label collections ([#2232](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2232)) ([86ddadb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/86ddadbda9784802566143d7d1424c6b1c9f4024))
* **shacl:** add schema:documentation to distribution for documentation page URL ([#1917](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1917)) ([8e30b05](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8e30b051098439d6fe79b417dd89b7c661b96365))
* **shacl:** deprecate schema:genre; make schema:about canonical for dcat:theme ([#1858](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1858)) ([bdbd789](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/bdbd78973b533f1ed7cddb0ef6e5e5118d77b85f))
* **shacl:** downgrade missing organisation identifier to sh:Info ([#1909](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1909)) ([6624d71](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6624d71d903bdc4928e6abccd77e138a5ee558b4))
* **shacl:** redirect URIs in schema:keywords to schema:about ([#1905](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1905)) ([fcf9055](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/fcf9055223a47f7d01d61282d07147e2865b6f34))
* **shacl:** require SPARQL protocol URI in usageInfo for SPARQL mediaType ([#1873](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1873)) ([0dfc6c6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0dfc6c620a47a234ae5951a35e637d5a0cb7981f))
* **shacl:** user-friendly messages + align schema/DCAT descriptions ([#1857](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1857)) ([cbf140a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cbf140abb4a365acc9addc36fac72fd1ff4b5117))
* surface distribution RDF validity as a usability verdict ([#2120](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2120)) ([348daa8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/348daa8aae6c6a4d0664b864bcc6a6710b919c4a))
* surface registration validation warnings on dataset detail ([#2042](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2042)) ([68e7a87](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/68e7a8776f999f75f374c6ca6ec3cd8694977938))
* Typesense-backed full-text search for the dataset browser ([#2119](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2119)) ([65b129f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/65b129fa486fe381ef07dced551873319c4df603))
* validate includedInDataCatalog as HTTP IRI ([#1786](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1786)) ([08484c6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/08484c6c0e98dcb5afd17186187ef9dddd5b5527))
* validate language tags on title, description, and name properties ([#1791](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1791)) ([d99f2fb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d99f2fbc1662b7ccb09def714257ae6ec3c11e7c))
* validate spatialCoverage and dct:spatial as HTTP IRI ([#1787](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1787)) ([bbc02b5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/bbc02b57d3a47276a4c4e564988b60777c71b8e1))
* **validate:** stream URL validation progress over Server-Sent Events ([#2169](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2169)) ([1121b6d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1121b6d0f716da31bd5365a26744ecb6f8c205a7))


### Bug Fixes

* accept dct:temporal as a dct:PeriodOfTime in temporal warning ([#2059](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2059)) ([5ff7a37](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5ff7a3725c28ca66d5ae52b10fb051313bc83c5e))
* **api:** keep the warning count on re-registration, and name read()'s arguments ([#2402](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2402)) ([13d536a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/13d536a03775bc6857bb10f6f474e1326ad66ca6))
* **api:** let an allow-listed subdomain cover its own subdomains ([54bad0b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/54bad0b4665d93f086343ed4396dd18669858663))
* **api:** report distribution-probe cap truncation instead of dropping it silently ([#2014](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2014)) ([095a68f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/095a68fd8cc8b4d46519298486775900fffb4f5c)), closes [#2000](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2000)
* **browser:** show clearer ‘No datasets found at URL’ on failed validation ([#1898](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1898)) ([c8fdb66](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c8fdb66794e71538d2f7134781f253f4127dc0cd))
* **browser:** show extras count when focus nodes are blank ([#1936](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1936)) ([0248cc7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0248cc754c3b6d0dfbe0822447bdae7bb11aab6e))
* **browser:** stop /graphql pulling comunica via the core barrel ([#2246](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2246)) ([0f8159e](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0f8159e6e2fd82824455c2ee351662db48b60b8e))
* **core:** accept archaeological-scale years in temporalCoverage ([#2154](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2154)) ([8c818dc](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8c818dc4b38a4543bc922b230d478d1fb14b18fb))
* **core:** accept datasets whose license lives on the distribution ([#1959](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1959)) ([ef58deb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ef58deb7bfbcd42480ecc814329d82a412eba8a8))
* **core:** accept foaf:Agent as a valid dct:publisher/dct:creator class ([#2194](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2194)) ([cdc139f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cdc139fb720021a4c9312d30d40d55baf736b0c4))
* **core:** align Distribution with DCAT-AP-NL 3.0 (title + description) ([#1869](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1869)) ([e901005](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/e90100529b220aeed62cf98b2a025d4a5543dade))
* **core:** also move DCAT contactPoint to UNION branch ([#1814](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1814)) ([c8d0d79](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c8d0d7936c7c8deb6a42e7572966d110430f1943))
* **core:** cap distribution probes per dataset ([#2011](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2011)) ([fbf520d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/fbf520d8b17a14db9157e7286c6779f063c54b6e)), closes [#2000](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2000)
* **core:** collect distribution candidates in linear time ([#2012](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2012)) ([6157a06](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6157a06a202740cf5e07f833196933db84aefcbf)), closes [#2000](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2000)
* **core:** drop URI-shaped values from dcat:keyword projection ([#1966](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1966)) ([a40ba3f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a40ba3ff4ed2815f22382cd243de3e8b1cae100a))
* **core:** honour declared probe severities in the crawler, keep the API strict ([#2015](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2015)) ([2b3f80a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2b3f80ae5998c0b90912c244750c16d418cebcc2))
* **core:** index URL-shaped literal licenses as IRIs ([#1998](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1998)) ([01e612c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/01e612c6a50a9a9bf7ddfb2378e8b270d0332f0e))
* **core:** log SDK diagnostics when OTEL_LOG_LEVEL is set ([#2372](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2372)) ([283668d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/283668d44a39057b8fa1bc7275660af957275f1b))
* **core:** make SPARQL web-UI probe failures actionable ([#2023](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2023)) ([5c053f2](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5c053f2aa9c6866cae29fa60463493a577588af2))
* **core:** percent-encode IRIREF-illegal characters in registration URLs ([#2173](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2173)) ([eb0412f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/eb0412f4a21a7ff3b2cb5bafc2e0b71aa1fed637))
* **core:** prevent CONSTRUCT cross-product for shared publisher contactPoint ([#1812](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1812)) ([01d1263](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/01d12637f62ebac5bac24c904f28d3554358393a))
* **core:** probe each distribution endpoint once to avoid self-inflicted rate limiting ([#2010](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2010)) ([4da8121](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4da812193e143c0b6a848c9c9318fffedbea8c62))
* **core:** read a declared dcat:compressFormat on ingest ([#2270](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2270)) ([2793948](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2793948216d5c4e9ddc294bcd03a1d6183d1add2))
* **core:** read registrations with our own Schema.org JSON-LD context ([#2384](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2384)) ([f154e31](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f154e31c83362055fa1febe7a41b69f2c8cc528d))
* **core:** report an HTTP 429 distribution probe as a Warning, not a Violation ([#2166](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2166)) ([ffd3fda](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ffd3fda61191ee1a77d3042215c1c5dc95766c0b))
* **core:** report store totals as gauges and give every replica its own instance ID ([13c93e8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/13c93e8f9311ec03f11f2ae11aec5f9730f515dd))
* **core:** work around Comunica [@graph-in](https://github.com/graph-in)-HTML bug ([#1731](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1731)) ([97b26ee](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/97b26ee6e22fddc64ceedadb8a4ca1ade3ca8c6a))
* **crawler:** bound each page fetch with a per-request HTTP timeout ([#2009](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2009)) ([07e1c93](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/07e1c93624d26607df733c05058c0a919be9785c))
* **crawler:** mark unreachable URLs gone instead of invalid ([#1942](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1942)) ([d53d5a2](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d53d5a2e4e1d3f1dafc5c440e51de450ce090b5d))
* **deps:** converge [@opentelemetry](https://github.com/opentelemetry) packages and run docker:build on PRs ([#1937](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1937)) ([19936af](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/19936aff4754e3ecdce2900dcf4636f7f3c8e992))
* drop dct:alternative from the dataset model ([#1947](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1947)) ([8cf2bbf](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8cf2bbf47d0824da21d40190ab11f9940e1cddbc))
* drop duplicate foaf:mbox emission on publisher ([#1948](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1948)) ([18f84dd](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/18f84dd4cc0ed606bf382a691214f126f0704bcb))
* enforce HTTP(S) IRI for dcat:Dataset and reject blank-node datasets ([#2088](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2088)) ([5b4cdd6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5b4cdd6583730440d678747ba6d94dea0f2a3dd3))
* keep DCAT distributions with only a download URL or no license ([#2409](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2409)) ([14b8f74](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/14b8f74543a45ebf39f207e6ed80b20f7d54c89a))
* keep the crawl clock independent of re-registration ([#2293](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2293)) ([9887c7c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/9887c7cb3639b1d63abb67768e3e59252956af7a))
* make distribution failure-streak grace window type-aware ([#2090](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2090)) ([41f2afa](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/41f2afa8d4d9a91c762b4767bd6cfb31c6519abb))
* **probe:** preserve dcat:compressFormat on probed distributions ([#2102](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2102)) ([8f414aa](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8f414aa2241719dc4e2122f34d56c198974deaae))
* **requirements:** make the distribution format-or-usageInfo check a well-formed shape ([#2354](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2354)) ([ceb4529](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ceb4529009092f32a853971ef7e1efe1277c16a0))
* **requirements:** require schema:license on the Dataset ([#1986](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1986)) ([c0c1e68](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c0c1e6899c2cfd64c24e15a7770a16da3cc6af41))
* **shacl:** accept ISO 8601 shortened-end intervals in temporalCoverage ([#1866](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1866)) ([61ffdf7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/61ffdf7c4a302ad2795f16217d3fc44c03f3f378))
* **shacl:** consolidate publisher/creator shapes ([#1892](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1892)) ([b533f0a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b533f0a4cff82e1f5c94973ece8c84e6f793fa5a))
* **shacl:** flatten nested validation via sh:targetObjectsOf ([#1830](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1830)) ([6d28deb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6d28deb0661ef7e0992efeb391d5eb3655ed7a03))
* **shacl:** inline date and IRI constraints so failure messages surface ([#1850](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1850)) ([8dc083a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8dc083a02f1eff5b24b0fce018d596b9cecf600a))
* **shacl:** split publisher min/max-count constraints into separate shapes ([#1875](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1875)) ([2e060e4](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2e060e4d6fef18890daa95374cf3818b78c02bff))
* skip SHACL validation of inline DataCatalog references ([#1789](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1789)) ([37c9437](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/37c9437f5abfe2c6d859ca84939634fa104be7c4))
* upgrade vite to v8 and group Svelte deps in Dependabot ([#1768](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1768)) ([4d5f24d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4d5f24d18c54cacf24851ecff8b281e862456768))
* use UNION instead of OPTIONAL for multi-valued CONSTRUCT properties ([#1804](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1804)) ([a706b79](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a706b79018b7f034a8c903477f58cecb41d04103))
* **validate:** surface the underlying fetch error when a URL can't be loaded ([#1973](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1973)) ([8a608b7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8a608b7325d2af1c0fc3c41201eea53e38e2c472))
