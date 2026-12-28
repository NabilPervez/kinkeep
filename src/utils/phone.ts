import { getCountries, getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';

export type { CountryCode };

const HOME_COUNTRY_KEY = 'kinKeep_home_country';

/** Digits plus a leading "+", for tel: and sms: links. */
export const cleanNumber = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    return raw.trim().startsWith('+') ? `+${digits}` : digits;
};

// "00" is how much of the world dials "+".
const withPlus = (raw: string): string => cleanNumber(raw).replace(/^00/, '+');

/** True when the number was saved the local way, so we need to know the country. */
export const needsCountry = (raw: string): boolean => !withPlus(raw).startsWith('+');

/** Full international number without the "+", as wa.me requires. Null if it can't be worked out. */
export const toInternationalDigits = (raw: string, country?: CountryCode): string | null => {
    const parsed = parsePhoneNumberFromString(withPlus(raw), country);
    return parsed?.isPossible() ? parsed.number.slice(1) : null;
};

// Country codes and leading zeros only change the front, so compare the last nine digits.
const tail = (raw: string): string => raw.replace(/\D/g, '').slice(-9);
export const samePhone = (a: string, b: string): boolean => tail(a) !== '' && tail(a) === tail(b);

/** Best guess from the phone's language, e.g. en-GB -> GB. Always confirm it with the user. */
export const guessCountry = (language: string): CountryCode | undefined => {
    try {
        const region = new Intl.Locale(language).region;
        return region && isSupportedCountry(region) ? region : undefined;
    } catch {
        return undefined;
    }
};

export const getHomeCountry = (): CountryCode | undefined => {
    const saved = localStorage.getItem(HOME_COUNTRY_KEY);
    return saved && isSupportedCountry(saved) ? saved : undefined;
};
export const setHomeCountry = (country: CountryCode) => localStorage.setItem(HOME_COUNTRY_KEY, country);

export const countryOptions = (): { code: CountryCode; label: string }[] => {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    return getCountries()
        .map(code => ({ code, label: `${names.of(code) ?? code} (+${getCountryCallingCode(code)})` }))
        .sort((a, b) => a.label.localeCompare(b.label));
};
