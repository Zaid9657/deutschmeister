/**
 * Operator facts: fill only from the owner's records. Never infer an identity.
 * Canonical source; byte-identical twins are listed in scripts/shared-files.mjs.
 * Legal copy remains a DRAFT for owner/lawyer review until explicit release.
 */
export const LEGAL = {
  operator: {
    kind: '', // Owner: 'individual' or 'legal-entity'.
    name: '', // Full legal name of the person or registered entity; also mail sender.
    legalForm: '', // Entity only: exact legal form from its records.
    representative: '', // Entity only: full name of the authorised representative.
    street: '', // Serviceable postal address: street and house number, no PO box.
    postalCode: '', // Postal code of that address.
    city: '', // City of that address.
    country: '', // Country of that address, written out.
    email: '', // Monitored operator/privacy contact email.
    phone: '', // Optional contact telephone with international dialling code.
    registerApplies: null, // Owner/lawyer: true or false, never leave undecided.
    registerName: '', // If registered: register and court/authority.
    registerNumber: '', // If registered: exact registration number.
    vatIdApplies: null, // Owner/lawyer: true or false; no assumed VAT status.
    vatId: '', // If applicable: VAT identification number, not a personal tax number.
    licensedActivityApplies: null, // Owner/lawyer: true or false.
    supervisoryAuthority: '', // If licensed: competent authority's full details.
    regulatedProfessionApplies: null, // Owner/lawyer: true or false.
    chamber: '', // If regulated: responsible professional chamber.
    professionalTitle: '', // If regulated: exact professional title.
    professionalTitleCountry: '', // If regulated: country awarding the title.
    professionalRulesUrl: '', // If regulated: HTTPS URL of applicable rules.
  },
  editorial: {
    applies: null, // Owner/lawyer: whether a separately responsible editor is required.
    responsibleName: '', // If applicable: responsible person's full legal name.
    sameAddressAsOperator: null, // If applicable: true or false.
    address: '', // If different: full serviceable postal address, including country.
  },
  disputeResolution: {
    statement: '', // Lawyer-approved statement on willingness/obligation and any body.
    employeeCountVerifiedAt: '', // YYYY-MM-DD: owner checked prior year-end headcount.
  },
  reseller: {
    name: '', // Exact contracting Lemon Squeezy entity from the actual checkout/receipt.
    address: '', // That entity's full postal address, verified for this store.
    withdrawalEmail: '', // Verified recipient email for withdrawal declarations.
    withdrawalUrl: '', // Verified HTTPS URL of the reseller's withdrawal function.
    termsUrl: '', // Verified HTTPS URL of the applicable reseller terms.
  },
  privacy: {
    accountBasis: '', // Lawyer-approved legal basis for account/learning processing.
    aiBasis: '', // Lawyer-approved legal basis for requested AI processing.
    paymentBasis: '', // Lawyer-approved legal basis for payment/access records.
    emailBasis: '', // Lawyer-approved bases distinguishing service and optional mail.
    hostingRetention: '', // Verified hosting/security-log retention and processing locations.
    aiRetention: '', // Verified AI/audio/transcript retention and account settings.
    accountRetention: '', // Verified account/learning deletion policy and periods.
    paymentRetention: '', // Verified order/accounting retention periods.
    analyticsRetention: '', // Verified GA4/PostHog retention settings.
    internationalTransfers: '', // Verified regions, DPAs and transfer safeguards per provider.
    supervisoryAuthority: '', // Competent data-protection authority's name/contact details.
  },
  verification: {
    operatorFactsVerifiedAt: '', // YYYY-MM-DD: owner checked the identity/address records.
    privacyServicesVerifiedAt: '', // YYYY-MM-DD: production providers/retention/transfers checked.
    checkoutWithdrawalVerifiedAt: '', // YYYY-MM-DD: lawyer checked consent, confirmation and withdrawal function.
    legalReviewCompletedAt: '', // YYYY-MM-DD: all four final texts reviewed by owner/lawyer.
  },
  ownerReleased: false, // Set true ONLY after owner approves the completed facts AND final texts.
};

const present = (value) => typeof value === 'string' && value.trim().length > 0;
const date = (value) => present(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const email = (value) => present(value) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const https = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
};

