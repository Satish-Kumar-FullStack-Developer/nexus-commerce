import Joi from 'joi';

// Validation middleware factory
export const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: messages,
      });
    }

    req.validatedData = value;
    next();
  };
};

// MongoDB ObjectId validator
const mongoObjectId = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  .required();

// Common validation schemas
export const schemas = {
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  uuid: Joi.string().uuid().required(),
  mongoId: mongoObjectId,
  positiveNumber: Joi.number().positive().required(),
  url: Joi.string().uri().required(),
};
