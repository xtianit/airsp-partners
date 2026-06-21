import { query } from '../config/database.js';

export const getCountryIdByCode = async (code) => {
  if (!code) return null;
  const { rows } = await query('SELECT id FROM africa_countries WHERE code=$1', [code.toUpperCase()]);
  return rows[0]?.id || null;
};

export const getAllCountries = async () => {
  const { rows } = await query(
    'SELECT id, code, name, region, currency_code, currency_symbol, phone_code, ecowas, paystack_ready FROM africa_countries WHERE active=TRUE ORDER BY name',
  );
  return rows;
};

export const getCountriesByRegion = async () => {
  const { rows } = await query(
    `SELECT region, json_agg(json_build_object(
      'id',id,'code',code,'name',name,'currency_code',currency_code,
      'currency_symbol',currency_symbol,'phone_code',phone_code,
      'ecowas',ecowas,'paystack_ready',paystack_ready
    ) ORDER BY name) AS countries
    FROM africa_countries WHERE active=TRUE GROUP BY region ORDER BY region`,
  );
  return rows;
};
