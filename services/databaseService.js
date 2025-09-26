const mysql = require('mysql2/promise');

class DatabaseService {
    constructor() {
        this.connection = null;
        this.initialize();
    }

    async initialize() {
        try {
            this.connection = await mysql.createConnection({
                host: process.env.DB_HOST || 'localhost',
                user: process.env.DB_USERNAME || 'root',
                password: process.env.DB_PASSWORD || '',
                database: process.env.DB_DATABASE || 'whatsapp_dispatcher',
                port: process.env.DB_PORT || 3306,
                charset: 'utf8mb4'
            });

            console.log('✅ Conectado ao banco de dados MySQL');
            await this.createTables();
        } catch (error) {
            console.error('❌ Erro ao conectar ao banco:', error.message);
        }
    }

    async createTables() {
        const tables = [
            `CREATE TABLE IF NOT EXISTS campaigns (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                message_template TEXT,
                status ENUM('pending', 'sending', 'completed', 'failed') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )`,

            `CREATE TABLE IF NOT EXISTS contacts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                campaign_id INT,
                name VARCHAR(255) NOT NULL,
                phoneNumber VARCHAR(20) NOT NULL,
                status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
                message_id VARCHAR(255),
                sent_at TIMESTAMP NULL,
                error_message TEXT,
                FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
                INDEX idx_campaign_status (campaign_id, status)
            )`,

            `CREATE TABLE IF NOT EXISTS message_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                campaign_id INT,
                contact_id INT,
                message_text TEXT,
                status ENUM('sent', 'failed') NOT NULL,
                message_id VARCHAR(255),
                error_message TEXT,
                sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
                FOREIGN KEY (contact_id) REFERENCES contacts(id)
            )`
        ];

        for (const tableSql of tables) {
            try {
                await this.connection.execute(tableSql);
            } catch (error) {
                console.error('Erro ao criar tabela:', error.message);
            }
        }
    }

    async ping() {
        try {
            await this.connection.execute('SELECT 1');
            return true;
        } catch (error) {
            throw new Error('Database ping failed: ' + error.message);
        }
    }

    async getCampaign(campaignId) {
        const [rows] = await this.connection.execute(
            'SELECT * FROM campaigns WHERE id = ?',
            [campaignId]
        );
        return rows[0];
    }

    async getContactsForCampaign(campaignId) {
        const [rows] = await this.connection.execute(
            'SELECT * FROM contacts WHERE campaign_id = ? AND status = "pending"',
            [campaignId]
        );
        return rows;
    }

    async updateCampaignContactStatus(campaignId, contactId, status, messageId = null, errorMessage = null) {
        await this.connection.execute(
            'UPDATE contacts SET status = ?, message_id = ?, error_message = ?, sent_at = NOW() WHERE id = ? AND campaign_id = ?',
            [status, messageId, errorMessage, contactId, campaignId]
        );

        // Log da mensagem
        await this.connection.execute(
            'INSERT INTO message_logs (campaign_id, contact_id, message_text, status, message_id, error_message) VALUES (?, ?, ?, ?, ?, ?)',
            [campaignId, contactId, '', status, messageId, errorMessage]
        );
    }

    async getPendingCampaigns() {
        const [rows] = await this.connection.execute(
            'SELECT * FROM campaigns WHERE status = "pending" ORDER BY created_at DESC'
        );
        return rows;
    }

    // Método específico para sua campanha do e-book
    async getEbookCampaignContacts() {
        return [
            { id: 1, name: 'Contato 1', phoneNumber: '559899472839' },
            { id: 2, name: 'Contato 2', phoneNumber: '559899918274' },
            { id: 3, name: 'Contato 3', phoneNumber: '5511998172634' },
            { id: 4, name: 'Contato 4', phoneNumber: '5519998273645' },
            { id: 5, name: 'Contato 5', phoneNumber: '559899918359' }
        ];
    }
}

module.exports = new DatabaseService();