/** Re-evaluates the supplied facts; a true release flag never overrides missing facts. */
export function legalReleaseStatus(facts = LEGAL) {
  const operator = facts?.operator || {};
  const editorial = facts?.editorial || {};
  const dispute = facts?.disputeResolution || {};
  const reseller = facts?.reseller || {};
  const verification = facts?.verification || {};
  const missing = [];
  const require = (key, valid) => { if (!valid) missing.push(key); };
  require('operator.kind', ['individual', 'legal-entity'].includes(operator.kind));
  for (const key of ['name', 'street', 'postalCode', 'city', 'country']) {
    require(`operator.${key}`, present(operator[key]));
  }
  require('operator.email', email(operator.email));
  if (operator.kind === 'legal-entity') {
    for (const key of ['legalForm', 'representative']) require(`operator.${key}`, present(operator[key]));
  }
  for (const key of ['registerApplies', 'vatIdApplies', 'licensedActivityApplies', 'regulatedProfessionApplies']) {
    require(`operator.${key}`, typeof operator[key] === 'boolean');
  }
  const conditional = [
    ['registerApplies', ['registerName', 'registerNumber']],
    ['vatIdApplies', ['vatId']],
    ['licensedActivityApplies', ['supervisoryAuthority']],
    ['regulatedProfessionApplies', ['chamber', 'professionalTitle', 'professionalTitleCountry']],
  ];
  for (const [flag, keys] of conditional) {
    if (operator[flag] === true) for (const key of keys) require(`operator.${key}`, present(operator[key]));
  }
  if (operator.regulatedProfessionApplies === true) require('operator.professionalRulesUrl', https(operator.professionalRulesUrl));
  const operatorComplete = missing.length === 0;
  require('editorial.applies', typeof editorial.applies === 'boolean');
  if (editorial.applies === true) {
    require('editorial.responsibleName', present(editorial.responsibleName));
    require('editorial.sameAddressAsOperator', typeof editorial.sameAddressAsOperator === 'boolean');
    if (editorial.sameAddressAsOperator !== true) require('editorial.address', present(editorial.address));
  }
  require('disputeResolution.statement', present(dispute.statement));
  require('disputeResolution.employeeCountVerifiedAt', date(dispute.employeeCountVerifiedAt));
  for (const key of ['name', 'address']) require(`reseller.${key}`, present(reseller[key]));
  require('reseller.withdrawalEmail', email(reseller.withdrawalEmail));
  for (const key of ['withdrawalUrl', 'termsUrl']) require(`reseller.${key}`, https(reseller[key]));
  for (const key of ['accountBasis', 'aiBasis', 'paymentBasis', 'emailBasis', 'hostingRetention', 'aiRetention', 'accountRetention', 'paymentRetention', 'analyticsRetention', 'internationalTransfers', 'supervisoryAuthority']) {
    require(`privacy.${key}`, present(facts?.privacy?.[key]));
  }
  const factsComplete = missing.length === 0;
  for (const key of ['operatorFactsVerifiedAt', 'privacyServicesVerifiedAt', 'checkoutWithdrawalVerifiedAt', 'legalReviewCompletedAt']) {
    require(`verification.${key}`, date(verification[key]));
  }
  const complete = missing.length === 0;
  const ownerReleased = facts?.ownerReleased === true;
  return { operatorComplete, factsComplete, complete, ownerReleased, released: complete && ownerReleased, missing };
}

// Compatibility with the existing release-check API; all four pages share one gate.
export const missingLegalFacts = () => legalReleaseStatus().missing;
export const missingPrivacyFacts = () => legalReleaseStatus().missing;
export const isLegalReleaseReady = legalReleaseStatus().released;
export const isPrivacyReleaseReady = isLegalReleaseReady;

export const SALE_LEGAL_LINKS = [
  { labelEn: 'Withdrawal information · DE', labelDe: 'Widerrufsbelehrung', href: '/widerruf/', kind: 'static' },
  { labelEn: 'Terms of sale · DE', labelDe: 'Verkaufsbedingungen', href: '/verkaufsbedingungen/', kind: 'static' },
];
