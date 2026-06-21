-- ================================================================
--  AIRSP PARTNERS — Pan-African Investment Platform
--  PostgreSQL Schema v2.0
--  Full Africa support: 54 countries, multi-currency, multi-portal
-- ================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ----------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_status    AS ENUM ('pending', 'approved', 'suspended', 'banned');
  CREATE TYPE user_role      AS ENUM ('member', 'agent', 'manager', 'super_admin');
  CREATE TYPE mfa_method     AS ENUM ('email', 'totp', 'sms');
  CREATE TYPE payment_status AS ENUM ('pending', 'approved', 'failed', 'refunded');
  CREATE TYPE inv_status     AS ENUM ('inactive', 'active', 'paused', 'closed');
  CREATE TYPE factory_status AS ENUM ('draft', 'active', 'paused', 'closed');
  CREATE TYPE gender         AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
  CREATE TYPE marital_status AS ENUM ('single', 'married', 'divorced', 'widowed');
  CREATE TYPE reg_type       AS ENUM ('individual', 'merger');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ================================================================
-- REFERENCE TABLES
-- ================================================================

-- ----------------------------------------------------------------
-- africa_countries  – all 54 African nations
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS africa_countries (
  id              SERIAL        PRIMARY KEY,
  code            CHAR(2)       NOT NULL UNIQUE,   -- ISO 3166-1 alpha-2
  name            VARCHAR(100)  NOT NULL,
  region          VARCHAR(50)   NOT NULL,          -- West / East / North / Central / Southern / Islands
  currency_code   CHAR(3)       NOT NULL,          -- ISO 4217
  currency_symbol VARCHAR(10)   NOT NULL,
  phone_code      VARCHAR(6)    NOT NULL,
  capital         VARCHAR(100),
  ecowas          BOOLEAN       NOT NULL DEFAULT FALSE,
  paystack_ready  BOOLEAN       NOT NULL DEFAULT FALSE,
  active          BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- exchange_rates  – daily FX snapshot (NGN base)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exchange_rates (
  id              SERIAL        PRIMARY KEY,
  base_currency   CHAR(3)       NOT NULL DEFAULT 'NGN',
  target_currency CHAR(3)       NOT NULL,
  rate            NUMERIC(20,8) NOT NULL,
  source          VARCHAR(50)   NOT NULL DEFAULT 'manual',
  effective_date  DATE          NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (base_currency, target_currency, effective_date)
);

-- ----------------------------------------------------------------
-- sectors / industries
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sectors (
  id          SERIAL       PRIMARY KEY,
  name        VARCHAR(150) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS industries (
  id          SERIAL       PRIMARY KEY,
  sector_id   INT          REFERENCES sectors(id) ON DELETE SET NULL,
  name        VARCHAR(150) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- states / LGAs  (Nigeria-first, extensible)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS states (
  id          SERIAL      PRIMARY KEY,
  country_id  INT         REFERENCES africa_countries(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (country_id, name)
);

CREATE TABLE IF NOT EXISTS lgas (
  id         SERIAL      PRIMARY KEY,
  state_id   INT         REFERENCES states(id) ON DELETE CASCADE,
  name       VARCHAR(150) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================================
-- IDENTITY & AUTH
-- ================================================================

-- ----------------------------------------------------------------
-- members  – investor accounts
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS members (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code VARCHAR(120)  NOT NULL UNIQUE,
  reg_type         reg_type      NOT NULL DEFAULT 'individual',
  merger_group_id  VARCHAR(120),

  -- personal
  firstname        VARCHAR(100)  NOT NULL,
  lastname         VARCHAR(100)  NOT NULL,
  email            VARCHAR(150)  NOT NULL UNIQUE,
  phone            VARCHAR(25)   NOT NULL UNIQUE,
  psw_hash         VARCHAR(255)  NOT NULL,
  sex              gender,
  dob              DATE,
  marital          marital_status,
  occupation       VARCHAR(150),
  nin_encrypted    TEXT,          -- AES-256 encrypted

  -- location
  country_id       INT           REFERENCES africa_countries(id),
  state_id         INT           REFERENCES states(id),
  lga_id           INT           REFERENCES lgas(id),
  address          TEXT,

  -- next-of-kin
  nok_name         VARCHAR(150),
  nok_phone        VARCHAR(25),
  nok_relationship VARCHAR(80),

  -- account meta
  status           user_status   NOT NULL DEFAULT 'pending',
  role             user_role     NOT NULL DEFAULT 'member',
  email_verified   BOOLEAN       NOT NULL DEFAULT FALSE,
  agent_id         VARCHAR(100),  -- referring agent

  -- MFA
  mfa_enabled      BOOLEAN       NOT NULL DEFAULT FALSE,
  mfa_method       mfa_method    NOT NULL DEFAULT 'email',
  mfa_secret       TEXT,

  -- profile
  avatar_url       TEXT,
  preferred_currency CHAR(3)     DEFAULT 'NGN',

  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_email      ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_phone      ON members(phone);
CREATE INDEX IF NOT EXISTS idx_members_agent_id   ON members(agent_id);
CREATE INDEX IF NOT EXISTS idx_members_country_id ON members(country_id);
CREATE INDEX IF NOT EXISTS idx_members_status     ON members(status);

-- ----------------------------------------------------------------
-- agents
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS agents (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id         VARCHAR(100)  NOT NULL UNIQUE,
  transaction_code VARCHAR(120)  NOT NULL,
  agency_name      VARCHAR(200)  NOT NULL,
  email            VARCHAR(150)  NOT NULL UNIQUE,
  phone            VARCHAR(25),
  psw_hash         VARCHAR(255)  NOT NULL,

  -- location
  country_id       INT           REFERENCES africa_countries(id),
  state_id         INT           REFERENCES states(id),
  address          TEXT,

  -- account
  status           user_status   NOT NULL DEFAULT 'pending',
  level            VARCHAR(50)   NOT NULL DEFAULT 'standard',
  commission_total NUMERIC(18,2) NOT NULL DEFAULT 0,
  email_verified   BOOLEAN       NOT NULL DEFAULT FALSE,

  -- MFA
  mfa_enabled      BOOLEAN       NOT NULL DEFAULT FALSE,
  mfa_method       mfa_method    NOT NULL DEFAULT 'email',
  mfa_secret       TEXT,

  avatar_url       TEXT,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agents_email    ON agents(email);
CREATE INDEX IF NOT EXISTS idx_agents_agent_id ON agents(agent_id);
CREATE INDEX IF NOT EXISTS idx_agents_status   ON agents(status);

-- ----------------------------------------------------------------
-- managers  – back-office staff
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS managers (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  username    VARCHAR(100) NOT NULL UNIQUE,
  email       VARCHAR(150) NOT NULL UNIQUE,
  psw_hash    VARCHAR(255) NOT NULL,
  firstname   VARCHAR(100),
  lastname    VARCHAR(100),
  role        user_role    NOT NULL DEFAULT 'manager',
  status      user_status  NOT NULL DEFAULT 'approved',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- agent_referrals
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS agent_referrals (
  id              SERIAL      PRIMARY KEY,
  referred_agent  VARCHAR(100) NOT NULL,
  referred_by     VARCHAR(100) NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aref_referred_by ON agent_referrals(referred_by);

-- ================================================================
-- VERIFICATION & SESSIONS
-- ================================================================

-- ----------------------------------------------------------------
-- verification_codes  – email/phone OTP at registration & login
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS verification_codes (
  id               SERIAL       PRIMARY KEY,
  owner_ref        VARCHAR(150) NOT NULL,  -- email or phone
  role             user_role    NOT NULL DEFAULT 'member',
  code             VARCHAR(20),
  token            VARCHAR(255),
  purpose          VARCHAR(50)  NOT NULL DEFAULT 'email_verify',
  expires_at       TIMESTAMPTZ  NOT NULL DEFAULT (NOW() + INTERVAL '15 minutes'),
  used             BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vc_owner_ref ON verification_codes(owner_ref);

-- ----------------------------------------------------------------
-- otp_codes  – MFA one-time passwords
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS otp_codes (
  id         SERIAL       PRIMARY KEY,
  email      VARCHAR(150) NOT NULL,
  otp_code   VARCHAR(10)  NOT NULL,
  expires_at TIMESTAMPTZ  NOT NULL,
  used       BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);

-- ----------------------------------------------------------------
-- refresh_tokens
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         SERIAL       PRIMARY KEY,
  owner_id   UUID         NOT NULL,
  role       user_role    NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  device_info TEXT,
  expires_at TIMESTAMPTZ  NOT NULL,
  revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rt_owner_id ON refresh_tokens(owner_id);

-- ================================================================
-- FACTORIES (Investment Projects)
-- ================================================================

CREATE TABLE IF NOT EXISTS factories (
  id               SERIAL          PRIMARY KEY,
  factory_name     VARCHAR(250)    NOT NULL,
  slug             VARCHAR(280)    UNIQUE,
  owner_name       VARCHAR(250),
  description      TEXT,

  -- location
  country_id       INT             REFERENCES africa_countries(id),
  state_id         INT             REFERENCES states(id),
  lga_id           INT             REFERENCES lgas(id),
  address          TEXT,
  latitude         NUMERIC(10,7),
  longitude        NUMERIC(10,7),

  -- classification
  industry_id      INT             REFERENCES industries(id),
  sector_id        INT             REFERENCES sectors(id),
  factory_size     VARCHAR(50),

  -- financials
  investment_goal  NUMERIC(20,2)   NOT NULL DEFAULT 0,
  investment_amount NUMERIC(20,2)  NOT NULL DEFAULT 0,
  unit_price       NUMERIC(12,2)   NOT NULL DEFAULT 5000,
  currency         CHAR(3)         NOT NULL DEFAULT 'NGN',

  -- slot management
  total_slots      INT             NOT NULL DEFAULT 0,
  available_slots  INT             NOT NULL DEFAULT 0,

  -- meta
  status           factory_status  NOT NULL DEFAULT 'draft',
  featured         BOOLEAN         NOT NULL DEFAULT FALSE,
  thumbnail_url    TEXT,
  date_created     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_factories_status     ON factories(status);
CREATE INDEX IF NOT EXISTS idx_factories_country_id ON factories(country_id);
CREATE INDEX IF NOT EXISTS idx_factories_sector_id  ON factories(sector_id);

-- ================================================================
-- INVESTMENTS
-- ================================================================

-- ----------------------------------------------------------------
-- investments  – member investment accounts
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investments (
  id               SERIAL          PRIMARY KEY,
  member_id        UUID            NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  factory_id       INT             REFERENCES factories(id) ON DELETE SET NULL,
  transaction_code VARCHAR(120)    NOT NULL UNIQUE,
  acc_number       BIGINT          UNIQUE,

  units            NUMERIC(15,4)   NOT NULL DEFAULT 0,
  balance          NUMERIC(20,2)   NOT NULL DEFAULT 0,
  currency         CHAR(3)         NOT NULL DEFAULT 'NGN',

  status           inv_status      NOT NULL DEFAULT 'inactive',
  subscription     VARCHAR(50)     NOT NULL DEFAULT 'inactive',

  created_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inv_member_id   ON investments(member_id);
CREATE INDEX IF NOT EXISTS idx_inv_factory_id  ON investments(factory_id);
CREATE INDEX IF NOT EXISTS idx_inv_status      ON investments(status);

-- ----------------------------------------------------------------
-- factory_members  – factory ↔ investor junction
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS factory_members (
  id            SERIAL      PRIMARY KEY,
  factory_id    INT         NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
  member_id     UUID        NOT NULL REFERENCES members(id)   ON DELETE CASCADE,
  investment_id INT         REFERENCES investments(id),
  status        VARCHAR(50) NOT NULL DEFAULT 'active',
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (factory_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_fm_factory_id ON factory_members(factory_id);
CREATE INDEX IF NOT EXISTS idx_fm_member_id  ON factory_members(member_id);

-- ================================================================
-- PAYMENTS
-- ================================================================

CREATE TABLE IF NOT EXISTS payments (
  id               SERIAL          PRIMARY KEY,
  member_id        UUID            NOT NULL REFERENCES members(id),
  factory_id       INT             REFERENCES factories(id),
  investment_id    INT             REFERENCES investments(id),
  transaction_code VARCHAR(120)    NOT NULL UNIQUE,
  reference        VARCHAR(200)    UNIQUE,            -- Paystack/gateway ref
  provider         VARCHAR(50)     NOT NULL DEFAULT 'paystack',

  amount           NUMERIC(20,2)   NOT NULL,
  currency         CHAR(3)         NOT NULL DEFAULT 'NGN',
  amount_ngn       NUMERIC(20,2),                     -- normalised for reporting
  fx_rate          NUMERIC(20,8)   DEFAULT 1,

  slots            INT             NOT NULL DEFAULT 0,
  status           payment_status  NOT NULL DEFAULT 'pending',
  payment_date     DATE,
  gateway_response JSONB,

  created_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_member_id   ON payments(member_id);
CREATE INDEX IF NOT EXISTS idx_payments_status      ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_factory_id  ON payments(factory_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference   ON payments(reference);

-- ================================================================
-- FINANCIALS — Platform & Agent
-- ================================================================

-- ----------------------------------------------------------------
-- airsp_account  – 8% platform fee ledger per factory per day
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS airsp_account (
  id          SERIAL          PRIMARY KEY,
  factory_id  INT             NOT NULL REFERENCES factories(id),
  amount      NUMERIC(20,2)   NOT NULL DEFAULT 0,
  currency    CHAR(3)         NOT NULL DEFAULT 'NGN',
  ledger_date DATE            NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  UNIQUE (factory_id, ledger_date)
);

-- ----------------------------------------------------------------
-- agent_commissions  – 2% agent cut per agent per day
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS agent_commissions (
  id           SERIAL          PRIMARY KEY,
  agent_id     VARCHAR(100)    NOT NULL,
  member_id    UUID            REFERENCES members(id),
  factory_id   INT             REFERENCES factories(id),
  amount       NUMERIC(20,2)   NOT NULL DEFAULT 0,
  currency     CHAR(3)         NOT NULL DEFAULT 'NGN',
  ledger_date  DATE            NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  UNIQUE (agent_id, factory_id, ledger_date)
);

CREATE INDEX IF NOT EXISTS idx_ac_agent_id ON agent_commissions(agent_id);

-- ================================================================
-- SLOTS MANAGEMENT
-- ================================================================

CREATE TABLE IF NOT EXISTS slot_config (
  id          SERIAL      PRIMARY KEY,
  factory_id  INT         REFERENCES factories(id),  -- NULL = global
  slots       INT         NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Global slot config seed
INSERT INTO slot_config (id, slots) VALUES (1, 0)
  ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS slot_history (
  id          SERIAL      PRIMARY KEY,
  factory_id  INT         REFERENCES factories(id),
  old_slots   INT,
  new_slots   INT         NOT NULL,
  changed_by  UUID,
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================================
-- NOTIFICATIONS
-- ================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    UUID         NOT NULL,
  owner_role  user_role    NOT NULL,
  title       VARCHAR(200) NOT NULL,
  message     TEXT         NOT NULL,
  type        VARCHAR(50)  NOT NULL DEFAULT 'info',
  read        BOOLEAN      NOT NULL DEFAULT FALSE,
  action_url  TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notif_owner_id ON notifications(owner_id);
CREATE INDEX IF NOT EXISTS idx_notif_read     ON notifications(read);

-- ================================================================
-- AUDIT LOG
-- ================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGSERIAL    PRIMARY KEY,
  actor_id    UUID,
  actor_role  user_role,
  action      VARCHAR(100) NOT NULL,
  entity      VARCHAR(100),
  entity_id   TEXT,
  old_data    JSONB,
  new_data    JSONB,
  ip_address  INET,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor_id  ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity    ON audit_logs(entity);
CREATE INDEX IF NOT EXISTS idx_audit_created   ON audit_logs(created_at);

-- ================================================================
-- TRIGGERS — updated_at auto-maintenance
-- ================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ 
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['members','agents','managers','factories','investments','payments'] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %s
       FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      tbl, tbl
    );
  END LOOP;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ================================================================
-- INITIAL SEED DATA
-- ================================================================

-- Africa countries (54)
INSERT INTO africa_countries (code,name,region,currency_code,currency_symbol,phone_code,capital,ecowas,paystack_ready) VALUES
('NG','Nigeria',          'West Africa',          'NGN','₦',   '+234','Abuja',          TRUE, TRUE),
('GH','Ghana',            'West Africa',          'GHS','GH₵', '+233','Accra',          TRUE, TRUE),
('KE','Kenya',            'East Africa',          'KES','KSh', '+254','Nairobi',         FALSE,TRUE),
('ZA','South Africa',     'Southern Africa',      'ZAR','R',   '+27', 'Pretoria',        FALSE,TRUE),
('EG','Egypt',            'North Africa',         'EGP','E£',  '+20', 'Cairo',           FALSE,TRUE),
('SN','Senegal',          'West Africa',          'XOF','CFA', '+221','Dakar',           TRUE, FALSE),
('CI',"Côte d''Ivoire",   'West Africa',          'XOF','CFA', '+225','Yamoussoukro',   TRUE, FALSE),
('ET','Ethiopia',         'East Africa',          'ETB','Br',  '+251','Addis Ababa',     FALSE,FALSE),
('TZ','Tanzania',         'East Africa',          'TZS','TSh', '+255','Dodoma',          FALSE,FALSE),
('UG','Uganda',           'East Africa',          'UGX','USh', '+256','Kampala',         FALSE,FALSE),
('RW','Rwanda',           'East Africa',          'RWF','Fr',  '+250','Kigali',          FALSE,FALSE),
('MA','Morocco',          'North Africa',         'MAD','MAD', '+212','Rabat',           FALSE,FALSE),
('TN','Tunisia',          'North Africa',         'TND','DT',  '+216','Tunis',           FALSE,FALSE),
('DZ','Algeria',          'North Africa',         'DZD','DA',  '+213','Algiers',         FALSE,FALSE),
('CM','Cameroon',         'Central Africa',       'XAF','CFA', '+237','Yaoundé',         FALSE,FALSE),
('CD','DR Congo',         'Central Africa',       'CDF','FC',  '+243','Kinshasa',        FALSE,FALSE),
('AO','Angola',           'Southern Africa',      'AOA','Kz',  '+244','Luanda',          FALSE,FALSE),
('ZM','Zambia',           'Southern Africa',      'ZMW','ZK',  '+260','Lusaka',          FALSE,FALSE),
('ZW','Zimbabwe',         'Southern Africa',      'ZWL','Z$',  '+263','Harare',          FALSE,FALSE),
('MZ','Mozambique',       'Southern Africa',      'MZN','MT',  '+258','Maputo',          FALSE,FALSE),
('BJ','Benin',            'West Africa',          'XOF','CFA', '+229','Porto-Novo',      TRUE, FALSE),
('BF','Burkina Faso',     'West Africa',          'XOF','CFA', '+226','Ouagadougou',     TRUE, FALSE),
('ML','Mali',             'West Africa',          'XOF','CFA', '+223','Bamako',          TRUE, FALSE),
('NE','Niger',            'West Africa',          'XOF','CFA', '+227','Niamey',          TRUE, FALSE),
('TG','Togo',             'West Africa',          'XOF','CFA', '+228','Lomé',            TRUE, FALSE),
('SL','Sierra Leone',     'West Africa',          'SLL','Le',  '+232','Freetown',        TRUE, FALSE),
('LR','Liberia',          'West Africa',          'LRD','L$',  '+231','Monrovia',        TRUE, FALSE),
('GN','Guinea',           'West Africa',          'GNF','FG',  '+224','Conakry',         TRUE, FALSE),
('GM','Gambia',           'West Africa',          'GMD','D',   '+220','Banjul',          TRUE, FALSE),
('GW','Guinea-Bissau',    'West Africa',          'XOF','CFA', '+245','Bissau',          TRUE, FALSE),
('CV','Cape Verde',       'West Africa',          'CVE','$',   '+238','Praia',           TRUE, FALSE),
('MR','Mauritania',       'West Africa',          'MRU','UM',  '+222','Nouakchott',      TRUE, FALSE),
('SD','Sudan',            'North Africa',         'SDG','ج.س', '+249','Khartoum',        FALSE,FALSE),
('LY','Libya',            'North Africa',         'LYD','LD',  '+218','Tripoli',         FALSE,FALSE),
('SS','South Sudan',      'East Africa',          'SSP','£',   '+211','Juba',            FALSE,FALSE),
('SO','Somalia',          'East Africa',          'SOS','Sh',  '+252','Mogadishu',       FALSE,FALSE),
('ER','Eritrea',          'East Africa',          'ERN','Nfk', '+291','Asmara',          FALSE,FALSE),
('DJ','Djibouti',         'East Africa',          'DJF','Fr',  '+253','Djibouti',        FALSE,FALSE),
('BI','Burundi',          'East Africa',          'BIF','Fr',  '+257','Gitega',          FALSE,FALSE),
('GA','Gabon',            'Central Africa',       'XAF','CFA', '+241','Libreville',      FALSE,FALSE),
('CG','Republic of Congo','Central Africa',       'XAF','CFA', '+242','Brazzaville',     FALSE,FALSE),
('GQ','Equatorial Guinea','Central Africa',       'XAF','CFA', '+240','Malabo',          FALSE,FALSE),
('CF','Central African Republic','Central Africa','XAF','CFA', '+236','Bangui',          FALSE,FALSE),
('TD','Chad',             'Central Africa',       'XAF','CFA', '+235','N''Djamena',      FALSE,FALSE),
('ST','São Tomé & Príncipe','Central Africa',     'STN','Db',  '+239','São Tomé',        FALSE,FALSE),
('MW','Malawi',           'Southern Africa',      'MWK','MK',  '+265','Lilongwe',        FALSE,FALSE),
('BW','Botswana',         'Southern Africa',      'BWP','P',   '+267','Gaborone',        FALSE,FALSE),
('NA','Namibia',          'Southern Africa',      'NAD','N$',  '+264','Windhoek',        FALSE,FALSE),
('SZ','Eswatini',         'Southern Africa',      'SZL','E',   '+268','Mbabane',         FALSE,FALSE),
('LS','Lesotho',          'Southern Africa',      'LSL','M',   '+266','Maseru',          FALSE,FALSE),
('MG','Madagascar',       'Indian Ocean Islands', 'MGA','Ar',  '+261','Antananarivo',    FALSE,FALSE),
('MU','Mauritius',        'Indian Ocean Islands', 'MUR','Rs',  '+230','Port Louis',      FALSE,FALSE),
('SC','Seychelles',       'Indian Ocean Islands', 'SCR','₨',   '+248','Victoria',        FALSE,FALSE),
('KM','Comoros',          'Indian Ocean Islands', 'KMF','Fr',  '+269','Moroni',          FALSE,FALSE)
ON CONFLICT (code) DO NOTHING;

-- Default sectors
INSERT INTO sectors (name) VALUES
  ('Agriculture & Agro-Processing'),
  ('Manufacturing & Industrial'),
  ('Technology & ICT'),
  ('Energy & Power'),
  ('Construction & Real Estate'),
  ('Healthcare & Pharmaceuticals'),
  ('Transportation & Logistics'),
  ('Financial Services'),
  ('Mining & Minerals'),
  ('Textile & Garment')
ON CONFLICT (name) DO NOTHING;
