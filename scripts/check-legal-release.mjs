import {
  missingLegalFacts,
  missingPrivacyFacts,
  legalReleaseStatus,
} from '../src/data/legal.js';

const legalMissing = missingLegalFacts();
const privacyMissing = missingPrivacyFacts();

if (legalReleaseStatus().released) {
  console.log('Legal release gate passed: operator, reseller, privacy, review evidence and owner approval are recorded.');
  process.exit(0);
}

console.error('Legal release gate is blocked. Supply verified facts in src/data/legal.js (declared Astro/functions twins):');
for (const key of [...new Set([...legalMissing, ...privacyMissing])]) {
  console.error(`- ${key}`);
}
if (!legalReleaseStatus().ownerReleased) console.error('- ownerReleased: explicit owner approval is required');
console.error('Keep legal bodies unavailable/noindex until this check passes.');
process.exit(1);

