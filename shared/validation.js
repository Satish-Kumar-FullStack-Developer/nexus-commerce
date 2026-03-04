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

// Common validation schemas
export const schemas = {
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  uuid: Joi.string().uuid().required(),
  positiveNumber: Joi.number().positive().required(),
  url: Joi.string().uri().required(),
};
