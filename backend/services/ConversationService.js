const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class ConversationService {
  static db;

  static async initializeDatabase() {
    return new Promise((resolve, reject) => {
      const dbPath = path.join(__dirname, '../data/conversations.db');
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  static async createTables() {
    return new Promise((resolve, reject) => {
      const createConversationsTable = `
        CREATE TABLE IF NOT EXISTS conversations (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;

      const createMessagesTable = `
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          conversation_id TEXT NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          timestamp DATETIME NOT NULL,
          provider TEXT,
          FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE
        )
      `;

      this.db.run(createConversationsTable, (err) => {
        if (err) {
          reject(err);
          return;
        }

        this.db.run(createMessagesTable, (err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    });
  }

  static async getAllConversations() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT c.*, 
               COUNT(m.id) as message_count,
               MAX(m.timestamp) as last_message_time
        FROM conversations c
        LEFT JOIN messages m ON c.id = m.conversation_id
        GROUP BY c.id
        ORDER BY c.updated_at DESC
      `;

      this.db.all(query, [], (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows.map(row => ({
          id: row.id,
          title: row.title,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          messageCount: row.message_count,
          lastMessageTime: row.last_message_time
        })));
      });
    });
  }

  static async getConversationById(id) {
    return new Promise((resolve, reject) => {
      const conversationQuery = 'SELECT * FROM conversations WHERE id = ?';
      
      this.db.get(conversationQuery, [id], (err, conversation) => {
        if (err) {
          reject(err);
          return;
        }

        if (!conversation) {
          resolve(null);
          return;
        }

        const messagesQuery = `
          SELECT * FROM messages 
          WHERE conversation_id = ? 
          ORDER BY timestamp ASC
        `;

        this.db.all(messagesQuery, [id], (err, messages) => {
          if (err) {
            reject(err);
            return;
          }

          resolve({
            id: conversation.id,
            title: conversation.title,
            createdAt: conversation.created_at,
            updatedAt: conversation.updated_at,
            messages: messages.map(msg => ({
              id: msg.id,
              role: msg.role,
              content: msg.content,
              timestamp: new Date(msg.timestamp),
              provider: msg.provider
            }))
          });
        });
      });
    });
  }

  static async createConversation({ title, messages }) {
    return new Promise((resolve, reject) => {
      const conversationId = uuidv4();
      const now = new Date().toISOString();

      this.db.serialize(() => {
        this.db.run(
          'INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
          [conversationId, title, now, now],
          function(err) {
            if (err) {
              reject(err);
              return;
            }

            // Insert messages
            const messageStmt = this.db.prepare(`
              INSERT INTO messages (id, conversation_id, role, content, timestamp, provider)
              VALUES (?, ?, ?, ?, ?, ?)
            `);

            messages.forEach((message, index) => {
              const messageId = uuidv4();
              messageStmt.run([
                messageId,
                conversationId,
                message.role,
                message.content,
                message.timestamp.toISOString(),
                message.provider || null
              ]);
            });

            messageStmt.finalize((err) => {
              if (err) {
                reject(err);
                return;
              }

              resolve({
                id: conversationId,
                title,
                createdAt: now,
                updatedAt: now,
                messages
              });
            });
          }
        );
      });
    });
  }

  static async updateConversation(id, { title, messages }) {
    return new Promise((resolve, reject) => {
      const now = new Date().toISOString();

      this.db.serialize(() => {
        // Update conversation
        this.db.run(
          'UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?',
          [title, now, id],
          function(err) {
            if (err) {
              reject(err);
              return;
            }

            if (this.changes === 0) {
              resolve(null);
              return;
            }

            // Delete existing messages
            this.db.run('DELETE FROM messages WHERE conversation_id = ?', [id], (err) => {
              if (err) {
                reject(err);
                return;
              }

              // Insert new messages
              const messageStmt = this.db.prepare(`
                INSERT INTO messages (id, conversation_id, role, content, timestamp, provider)
                VALUES (?, ?, ?, ?, ?, ?)
              `);

              messages.forEach((message) => {
                const messageId = uuidv4();
                messageStmt.run([
                  messageId,
                  id,
                  message.role,
                  message.content,
                  message.timestamp.toISOString(),
                  message.provider || null
                ]);
              });

              messageStmt.finalize((err) => {
                if (err) {
                  reject(err);
                  return;
                }

                resolve({
                  id,
                  title,
                  createdAt: null, // Will be fetched from DB
                  updatedAt: now,
                  messages
                });
              });
            });
          }
        );
      });
    });
  }

  static async addMessage(conversationId, message) {
    return new Promise((resolve, reject) => {
      const messageId = uuidv4();
      const now = new Date().toISOString();

      this.db.serialize(() => {
        // Add message
        this.db.run(
          'INSERT INTO messages (id, conversation_id, role, content, timestamp, provider) VALUES (?, ?, ?, ?, ?, ?)',
          [messageId, conversationId, message.role, message.content, message.timestamp.toISOString(), message.provider || null],
          function(err) {
            if (err) {
              reject(err);
              return;
            }

            // Update conversation timestamp
            this.db.run(
              'UPDATE conversations SET updated_at = ? WHERE id = ?',
              [now, conversationId],
              (err) => {
                if (err) {
                  reject(err);
                  return;
                }

                // Get updated conversation
                ConversationService.getConversationById(conversationId)
                  .then(resolve)
                  .catch(reject);
              }
            );
          }
        );
      });
    });
  }

  static async deleteConversation(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM conversations WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.changes > 0);
      });
    });
  }

  static async closeDatabase() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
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
ConversationService.initializeDatabase().catch(console.error);

module.exports = { ConversationService };
