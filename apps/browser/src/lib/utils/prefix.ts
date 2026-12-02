import { shrink } from '@zazuko/prefixes';
import {
  VOCABULARY_NAMES,
  HERITAGE_PREFIXES,
} from '@dataset-register/core/search';

export { stripIanaPrefix } from '@dataset-register/core/search';

/**
 * Shortens a full URI to a prefixed name if a known prefix exists.
 * Falls back to the original URI if no prefix is found.
 */
export function shortenUri(uri: string): string {
  const shortened = shrink(uri, { ...HERITAGE_PREFIXES });
  return shortened || uri;
}

/**
 * A vocabulary’s display name from its namespace IRI: its name if the register
 * knows one, else its prefix (`bibo`), else the namespace itself.
 */
export function vocabularyName(namespace: string): string {
  return (
    VOCABULARY_NAMES[namespace] ??
    (shrink(namespace, { ...HERITAGE_PREFIXES }) || namespace).replace(/:$/, '')
  );
}

/**
 * Strips common URL prefixes (https://www., http://www., https://, http://).
 * @example stripUrlPrefix('https://www.example.com/path') => 'example.com/path'
 */
export function stripUrlPrefix(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '');
}

/**
 * Truncates a string in the middle if it exceeds maxLength.
 * Shows beginning and end with ellipsis in the middle.
 * @example truncateMiddle('schema:hasExactMatch', 14) => 'schema:hasE…atch'
 */
export function truncateMiddle(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  const charsToShow = maxLength - 1; // -1 for ellipsis
  const frontChars = Math.ceil(charsToShow / 2);
  const backChars = Math.floor(charsToShow / 2);
  return str.slice(0, frontChars) + '…' + str.slice(-backChars);
}

const EU_LANGUAGE_PREFIX =
  'http://publications.europa.eu/resource/authority/language/';

/**
 * Extracts the language code from a value that may be a BCP 47 tag or an EU Language Authority URI.
 * Returns e.g. 'nl', 'NLD', 'en-GB' — suitable for looking up a Paraglide `lang_*` key.
 */
export function languageCode(value: string): string {
  if (value.startsWith(EU_LANGUAGE_PREFIX))
    return value.slice(EU_LANGUAGE_PREFIX.length);
  return value;
}
