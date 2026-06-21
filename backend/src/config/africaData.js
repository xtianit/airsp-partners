/**
 * Pan-African reference data
 * All 54 UN-recognised African countries with:
 *  - ISO 3166-1 alpha-2 code
 *  - Currency code (ISO 4217)
 *  - Currency symbol
 *  - Paystack support flag
 *  - ECOWAS membership
 *  - Phone country code
 *  - Capital city
 */
export const AFRICA_COUNTRIES = [
  // ── WEST AFRICA (ECOWAS) ─────────────────────────────────────────────
  { code: 'NG', name: 'Nigeria',           currency: 'NGN', symbol: '₦', ecowas: true,  paystackSupported: true,  phone: '+234', capital: 'Abuja' },
  { code: 'GH', name: 'Ghana',             currency: 'GHS', symbol: 'GH₵',ecowas: true, paystackSupported: true,  phone: '+233', capital: 'Accra' },
  { code: 'KE', name: 'Kenya',             currency: 'KES', symbol: 'KSh',ecowas: false, paystackSupported: true, phone: '+254', capital: 'Nairobi' },
  { code: 'ZA', name: 'South Africa',      currency: 'ZAR', symbol: 'R',  ecowas: false, paystackSupported: true, phone: '+27',  capital: 'Pretoria' },
  { code: 'SN', name: 'Senegal',           currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+221', capital: 'Dakar' },
  { code: 'CI', name: "Côte d'Ivoire",     currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+225', capital: 'Yamoussoukro' },
  { code: 'BJ', name: 'Benin',             currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+229', capital: 'Porto-Novo' },
  { code: 'BF', name: 'Burkina Faso',      currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+226', capital: 'Ouagadougou' },
  { code: 'CV', name: 'Cape Verde',        currency: 'CVE', symbol: '$',  ecowas: true,  paystackSupported: false, phone: '+238', capital: 'Praia' },
  { code: 'GM', name: 'Gambia',            currency: 'GMD', symbol: 'D',  ecowas: true,  paystackSupported: false, phone: '+220', capital: 'Banjul' },
  { code: 'GN', name: 'Guinea',            currency: 'GNF', symbol: 'FG', ecowas: true,  paystackSupported: false, phone: '+224', capital: 'Conakry' },
  { code: 'GW', name: 'Guinea-Bissau',     currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+245', capital: 'Bissau' },
  { code: 'LR', name: 'Liberia',           currency: 'LRD', symbol: 'L$', ecowas: true,  paystackSupported: false, phone: '+231', capital: 'Monrovia' },
  { code: 'ML', name: 'Mali',              currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+223', capital: 'Bamako' },
  { code: 'MR', name: 'Mauritania',        currency: 'MRU', symbol: 'UM', ecowas: true,  paystackSupported: false, phone: '+222', capital: 'Nouakchott' },
  { code: 'NE', name: 'Niger',             currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+227', capital: 'Niamey' },
  { code: 'SL', name: 'Sierra Leone',      currency: 'SLL', symbol: 'Le', ecowas: true,  paystackSupported: false, phone: '+232', capital: 'Freetown' },
  { code: 'TG', name: 'Togo',              currency: 'XOF', symbol: 'CFA',ecowas: true,  paystackSupported: false, phone: '+228', capital: 'Lomé' },
  // ── EAST AFRICA ──────────────────────────────────────────────────────
  { code: 'ET', name: 'Ethiopia',          currency: 'ETB', symbol: 'Br', ecowas: false, paystackSupported: false, phone: '+251', capital: 'Addis Ababa' },
  { code: 'TZ', name: 'Tanzania',          currency: 'TZS', symbol: 'TSh',ecowas: false, paystackSupported: false, phone: '+255', capital: 'Dodoma' },
  { code: 'UG', name: 'Uganda',            currency: 'UGX', symbol: 'USh',ecowas: false, paystackSupported: false, phone: '+256', capital: 'Kampala' },
  { code: 'RW', name: 'Rwanda',            currency: 'RWF', symbol: 'Fr', ecowas: false, paystackSupported: false, phone: '+250', capital: 'Kigali' },
  { code: 'BI', name: 'Burundi',           currency: 'BIF', symbol: 'Fr', ecowas: false, paystackSupported: false, phone: '+257', capital: 'Gitega' },
  { code: 'SO', name: 'Somalia',           currency: 'SOS', symbol: 'Sh', ecowas: false, paystackSupported: false, phone: '+252', capital: 'Mogadishu' },
  { code: 'SS', name: 'South Sudan',       currency: 'SSP', symbol: '£',  ecowas: false, paystackSupported: false, phone: '+211', capital: 'Juba' },
  { code: 'ER', name: 'Eritrea',           currency: 'ERN', symbol: 'Nfk',ecowas: false, paystackSupported: false, phone: '+291', capital: 'Asmara' },
  { code: 'DJ', name: 'Djibouti',          currency: 'DJF', symbol: 'Fr', ecowas: false, paystackSupported: false, phone: '+253', capital: 'Djibouti' },
  // ── NORTH AFRICA ─────────────────────────────────────────────────────
  { code: 'EG', name: 'Egypt',             currency: 'EGP', symbol: 'E£', ecowas: false, paystackSupported: true,  phone: '+20',  capital: 'Cairo' },
  { code: 'MA', name: 'Morocco',           currency: 'MAD', symbol: 'MAD',ecowas: false, paystackSupported: false, phone: '+212', capital: 'Rabat' },
  { code: 'TN', name: 'Tunisia',           currency: 'TND', symbol: 'DT', ecowas: false, paystackSupported: false, phone: '+216', capital: 'Tunis' },
  { code: 'DZ', name: 'Algeria',           currency: 'DZD', symbol: 'DA', ecowas: false, paystackSupported: false, phone: '+213', capital: 'Algiers' },
  { code: 'LY', name: 'Libya',             currency: 'LYD', symbol: 'LD', ecowas: false, paystackSupported: false, phone: '+218', capital: 'Tripoli' },
  { code: 'SD', name: 'Sudan',             currency: 'SDG', symbol: 'ج.س',ecowas: false, paystackSupported: false, phone: '+249', capital: 'Khartoum' },
  // ── CENTRAL AFRICA ───────────────────────────────────────────────────
  { code: 'CD', name: 'DR Congo',          currency: 'CDF', symbol: 'FC', ecowas: false, paystackSupported: false, phone: '+243', capital: 'Kinshasa' },
  { code: 'CM', name: 'Cameroon',          currency: 'XAF', symbol: 'CFA',ecowas: false, paystackSupported: false, phone: '+237', capital: 'Yaoundé' },
  { code: 'CG', name: 'Republic of Congo', currency: 'XAF', symbol: 'CFA',ecowas: false, paystackSupported: false, phone: '+242', capital: 'Brazzaville' },
  { code: 'GA', name: 'Gabon',             currency: 'XAF', symbol: 'CFA',ecowas: false, paystackSupported: false, phone: '+241', capital: 'Libreville' },
  { code: 'GQ', name: 'Equatorial Guinea', currency: 'XAF', symbol: 'CFA',ecowas: false, paystackSupported: false, phone: '+240', capital: 'Malabo' },
  { code: 'CF', name: 'Central African Republic', currency: 'XAF', symbol: 'CFA', ecowas: false, paystackSupported: false, phone: '+236', capital: 'Bangui' },
  { code: 'TD', name: 'Chad',              currency: 'XAF', symbol: 'CFA',ecowas: false, paystackSupported: false, phone: '+235', capital: "N'Djamena" },
  { code: 'ST', name: 'São Tomé & Príncipe',currency: 'STN', symbol: 'Db',ecowas: false, paystackSupported: false, phone: '+239', capital: 'São Tomé' },
  // ── SOUTHERN AFRICA ──────────────────────────────────────────────────
  { code: 'ZM', name: 'Zambia',            currency: 'ZMW', symbol: 'ZK', ecowas: false, paystackSupported: false, phone: '+260', capital: 'Lusaka' },
  { code: 'ZW', name: 'Zimbabwe',          currency: 'ZWL', symbol: 'Z$', ecowas: false, paystackSupported: false, phone: '+263', capital: 'Harare' },
  { code: 'MZ', name: 'Mozambique',        currency: 'MZN', symbol: 'MT', ecowas: false, paystackSupported: false, phone: '+258', capital: 'Maputo' },
  { code: 'MW', name: 'Malawi',            currency: 'MWK', symbol: 'MK', ecowas: false, paystackSupported: false, phone: '+265', capital: 'Lilongwe' },
  { code: 'BW', name: 'Botswana',          currency: 'BWP', symbol: 'P',  ecowas: false, paystackSupported: false, phone: '+267', capital: 'Gaborone' },
  { code: 'NA', name: 'Namibia',           currency: 'NAD', symbol: 'N$', ecowas: false, paystackSupported: false, phone: '+264', capital: 'Windhoek' },
  { code: 'SZ', name: 'Eswatini',          currency: 'SZL', symbol: 'E',  ecowas: false, paystackSupported: false, phone: '+268', capital: 'Mbabane' },
  { code: 'LS', name: 'Lesotho',           currency: 'LSL', symbol: 'M',  ecowas: false, paystackSupported: false, phone: '+266', capital: 'Maseru' },
  { code: 'AO', name: 'Angola',            currency: 'AOA', symbol: 'Kz', ecowas: false, paystackSupported: false, phone: '+244', capital: 'Luanda' },
  // ── INDIAN OCEAN ISLANDS ─────────────────────────────────────────────
  { code: 'MG', name: 'Madagascar',        currency: 'MGA', symbol: 'Ar', ecowas: false, paystackSupported: false, phone: '+261', capital: 'Antananarivo' },
  { code: 'MU', name: 'Mauritius',         currency: 'MUR', symbol: 'Rs', ecowas: false, paystackSupported: false, phone: '+230', capital: 'Port Louis' },
  { code: 'SC', name: 'Seychelles',        currency: 'SCR', symbol: '₨',  ecowas: false, paystackSupported: false, phone: '+248', capital: 'Victoria' },
  { code: 'KM', name: 'Comoros',           currency: 'KMF', symbol: 'Fr', ecowas: false, paystackSupported: false, phone: '+269', capital: 'Moroni' },
  { code: 'CV', name: 'Cape Verde',        currency: 'CVE', symbol: '$',  ecowas: true,  paystackSupported: false, phone: '+238', capital: 'Praia' },
];

export const AFRICA_REGIONS = {
  WEST:    'West Africa',
  EAST:    'East Africa',
  NORTH:   'North Africa',
  CENTRAL: 'Central Africa',
  SOUTH:   'Southern Africa',
  ISLANDS: 'Indian Ocean Islands',
};

export const ECOWAS_COUNTRIES = AFRICA_COUNTRIES.filter(c => c.ecowas);
export const PAYSTACK_SUPPORTED = AFRICA_COUNTRIES.filter(c => c.paystackSupported);

export function getCountryByCode(code) {
  return AFRICA_COUNTRIES.find(c => c.code === code.toUpperCase());
}

export function getCurrencySymbol(currencyCode) {
  const country = AFRICA_COUNTRIES.find(c => c.currency === currencyCode);
  return country ? country.symbol : currencyCode;
}
