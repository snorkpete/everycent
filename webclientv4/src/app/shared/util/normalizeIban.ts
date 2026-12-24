// IBANs are compared in this form everywhere: bank files and typed-in account numbers
// differ in spacing and letter case. Keep in step with ImportValidation#normalize_iban.
const normalizeIban = (iban: string): string => iban.replace(/\s/g, '').toUpperCase();

export { normalizeIban };
