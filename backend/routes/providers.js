const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { ProviderService } = require('../services/ProviderService');

// Validation schemas
const providerSchema = Joi.object({
  id: Joi.string().required(),
  name: Joi.string().required(),
  apiKey: Joi.string().required(),
  baseUrl: Joi.string().uri().required(),
  enabled: Joi.boolean().default(true),
  model: Joi.string().optional(),
  maxTokens: Joi.number().min(1).max(4000).optional(),
  temperature: Joi.number().min(0).max(2).optional()
});

// GET /api/providers
router.get('/', async (req, res) => {
  try {
    const providers = await ProviderService.getAllProviders();
    res.json({
      success: true,
      providers
    });
  } catch (error) {
    console.error('Get providers error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get providers'
    });
  }
});

// GET /api/providers/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const provider = await ProviderService.getProviderById(id);
    
    if (!provider) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Provider not found'
      });
    }

    res.json({
      success: true,
      provider
    });
  } catch (error) {
    console.error('Get provider error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get provider'
    });
  }
});

// POST /api/providers
router.post('/', async (req, res) => {
  try {
    const { error, value } = providerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const provider = await ProviderService.createProvider(value);
    
    res.status(201).json({
      success: true,
      provider
    });
  } catch (error) {
    console.error('Create provider error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create provider'
    });
  }
});

// PUT /api/providers/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = providerSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const provider = await ProviderService.updateProvider(id, value);
    
    if (!provider) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Provider not found'
      });
    }

    res.json({
      success: true,
      provider
    });
  } catch (error) {
    console.error('Update provider error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update provider'
    });
  }
});

// DELETE /api/providers/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const success = await ProviderService.deleteProvider(id);
    
    if (!success) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Provider not found'
      });
    }

    res.json({
      success: true,
      message: 'Provider deleted successfully'
    });
  } catch (error) {
    console.error('Delete provider error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete provider'
    });
  }
});

// POST /api/providers/:id/test
router.post('/:id/test', async (req, res) => {
  try {
    const { id } = req.params;
    const provider = await ProviderService.getProviderById(id);
    
    if (!provider) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Provider not found'
      });
    }

    const testResult = await ProviderService.testProvider(provider);
    
    res.json({
      success: true,
      result: testResult
    });
  } catch (error) {
    console.error('Test provider error:', error);
    res.status(400).json({
      error: 'Provider test failed',
      message: error.message
    });
  }
});

module.exports = router;
