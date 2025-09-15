const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { AIService } = require('./AIService');

class ProviderService {
  static db;

  static async initializeDatabase() {
    return new Promise((resolve, reject) => {
      const dbPath = path.join(__dirname, '../data/providers.db');
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening providers database:', err);
          reject(err);
        } else {
          console.log('Connected to providers SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  static async createTables() {
    return new Promise((resolve, reject) => {
      const createProvidersTable = `
        CREATE TABLE IF NOT EXISTS providers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          api_key TEXT NOT NULL,
          base_url TEXT NOT NULL,
          enabled BOOLEAN DEFAULT 1,
          model TEXT,
          max_tokens INTEGER DEFAULT 2000,
          temperature REAL DEFAULT 0.7,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;

      this.db.run(createProvidersTable, (err) => {
        if (err) {
          reject(err);
          return;
        }

        // Insert default providers if they don't exist
        this.insertDefaultProviders().then(resolve).catch(reject);
      });
    });
  }

  static async insertDefaultProviders() {
    return new Promise((resolve, reject) => {
      const defaultProviders = [
        {
          id: 'openai',
          name: 'OpenAI GPT-4',
          api_key: '',
          base_url: 'https://api.openai.com/v1',
          enabled: false,
          model: 'gpt-4',
          max_tokens: 2000,
          temperature: 0.7
        },
        {
          id: 'anthropic',
          name: 'Anthropic Claude',
          api_key: '',
          base_url: 'https://api.anthropic.com/v1',
          enabled: false,
          model: 'claude-3-sonnet-20240229',
          max_tokens: 2000,
          temperature: 0.7
        },
        {
          id: 'google',
          name: 'Google Gemini',
          api_key: '',
          base_url: 'https://generativelanguage.googleapis.com/v1beta',
          enabled: false,
          model: 'gemini-pro',
          max_tokens: 2000,
          temperature: 0.7
        },
        {
          id: 'cohere',
          name: 'Cohere Command',
          api_key: '',
          base_url: 'https://api.cohere.ai/v1',
          enabled: false,
          model: 'command',
          max_tokens: 2000,
          temperature: 0.7
        }
      ];

      const checkStmt = this.db.prepare('SELECT COUNT(*) as count FROM providers');
      checkStmt.get((err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (row.count === 0) {
          const insertStmt = this.db.prepare(`
            INSERT INTO providers (id, name, api_key, base_url, enabled, model, max_tokens, temperature)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `);

          defaultProviders.forEach(provider => {
            insertStmt.run([
              provider.id,
              provider.name,
              provider.api_key,
              provider.base_url,
              provider.enabled,
              provider.model,
              provider.max_tokens,
              provider.temperature
            ]);
          });

          insertStmt.finalize((err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        } else {
          resolve();
        }
      });
    });
  }

  static async getAllProviders() {
    return new Promise((resolve, reject) => {
      const query = 'SELECT * FROM providers ORDER BY name';
      
      this.db.all(query, [], (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows.map(row => ({
          id: row.id,
          name: row.name,
          apiKey: row.api_key,
          baseUrl: row.base_url,
          enabled: Boolean(row.enabled),
          model: row.model,
          maxTokens: row.max_tokens,
          temperature: row.temperature,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        })));
      });
    });
  }

  static async getProviderById(id) {
    return new Promise((resolve, reject) => {
      const query = 'SELECT * FROM providers WHERE id = ?';
      
      this.db.get(query, [id], (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (!row) {
          resolve(null);
          return;
        }

        resolve({
          id: row.id,
          name: row.name,
          apiKey: row.api_key,
          baseUrl: row.base_url,
          enabled: Boolean(row.enabled),
          model: row.model,
          maxTokens: row.max_tokens,
          temperature: row.temperature,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        });
      });
    });
  }

  static async createProvider(providerData) {
    return new Promise((resolve, reject) => {
      const id = providerData.id || uuidv4();
      const now = new Date().toISOString();

      this.db.run(
        `INSERT INTO providers (id, name, api_key, base_url, enabled, model, max_tokens, temperature, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          providerData.name,
          providerData.apiKey,
          providerData.baseUrl,
          providerData.enabled ? 1 : 0,
          providerData.model || null,
          providerData.maxTokens || 2000,
          providerData.temperature || 0.7,
          now,
          now
        ],
        function(err) {
          if (err) {
            reject(err);
            return;
          }

          resolve({
            id,
            name: providerData.name,
            apiKey: providerData.apiKey,
            baseUrl: providerData.baseUrl,
            enabled: providerData.enabled,
            model: providerData.model,
            maxTokens: providerData.maxTokens,
            temperature: providerData.temperature,
            createdAt: now,
            updatedAt: now
          });
        }
      );
    });
  }

  static async updateProvider(id, providerData) {
    return new Promise((resolve, reject) => {
      const now = new Date().toISOString();

      this.db.run(
        `UPDATE providers 
         SET name = ?, api_key = ?, base_url = ?, enabled = ?, model = ?, max_tokens = ?, temperature = ?, updated_at = ?
         WHERE id = ?`,
        [
          providerData.name,
          providerData.apiKey,
          providerData.baseUrl,
          providerData.enabled ? 1 : 0,
          providerData.model || null,
          providerData.maxTokens || 2000,
          providerData.temperature || 0.7,
          now,
          id
        ],
        function(err) {
          if (err) {
            reject(err);
            return;
          }

          if (this.changes === 0) {
            resolve(null);
            return;
          }

          resolve({
            id,
            name: providerData.name,
            apiKey: providerData.apiKey,
            baseUrl: providerData.baseUrl,
            enabled: providerData.enabled,
            model: providerData.model,
            maxTokens: providerData.maxTokens,
            temperature: providerData.temperature,
            updatedAt: now
          });
        }
      );
    });
  }

  static async deleteProvider(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM providers WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.changes > 0);
      });
    });
  }

  static async testProvider(provider) {
    try {
      const testMessage = {
        role: 'user',
        content: 'Hello, this is a test message.',
        timestamp: new Date()
      };

      const result = await AIService.sendMessage({
        messages: [testMessage],
        provider: provider.id,
        model: provider.model,
        temperature: provider.temperature,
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

  static async closeDatabase() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing providers database:', err);
          } else {
            console.log('Providers database connection closed');
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

// Initialize database on module load
ProviderService.initializeDatabase().catch(console.error);

module.exports = { ProviderService };
