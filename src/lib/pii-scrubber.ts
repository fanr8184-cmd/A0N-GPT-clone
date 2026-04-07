/**
 * PII Scrubber - Masks sensitive personal information before sending to API
 * Following Aon Health Solutions compliance requirements
 */

interface PiiPattern {
  name: string;
  pattern: RegExp;
  replacement: string;
}

// PII patterns - ONLY Chinese National ID
const piiPatterns: PiiPattern[] = [
  // Chinese National ID (18 digits with optional X) - ONLY this one
  {
    name: 'china_id',
    pattern: /\b\d{17}[\dXx]\b/g,
    replacement: '[ID_NUMBER]'
  }
];

/**
 * Scrubs PII from text before sending to external APIs
 * @param text - Original user input
 * @returns Scrubbed text with PII masked
 */
export function scrubPii(text: string): { scrubbed: string; detected: string[] } {
  let scrubbed = text;
  const detected: string[] = [];

  for (const pii of piiPatterns) {
    const matches = text.match(pii.pattern);
    if (matches) {
      detected.push(`${pii.name}: ${matches.length} instance(s)`);
      scrubbed = scrubbed.replace(pii.pattern, pii.replacement);
    }
  }

  return { scrubbed, detected };
}

/**
 * Checks if text contains potential PII
 * @param text - Text to check
 * @returns Boolean indicating if PII was detected
 */
export function containsPii(text: string): boolean {
  return piiPatterns.some(pii => pii.pattern.test(text));
}

/**
 * Gets a summary of detected PII types
 * @param text - Text to analyze
 * @returns Array of detected PII type names
 */
export function getDetectedPiiTypes(text: string): string[] {
  const detected: string[] = [];
  for (const pii of piiPatterns) {
    if (pii.pattern.test(text)) {
      detected.push(pii.name);
    }
  }
  return detected;
}
