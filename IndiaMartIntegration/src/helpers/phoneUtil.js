// Helper utilities for phone number normalization and formatting
// Keep this minimal and deterministic so DB keys match across services

function digitsOnly(number) {
  if (!number) return '';
  return String(number).replace(/\D+/g, '');
}

// Normalize numbers for storage / comparison in local DB.
// Rules (opinionated, safe defaults):
// - Strip non-digits
// - Strip a single leading trunk '0' (e.g. some providers return 0XXXXXXXXXX
//   for an Indian number instead of the bare 10-digit form) before the length
//   check below, so it still lands on the same '91'-prefixed key as the same
//   number returned elsewhere without the trunk prefix.
// - If 10 digits -> assume India local number and prefix with '91'
// - Otherwise return the digits string as-is (caller should ensure country when needed)
function normalizeForStorage(number) {
  let d = digitsOnly(number);
  if (!d) return '';
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) return `91${d}`;
  return d;
}

// Exotel expects numbers without plus sign, usually country code + number (e.g. 919876543210)
function normalizeForExotel(number) {
  return normalizeForStorage(number);
}

module.exports = { normalizeForStorage, normalizeForExotel };
