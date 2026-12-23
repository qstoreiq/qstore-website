// The only file you edit by hand.

// Paste the Apps Script web app URL between the quotes (it ends with /exec).
// Empty = preview mode: the site shows sample products and a "sample data" ribbon.
export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzhkGW6cN-P2sdbr2LKqKMFrHCvlTAA7mzBpmTD81s2iGoZv8Efl1pVz24S4n3pca3ZcQ/exec';

// The address customers know. Copied answers and link pictures use it, never a preview address.
export const SITE_URL = 'https://qstoreiq.com';

// Used only when the Google Sheet settings can't be loaded,
// so customers can still reach you. Format: 9647XXXXXXXXX
export const FALLBACK_SETTINGS = {
  whatsapp_number: '',
  instagram_url: '',
};
