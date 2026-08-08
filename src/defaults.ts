import type { Category, CookieConsentConfig, CookieConsentUIConfig, GoogleConsentMapping } from './types.js';

export const UI_DEFAULTS: Required<CookieConsentUIConfig> = {
  bannerId: 'cc-banner',
  preferencesId: 'cc-preferences',
};

export const DEFAULTS: Required<Omit<CookieConsentConfig, 'categories' | 'ui' | 'scriptActivator'>> = {
  cookieName: 'cc_consent',
  cookieExpiryDays: 365,
  bannerId: 'cc-banner',
  preferencesId: 'cc-preferences',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { key: 'necessary', label: 'Necessary', description: 'Essential cookies required for the website to function properly.', required: true, default: true },
  { key: 'analytics', label: 'Analytics', description: 'Cookies that help us understand how visitors interact with the website.', required: false, default: false },
  { key: 'marketing', label: 'Marketing', description: 'Cookies used to deliver personalised advertisements.', required: false, default: false },
];

export const DEFAULT_GOOGLE_MAPPING: GoogleConsentMapping = {
  necessary: ['functionality_storage', 'security_storage'],
  analytics: ['analytics_storage'],
  marketing: ['ad_storage', 'ad_user_data', 'ad_personalization'],
};
