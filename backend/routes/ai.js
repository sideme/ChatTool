const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { AIService } = require('../services/AIService');

// Validation schemas
const chatSchema = Joi.object({
  messages: Joi.array().items(
    Joi.object({
      role: Joi.string().valid('user', 'assistant', 'system').required(),
      content: Joi.string().required(),
      timestamp: Joi.date().optional()
    })
  ).required(),
  provider: Joi.string().required(),
  model: Joi.string().optional(),
  temperature: Joi.number().min(0).max(2).optional(),
  maxTokens: Joi.number().min(1).max(4000).optional()
});

// POST /api/ai/chat
router.post('/chat', async (req, res) => {
  try {
    const { error, value } = chatSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const { messages, provider, model, temperature, maxTokens } = value;
    
    const response = await AIService.sendMessage({
      messages,
      provider,
      model,
      temperature: temperature || 0.7,
      maxTokens: maxTokens || 2000
    });

    res.json({
      success: true,
      response: response.content,
      usage: response.usage,
      provider: response.provider
    });

  } catch (error) {
    console.error('AI Chat error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Invalid request',
        message: error.message
      });
    }

    if (error.name === 'APIError') {
      return res.status(502).json({
        error: 'AI Service Error',
        message: error.message
      });
    }

    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process AI request'
    });
  }
});

// GET /api/ai/providers
router.get('/providers', async (req, res) => {
  try {
    const providers = await AIService.getAvailableProviders();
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

// POST /api/ai/test-provider
router.post('/test-provider', async (req, res) => {
  try {
    const { provider, apiKey, model } = req.body;
    
    if (!provider || !apiKey) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Provider and API key are required'
      });
    }

    const testResult = await AIService.testProvider(provider, apiKey, model);
    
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
