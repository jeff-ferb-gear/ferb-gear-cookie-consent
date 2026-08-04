/**
 * Post-build script: wraps the ESM output in an IIFE so the library can also be
 * consumed via a plain <script> tag (window.CookieConsent).
 */
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');

// Read the ESM build produced by tsc
const esmFile = path.join(distDir, 'cookie-consent.js');
if (!fs.existsSync(esmFile)) {
  console.error('ESM output not found — run tsc first.');
  process.exit(1);
}

const esmSource = fs.readFileSync(esmFile, 'utf-8');

// Wrap as IIFE for <script> tag usage
const iifeSource = `(function (global) {
var exports = {};
var module = { exports: exports };
${esmSource}
global.CookieConsent = module.exports.CookieConsent || module.exports.default;
})(typeof window !== 'undefined' ? window : this);
`;

const iifeFile = path.join(distDir, 'cookie-consent.iife.js');
fs.writeFileSync(iifeFile, iifeSource, 'utf-8');
console.log(`Wrote IIFE bundle → ${iifeFile}`);
