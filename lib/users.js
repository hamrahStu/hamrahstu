/**
 * lib/users.js
 *
 * Allowed-user registry.
 * Maps each authorised email address to the user's display name and
 * phone number so that exported PDFs can be stamped with this info.
 */

/** @type {Record<string, { name: string; phone: string }>} */
export const USER_PROFILES = {
  'sivasadik@gmail.com': {
    name: 'Shiva Sadeghi',
    phone: '+90 541 860 8000',
  },
  'fatemeh.esz66@gmail.com': {
    name: 'Fatemeh Esmaeilzadeh',
    phone: '+90 541 860 2000',
  },
  'miladesz28@gmail.com': {
    name: 'Milad Esmaeilzadeh',
    phone: '+90 541 860 1000',
  },
  'amin.esmaeilzadeh4411@gmail.com': {
    name: 'Mohammad Amin Esmaeilzadeh',
    phone: '+90 541 860 3000',
  },
  'donya.ghasemi2020@gmail.com': {
    name: 'Donya Ghasemivand',
    phone: '+90 501 262 1000',
  },
};

/**
 * Returns the profile (name + phone) for a given email, or null if unknown.
 *
 * @param {string} email
 * @returns {{ name: string; phone: string } | null}
 */
export function getUserProfile(email) {
  if (!email) return null;
  return USER_PROFILES[email.toLowerCase().trim()] ?? null;
}
