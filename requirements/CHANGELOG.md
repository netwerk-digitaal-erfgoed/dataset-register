# Changelog

## [1.17.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.17.0...requirements-1.17.1) (2026-12-09)


### Documentation

* **requirements:** link rules to the modelling principles behind them ([#2574](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2574)) ([cdac136](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cdac136cdea2279b0011f3dd0a797b134b2ceae9))

## [1.17.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.16.1...requirements-1.17.0) (2026-12-09)


### Features

* **requirements:** describe one SPARQL distribution per named graph ([#2573](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2573)) ([4b817e4](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4b817e468223b2bfa8a869b436d5767f5ac3af79))
* **requirements:** describe separate distributions per data model ([#2571](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2571)) ([4e32a95](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4e32a95f96b92ded8d9d5c7247fc41c11347bea2))
* **requirements:** make https Creative Commons license IRIs a violation in 2.0 ([#2570](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2570)) ([834406f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/834406f2e41d67c5aae666f4aec57c6fe2214ce4))
* **requirements:** warn about Creative Commons license IRIs on https ([#2569](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2569)) ([f5c72ed](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f5c72edb793300212bdd7e3571f9446a99d8ad5c))


### Bug Fixes

* **requirements:** warn about a language subtag longer than 3 letters ([#2552](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2552)) ([86b3c6b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/86b3c6bee2f556bf18136953ab328a0825e86305))


### Documentation

* **requirements:** define valid as having no violations ([#2572](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2572)) ([157bf47](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/157bf472746a986a3679b013fb9256f667bb8a9a))

## [1.16.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.16.0...requirements-1.16.1) (2026-11-13)


### Bug Fixes

* remove unnecessary line that causes metashacl validation violation ([#2506](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2506)) ([f958b52](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f958b52f409db95f739f2b59c5932de3df54ab4f))
* **requirements:** hold DCAT and Schema.org properties to the same rules ([#2484](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2484)) ([6f336e8](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6f336e87bd946106c5419f33a4f47863bec51c9a))
* **requirements:** label every v2.0 media type rule in the spec ([#2489](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2489)) ([b47a403](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b47a403255c29a6f8f8076a2ad5e729470f91261))
* **requirements:** recommend an identifier for DCAT organizations too ([#2491](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2491)) ([3ed2023](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3ed2023404c6e32fef683f5715ab98f672e026e9))
* **requirements:** say that the version is about the dataset, not the description ([#2483](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2483)) ([cbf8166](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cbf816603c554cd61bd273ce00c5636fd721b35a))
* **requirements:** warn about a DCAT catalog without a URI ([#2514](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2514)) ([7162537](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/7162537f505667249c06abbec32549567969d4c9))
* **requirements:** warn about a language tag that is not well-formed ([#2538](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2538)) ([1ccc744](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1ccc744f15b4b9381ca7ca055604ba59c9332084))
* **requirements:** warn about placeholder and doubly prefixed contact e-mail addresses ([#2511](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2511)) ([06ce2c5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/06ce2c53409946d4a0bcd7b0451270532612fa7b))

## [1.16.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.15.1...requirements-1.16.0) (2026-10-26)


### Features

* **requirements:** define what makes a good organization IRI ([#2385](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2385)) ([b43b50a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b43b50ae6b644384231df51aeab4b0b2c4d886dd))
* **requirements:** document DCAT-AP-NL 3.0 alongside Schema.org ([#2425](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2425)) ([ecf4716](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ecf47166b9ecbe52053a08c96d8f75be09d61d85))
* **requirements:** list optional DCAT distribution properties ([#2435](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2435)) ([ebe5670](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ebe56704ef67c331d576a27de459c77a892abca1))
* **requirements:** warn about every version 2.0 rule ([#2417](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2417)) ([8b1218d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8b1218d35d864667c03fd9dc1f6474e49796766c))


### Bug Fixes

* convert nested DCAT nodes and align the DCAT checks with Schema.org ([#2475](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2475)) ([ef1ce3a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ef1ce3ae9b46d26cc7c95053f3926b685dafff4c))
* **requirements:** accept http:// and https:// Creative Commons IRIs, store http:// ([#2438](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2438)) ([4380e99](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/4380e993714b9d6b5adeafdfde27137a8bc598e4))
* **requirements:** base ‘required’ and the cardinality on the shape with the sh:minCount ([#2436](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2436)) ([3af756b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3af756b005051017b9ec325d5fc7e393341dbf25))
* **requirements:** correct the Google example, ISIL placeholders and deep-link scroll ([#2433](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2433)) ([38d959b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/38d959b27d575698e755c67d755b84aed5b2071b))
* **requirements:** say that dataset dates are about the data, not the description ([#2468](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2468)) ([29d6f08](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/29d6f08045310bc84a73e6b39370671b08108999))


### Documentation

* **requirements:** typo ([#2421](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2421)) ([34bb3c1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/34bb3c15c2f784e8b6cfa0f12c8a42398a678c71))

## [1.15.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.15.0...requirements-1.15.1) (2026-10-13)


### Documentation

* **requirements:** announce version 2.0 and its effective date ([#2413](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2413)) ([13f75be](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/13f75bec03f169f4cf2a9b429522897239420c7d))

## [1.15.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.14.0...requirements-1.15.0) (2026-10-13)


### Features

* **requirements:** document dct:source on the DCAT dataset shape ([#2300](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2300)) ([ffaee41](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ffaee4144317970bd7851684ec9dcd81521501b6))


### Bug Fixes

* **core:** read registrations with our own Schema.org JSON-LD context ([#2384](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2384)) ([f154e31](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f154e31c83362055fa1febe7a41b69f2c8cc528d))
* **requirements:** describe the data catalog description in its own words ([#2264](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2264)) ([46739d3](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/46739d368f7f8e0d83a8aba97dc19fc6b9556853))


### Documentation

* recommend usageInfo IRIs for LDES, IIIF and Linked Art Search APIs ([5144c8b](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5144c8b83158784e9243c72aea9ea9080f44f7e8))


## [1.14.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.13.0...requirements-1.14.0) (2026-07-16)


### Features

* **requirements:** drop keywords from the dataset requirements ([#2256](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2256)) ([e787d17](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/e787d178422d6801b7c13d7bf6c326a29ab070a7))

## [1.13.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.12.0...requirements-1.13.0) (2026-07-10)


### Features

* **core:** warn on bare compression and non-IANA x- media types in encodingFormat ([#2204](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2204)) ([c01ed4a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c01ed4a9f9e907a49f56fb70feae0628f72caa6a))


### Bug Fixes

* **core:** accept foaf:Agent as a valid dct:publisher/dct:creator class ([#2194](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2194)) ([cdc139f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cdc139fb720021a4c9312d30d40d55baf736b0c4))


### Documentation

* **requirements:** clarify spatial coverage should use most specific level ([#2206](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2206)) ([6964f6d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6964f6da7c41923136c674dc3eb1b37f26b1abeb))

## [1.12.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.11.3...requirements-1.12.0) (2026-06-24)


### Bug Fixes

* accept dct:temporal as a dct:PeriodOfTime in temporal warning ([#2059](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2059)) ([5ff7a37](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5ff7a3725c28ca66d5ae52b10fb051313bc83c5e))
* **core:** accept archaeological-scale years in temporalCoverage ([#2154](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2154)) ([8c818dc](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8c818dc4b38a4543bc922b230d478d1fb14b18fb))
* enforce HTTP(S) IRI for dcat:Dataset and reject blank-node datasets ([#2088](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2088)) ([5b4cdd6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5b4cdd6583730440d678747ba6d94dea0f2a3dd3))
* **shacl:** write contentUrl description as plain HTML, link web API spec-side ([#2021](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/2021)) ([5670817](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5670817b68e27943617356860503536481cbd329))

## [1.11.3](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.11.2...requirements-1.11.3) (2026-05-21)


### Bug Fixes

* **requirements:** render cardinality for properties without sh:minCount/maxCount ([#1987](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1987)) ([c521c74](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c521c74572d39d1c9b7fbd27bdd828e68413bc2b))

## [1.11.2](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.11.1...requirements-1.11.2) (2026-05-20)


### Bug Fixes

* **requirements:** fix v2 Required vs Recommended in attributes table ([#1984](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1984)) ([58e3a69](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/58e3a69fb0e8e0d171256496d764eab16c5b0608))
* **requirements:** require schema:license on the Dataset as before ([#1986](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1986)) ([c0c1e68](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c0c1e6899c2cfd64c24e15a7770a16da3cc6af41))
* **requirements:** update Register API URLs ([#1980](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1980)) ([58e3b33](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/58e3b33859d6fa83416300d30ba1d21e10bb6d4d))

## [1.11.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.11.0...requirements-1.11.1) (2026-05-15)


### Bug Fixes

* **requirements:** fix v2.0 labels for sh:or and sh:not shapes ([#1968](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1968)) ([2ef2ac7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2ef2ac7f32bf734d8fc9d826237bbc018ba697d5))
* fix typo ([#1943](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1943)) ([c6bfa41](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/c6bfa41adf55ba2dc5111d1600f185f0d17474cd))

## [1.11.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.10.0...requirements-1.11.0) (2026-04-23)


### Features

* **shacl:** state temporal coverage format in description and validate dc:temporal ([#1920](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1920)) ([f71bde4](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/f71bde4bfaa75d1f4b99044d937fb8e959960624))

## [1.10.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.9.0...requirements-1.10.0) (2026-04-23)


### Features

* **shacl:** add schema:documentation to distribution for documentation page URL ([#1917](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1917)) ([8e30b05](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8e30b051098439d6fe79b417dd89b7c661b96365))


### Bug Fixes

* **shacl:** plain-HTML sh:description, spec-side Bikeshed expansion, drop sh:name ([#1915](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1915)) ([28198fe](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/28198fed8159e184dbed77e53fe8d5bd5bf7e4c9))
* **shacl:** use HTML anchors for links in sh:description ([#1910](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1910)) ([49642a7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/49642a73c527516682048f66b829aeca2f8d4e88))
* **spec:** render maxCount 0 and ‘becomes forbidden’ in attribute tables ([#1916](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1916)) ([47af7ce](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/47af7cee78b0d4fe771b48e44f45bbd5cda51d4e))

## [1.9.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.8.0...requirements-1.9.0) (2026-04-22)


### Features

* **shacl:** downgrade missing organisation identifier to sh:Info ([#1909](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1909)) ([6624d71](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6624d71d903bdc4928e6abccd77e138a5ee558b4))
* **shacl:** recommend schema:about instead of schema:keywords for URIs  ([#1905](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1905)) ([fcf9055](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/fcf9055223a47f7d01d61282d07147e2865b6f34))


### Bug Fixes

* **shacl:** consolidate publisher/creator shapes ([#1892](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1892)) ([b533f0a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/b533f0a4cff82e1f5c94973ece8c84e6f793fa5a))

## [1.8.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.7.0...requirements-1.8.0) (2026-04-20)


### Features

* **shacl:** require SPARQL protocol URI in usageInfo for SPARQL mediaType ([#1873](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1873)) ([0dfc6c6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/0dfc6c620a47a234ae5951a35e637d5a0cb7981f))


### Bug Fixes

* **core:** align Distribution with DCAT-AP-NL 3.0 (title + description) ([#1869](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1869)) ([e901005](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/e90100529b220aeed62cf98b2a025d4a5543dade))
* **shacl:** split publisher min/max-count constraints into separate shapes ([#1875](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1875)) ([2e060e4](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/2e060e4d6fef18890daa95374cf3818b78c02bff))

## [1.7.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.6.0...requirements-1.7.0) (2026-04-20)


### Features

* **core:** map schema:temporalCoverage to dct:PeriodOfTime ([#1863](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1863)) ([a700556](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/a700556f29831d19d0780f43de0658639833c179))


### Bug Fixes

* **shacl:** accept ISO 8601 shortened-end intervals in temporalCoverage ([#1866](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1866)) ([61ffdf7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/61ffdf7c4a302ad2795f16217d3fc44c03f3f378))

## [1.6.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.5.3...requirements-1.6.0) (2026-04-16)


### Features

* **shacl:** deprecate schema:genre; make schema:about canonical for dcat:theme ([#1858](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1858)) ([bdbd789](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/bdbd78973b533f1ed7cddb0ef6e5e5118d77b85f))


### Bug Fixes

* **shacl:** target sh:nodeKind sh:IRI for contentUrl in v2, not xsd:anyURI ([#1854](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1854)) ([1e86b9f](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/1e86b9fa0df1b0f3e61b325c6c6e7d9954c185e1))

## [1.5.3](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.5.2...requirements-1.5.3) (2026-04-15)


### Documentation

* **requirements:** add Linked Art profile to distribution IRI table ([#1851](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1851)) ([3c01ad5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3c01ad56526dc1582f0609a504188cde1541178b))

## [1.5.2](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.5.1...requirements-1.5.2) (2026-04-13)


### Bug Fixes

* **shacl:** align publisher cardinality with DCAT-AP-NL 3.0 ([#1842](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1842)) ([6af64c7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/6af64c73d26b7fe28dcf33244c92454f7814037c))
* **shacl:** mark ISO-8601 date pattern as v2.0 violation ([#1836](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1836)) ([62d22e1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/62d22e1bd2a22b4d946ebe1ad82f43481877a19a))
* **shacl:** mark schema:contactPoint as v2.0 violation ([#1835](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1835)) ([7aeab03](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/7aeab03631f524ec2686d92713bc04f8a3ae9001))
* **shacl:** validate ISO-8601 dates on DCAT date properties ([#1839](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1839)) ([ee09aec](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ee09aec487d8997ef50dc7ec807cda9f634b7c85))


## [1.5.1](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.5.0...requirements-1.5.1) (2026-04-10)


### Bug Fixes

* correct v2.0 annotation for IRI-constrained properties in spec ([#1825](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1825)) ([63e694a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/63e694a7256b3666dbe3e2d64cc3207c65ddb81c))
* **requirements:** use single sh:message on SPARQL constraint for Jena compatibility ([#1802](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1802)) ([5e67a50](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/5e67a5004888e0d04690eb906f3bb543ca28425e))


### Documentation

* add resolvable dataset URI requirement and update mainEntityOfPage ([#1821](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1821)) ([59f995d](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/59f995ded5d4ae48f4b60160fc0e5a75e7901a61))

## [1.5.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.4.0...requirements-1.5.0) (2026-04-02)


### Features

* **requirements:** recommended a set of canonical license URIs ([#1797](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1797)) ([ec38c3a](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ec38c3ac4c5ebdcdded7d816e4490156a399ee35))

## [1.4.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.3.0...requirements-1.4.0) (2026-04-01)


### Features

* add Content-Type requirement for registration URLs ([#1794](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1794)) ([524dc42](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/524dc42e3ba7f75e0ac1d0b2f994c0c703190ec0))
* add dct:accrualPeriodicity support for datasets ([#1793](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1793)) ([8eebd71](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/8eebd71cb674a344016808a723ad89de33e4ccbb))
* add maxCount 1 as future change for encodingFormat and mediaType ([#1790](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1790)) ([9364133](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/9364133edc05b6f4c2a437bf40bb0321e50238d2))
* preserve user-provided dcat:theme from DCAT input ([#1788](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1788)) ([343b176](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/343b176b3ebad609e88ef3f33501196e95bf3c98))
* remove dct:title from Distribution ([#1784](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1784)) ([d957e44](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d957e4410f2243d85714c832d89eaf2bf281339a))
* validate includedInDataCatalog as HTTP IRI ([#1786](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1786)) ([08484c6](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/08484c6c0e98dcb5afd17186187ef9dddd5b5527))
* validate language tags on title, description, and name properties ([#1791](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1791)) ([d99f2fb](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/d99f2fbc1662b7ccb09def714257ae6ec3c11e7c))
* validate spatialCoverage and dct:spatial as HTTP IRI ([#1787](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1787)) ([bbc02b5](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/bbc02b57d3a47276a4c4e564988b60777c71b8e1))


### Bug Fixes

* skip SHACL validation of inline DataCatalog references ([#1789](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1789)) ([37c9437](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/37c9437f5abfe2c6d859ca84939634fa104be7c4))


### Documentation

* rewrite ‘Developer documentation’ section as ‘Usage information’ ([#1785](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1785)) ([ad5c22c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ad5c22c42b5b6e50dfae662137e2af635622287e))

## [1.3.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.2.0...requirements-1.3.0) (2026-04-01)

### Features

* **core:** differentiate API and download distributions per DCAT-AP-NL ([#1728](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1728)) ([ba22143](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/ba22143eb73aa8fb711b5b8892e15a080e7df398))
* **core:** normalize BCP 47 language codes to EU Language Authority URIs ([#1722](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1722)) ([cbf1932](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cbf1932741db10d3aab784114a87383cd003d1b9))

### Bug Fixes

* **requirements:** add Person to conceptual model diagram ([#1727](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1727)) ([cd0b429](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/cd0b42909f6811bd1c6f3d450f46a06b4c024078))

## [1.2.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.1.0...requirements-1.2.0) (2026-03-25)

### Features

* **requirements:** add DCAT-AP-NL 3.0 requirements ([#1719](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1719)) ([510a43c](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/510a43c23179b28b211ebd52bd6e1246e49e943e))

## [1.1.0](https://github.com/netwerk-digitaal-erfgoed/dataset-register/compare/requirements-1.0.0...requirements-1.1.0) (2026-03-25)

### Features

* **requirements:** express future requirement changes in SHACL and spec ([#1713](https://github.com/netwerk-digitaal-erfgoed/dataset-register/issues/1713)) ([3c3fbb7](https://github.com/netwerk-digitaal-erfgoed/dataset-register/commit/3c3fbb70926aacf2662db7ca21c865e751de2b46))
