import Joi from 'joi';

export const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map(d => d.message.replace(/"/g, ''));
    return res.status(422).json({ status: 'error', message: 'Validation failed.', errors: details });
  }
  req[target] = value;
  next();
};

// ── Shared schemas ────────────────────────────────────────────────
const password = Joi.string().min(8).max(128).required()
  .messages({ 'string.min': 'Password must be at least 8 characters.' });

const email = Joi.string().email().lowercase().trim().required();
const phone = Joi.string().pattern(/^\+?[0-9]{7,20}$/).required()
  .messages({ 'string.pattern.base': 'Invalid phone number format.' });

// ── Auth schemas ──────────────────────────────────────────────────
export const registerMemberSchema = Joi.object({
  reg_type:       Joi.string().valid('individual', 'merger').required(),
  firstname:      Joi.string().min(2).max(100).required(),
  lastname:       Joi.string().min(2).max(100).required(),
  email,
  phone,
  password,
  confirm_password: Joi.string().valid(Joi.ref('password')).required()
    .messages({ 'any.only': 'Passwords do not match.' }),
  sex:            Joi.string().valid('male','female','other','prefer_not_to_say').optional(),
  dob:            Joi.date().max('now').optional(),
  marital:        Joi.string().valid('single','married','divorced','widowed').optional(),
  occupation:     Joi.string().max(150).optional(),
  nin:            Joi.string().max(20).optional(),
  country_code:   Joi.string().length(2).uppercase().required(),
  state:          Joi.string().max(100).optional(),
  address:        Joi.string().max(300).optional(),
  nok_name:       Joi.string().max(150).optional(),
  nok_phone:      Joi.string().max(25).optional(),
  agent_id:       Joi.string().max(100).optional().allow(''),
  merger_members: Joi.when('reg_type', {
    is: 'merger',
    then: Joi.array().items(Joi.object({
      firstname: Joi.string().required(),
      lastname:  Joi.string().required(),
      email:     Joi.string().email().required(),
      phone:     Joi.string().required(),
      sex:       Joi.string().optional(),
      dob:       Joi.date().optional(),
    })).min(2).max(5).required(),
    otherwise: Joi.forbidden(),
  }),
});

export const registerAgentSchema = Joi.object({
  agent_id:     Joi.string().alphanum().min(4).max(50).required(),
  agency_name:  Joi.string().min(2).max(200).required(),
  email,
  phone:        phone.optional(),
  password,
  confirm_password: Joi.string().valid(Joi.ref('password')).required()
    .messages({ 'any.only': 'Passwords do not match.' }),
  country_code: Joi.string().length(2).uppercase().required(),
  referred_by:  Joi.string().max(100).optional(),
});

export const loginSchema = Joi.object({
  email,
  password: Joi.string().required(),
});

export const verifyEmailSchema = Joi.object({
  email,
  code: Joi.string().length(6).required(),
});

export const forgotPasswordSchema = Joi.object({ email });

export const resetPasswordSchema = Joi.object({
  token:            Joi.string().required(),
  password,
  confirm_password: Joi.string().valid(Joi.ref('password')).required()
    .messages({ 'any.only': 'Passwords do not match.' }),
});

// ── Factory schemas ───────────────────────────────────────────────
export const createFactorySchema = Joi.object({
  factory_name:    Joi.string().min(3).max(250).required(),
  description:     Joi.string().max(2000).optional(),
  country_code:    Joi.string().length(2).uppercase().required(),
  state:           Joi.string().max(100).optional(),
  address:         Joi.string().max(300).optional(),
  latitude:        Joi.number().min(-90).max(90).optional(),
  longitude:       Joi.number().min(-180).max(180).optional(),
  industry_id:     Joi.number().integer().optional(),
  sector_id:       Joi.number().integer().optional(),
  factory_size:    Joi.string().valid('small','medium','large','mega').optional(),
  investment_goal: Joi.number().positive().required(),
  unit_price:      Joi.number().positive().required(),
  currency:        Joi.string().length(3).uppercase().optional(),
  total_slots:     Joi.number().integer().positive().required(),
});

export const paymentInitSchema = Joi.object({
  factory_id: Joi.number().integer().required(),
  slots:      Joi.number().integer().min(1).required(),
  currency:   Joi.string().length(3).uppercase().optional(),
  splits: Joi.array().items(
    Joi.object({
      member_id: Joi.string().guid({ version: ['uuidv4'] }).required()
        .messages({ 'string.guid': 'Each member ID must be a valid UUID.' }),
      ratio_percentage: Joi.number().min(0.0001).max(1.0).required()
        .messages({ 'number.min': 'Ratio percentage cannot be zero or negative.' }),
      split_amount: Joi.number().positive().required()
        .messages({ 'number.positive': 'Split payment amount must be greater than zero.' })
    })
  ).min(1).optional()
});