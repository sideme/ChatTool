const axios = require('axios');

class AIService {
  static async sendMessage({ messages, provider, model, temperature, maxTokens }) {
    try {
      switch (provider) {
        case 'openai':
          return await this.sendToOpenAI(messages, model, temperature, maxTokens);
        case 'anthropic':
          return await this.sendToAnthropic(messages, model, temperature, maxTokens);
        case 'google':
          return await this.sendToGoogle(messages, model, temperature, maxTokens);
        case 'cohere':
          return await this.sendToCohere(messages, model, temperature, maxTokens);
        default:
          throw new Error(`Unsupported provider: ${provider}`);
      }
    } catch (error) {
      console.error('AIService error:', error);
      throw error;
    }
  }

  static async sendToOpenAI(messages, model = 'gpt-4', temperature = 0.7, maxTokens = 2000) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        max_tokens: maxTokens,
        temperature,
        stream: false,
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    return {
      content: response.data.choices[0].message.content,
      usage: response.data.usage,
      provider: 'OpenAI'
    };
  }

  static async sendToAnthropic(messages, model = 'claude-3-sonnet-20240229', temperature = 0.7, maxTokens = 2000) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('Anthropic API key not configured');
    }

    // Convert messages to Anthropic format
    const systemMessage = messages.find(msg => msg.role === 'system');
    const conversationMessages = messages.filter(msg => msg.role !== 'system');
    
    const anthropicMessages = conversationMessages.map(msg => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }));

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model,
        max_tokens: maxTokens,
        messages: anthropicMessages,
        temperature,
        ...(systemMessage && { system: systemMessage.content }),
      },
      {
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
        },
        timeout: 30000,
      }
    );

    return {
      content: response.data.content[0].text,
      usage: response.data.usage,
      provider: 'Anthropic'
    };
  }

  static async sendToGoogle(messages, model = 'gemini-pro', temperature = 0.7, maxTokens = 2000) {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error('Google API key not configured');
    }

    // Convert messages to Google format
    const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found');
    }

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        contents: [{
          parts: [{
            text: lastUserMessage.content,
          }],
        }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        params: {
          key: apiKey,
        },
        timeout: 30000,
      }
    );

    return {
      content: response.data.candidates[0].content.parts[0].text,
      usage: response.data.usageMetadata,
      provider: 'Google'
    };
  }

  static async sendToCohere(messages, model = 'command', temperature = 0.7, maxTokens = 2000) {
    const apiKey = process.env.COHERE_API_KEY;
    if (!apiKey) {
      throw new Error('Cohere API key not configured');
    }

    // Convert messages to Cohere format
    const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found');
    }

    const response = await axios.post(
      'https://api.cohere.ai/v1/generate',
      {
        model,
        prompt: lastUserMessage.content,
        max_tokens: maxTokens,
        temperature,
        stop_sequences: ['Human:', 'Assistant:'],
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    return {
      content: response.data.generations[0].text,
      usage: response.data.meta,
      provider: 'Cohere'
    };
  }

  static async getAvailableProviders() {
    return [
      {
        id: 'openai',
        name: 'OpenAI',
        models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        description: 'Advanced language models by OpenAI'
      },
      {
        id: 'anthropic',
        name: 'Anthropic',
        models: ['claude-3-sonnet-20240229', 'claude-3-haiku-20240307', 'claude-3-opus-20240229'],
        description: 'Claude AI models by Anthropic'
      },
      {
        id: 'google',
        name: 'Google',
        models: ['gemini-pro', 'gemini-pro-vision'],
        description: 'Gemini models by Google'
      },
      {
        id: 'cohere',
        name: 'Cohere',
        models: ['command', 'command-light'],
        description: 'Command models by Cohere'
      }
    ];
  }

  static async testProvider(provider, apiKey, model) {
    try {
      const testMessage = {
        role: 'user',
        content: 'Hello, this is a test message.',
        timestamp: new Date()
      };

      const result = await this.sendMessage({
        messages: [testMessage],
        provider,
        model,
        temperature: 0.1,
        maxTokens: 50
      });

      return {
        success: true,
        response: result.content,
        provider: result.provider
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = { AIService };
