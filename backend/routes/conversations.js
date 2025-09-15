const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { ConversationService } = require('../services/ConversationService');

// Validation schemas
const conversationSchema = Joi.object({
  title: Joi.string().required(),
  messages: Joi.array().items(
    Joi.object({
      role: Joi.string().valid('user', 'assistant', 'system').required(),
      content: Joi.string().required(),
      timestamp: Joi.date().required()
    })
  ).required()
});

const messageSchema = Joi.object({
  role: Joi.string().valid('user', 'assistant', 'system').required(),
  content: Joi.string().required(),
  timestamp: Joi.date().required()
});

// GET /api/conversations
router.get('/', async (req, res) => {
  try {
    const conversations = await ConversationService.getAllConversations();
    res.json({
      success: true,
      conversations
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get conversations'
    });
  }
});

// GET /api/conversations/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const conversation = await ConversationService.getConversationById(id);
    
    if (!conversation) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get conversation'
    });
  }
});

// POST /api/conversations
router.post('/', async (req, res) => {
  try {
    const { error, value } = conversationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const conversation = await ConversationService.createConversation(value);
    
    res.status(201).json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create conversation'
    });
  }
});

// PUT /api/conversations/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = conversationSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const conversation = await ConversationService.updateConversation(id, value);
    
    if (!conversation) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error('Update conversation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update conversation'
    });
  }
});

// POST /api/conversations/:id/messages
router.post('/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = messageSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details[0].message
      });
    }

    const conversation = await ConversationService.addMessage(id, value);
    
    if (!conversation) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error('Add message error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to add message'
    });
  }
});

// DELETE /api/conversations/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const success = await ConversationService.deleteConversation(id);
    
    if (!success) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      message: 'Conversation deleted successfully'
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete conversation'
    });
  }
});

module.exports = router;
