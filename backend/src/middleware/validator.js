const { z } = require('zod');
const logger = require('../utils/logger');

/**
 * Zod validation schemas
 */
const schemas = {
  // User registration
  register: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    companyName: z.string().optional()
  }),

  // User login
  login: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required')
  }),

  // Policy upload metadata (optional fields)
  policyMetadata: z.object({
    policyName: z.string().optional(),
    description: z.string().optional()
  }).optional()
};

/**
 * Validate request body against schema
 */
const validate = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];
    
    if (!schema) {
      logger.error(`Validation schema '${schemaName}' not found`);
      return res.status(500).json({
        success: false,
        error: 'Internal validation error'
      });
    }

    try {
      logger.info(`Validating ${schemaName} with data:`, req.body);
      const validated = schema.parse(req.body);
      req.validatedData = validated;
      logger.info(`Validation passed for ${schemaName}`);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));

        logger.warn(`Validation failed for ${schemaName}:`, errors);

        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors
        });
      }

      logger.error('Validation error:', error);
      res.status(500).json({
        success: false,
        error: 'Validation error'
      });
    }
  };
};

module.exports = {
  validate,
  schemas
};