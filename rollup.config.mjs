import typescript from '@rollup/plugin-typescript';

/** @type {import('rollup').RollupOptions} */
export default {
  input: 'src/cookie-consent.ts',
  output: [
    {
      file: 'dist/cookie-consent.js',
      format: 'esm',
      sourcemap: true,
    },
    {
      file: 'dist/cookie-consent.iife.js',
      format: 'iife',
      name: 'CookieConsent',
      exports: 'named',
      sourcemap: true,
    },
  ],
  plugins: [typescript()],
};
