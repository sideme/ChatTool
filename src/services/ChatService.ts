import axios from 'axios';
import { Message, AIProvider } from '../types';

export class ChatService {
  static async sendMessage(messages: Message[], provider: AIProvider): Promise<string> {
    try {
      switch (provider.id) {
        case 'openai':
          return await this.sendToOpenAI(messages, provider);
        case 'anthropic':
          return await this.sendToAnthropic(messages, provider);
        case 'google':
          return await this.sendToGoogle(messages, provider);
        default:
          throw new Error(`Unsupported provider: ${provider.id}`);
      }
    } catch (error) {
      console.error('ChatService error:', error);
      throw error;
    }
  }

  private static async sendToOpenAI(messages: Message[], provider: AIProvider): Promise<string> {
    const response = await axios.post(
      `${provider.baseUrl}/chat/completions`,
      {
        model: provider.model || 'gpt-4',
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        max_tokens: 2000,
        temperature: 0.7,
      },
      {
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data.choices[0].message.content;
  }

  private static async sendToAnthropic(messages: Message[], provider: AIProvider): Promise<string> {
    // Convert messages to Anthropic format
    const systemMessage = messages.find(msg => msg.role === 'system');
    const conversationMessages = messages.filter(msg => msg.role !== 'system');
    
    const anthropicMessages = conversationMessages.map(msg => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }));

    const response = await axios.post(
      `${provider.baseUrl}/messages`,
      {
        model: provider.model || 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        messages: anthropicMessages,
        ...(systemMessage && { system: systemMessage.content }),
      },
      {
        headers: {
          'x-api-key': provider.apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
        },
      }
    );

    return response.data.content[0].text;
  }

  private static async sendToGoogle(messages: Message[], provider: AIProvider): Promise<string> {
    // Convert messages to Google format
    const lastUserMessage = messages.filter(msg => msg.role === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found');
    }

    const response = await axios.post(
      `${provider.baseUrl}/models/${provider.model || 'gemini-pro'}:generateContent`,
      {
        contents: [{
          parts: [{
            text: lastUserMessage.content,
          }],
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        params: {
          key: provider.apiKey,
        },
      }
    );

    return response.data.candidates[0].content.parts[0].text;
  }
}
