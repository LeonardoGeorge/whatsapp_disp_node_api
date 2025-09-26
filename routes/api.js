const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const databaseService = require('../services/databaseService');
const whatsappService = require('../services/whatsappService'); // Importação adicionada

/**
 * @route GET /api/health/db
 * @description Verifica a saúde da conexão com o banco de dados
 */
router.get('/health/db', async (req, res) => {
    try {
        await databaseService.ping();
        res.json({
            status: 'success',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Database health check failed:', error);
        res.status(503).json({
            status: 'error',
            database: 'disconnected',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route GET /api/health/whatsapp
 * @description Verifica o status do WhatsApp
 */
router.get('/health/whatsapp', async (req, res) => {
    try {
        const isReady = whatsappService.isClientReady();
        res.json({
            status: isReady ? 'connected' : 'disconnected',
            ready: isReady,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            status: 'error',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route POST /api/campaigns/:id/process
 * @description Processa e dispara uma campanha
 */
router.post('/campaigns/:id/process',
    (req, res, next) => {
        const campaignId = parseInt(req.params.id);
        if (!campaignId || campaignId <= 0) {
            return res.status(400).json({
                error: 'ID da campanha inválido'
            });
        }
        req.campaignId = campaignId;
        next();
    },
    campaignController.processCampaign
);

/**
 * @route GET /api/status
 * @description Verifica o status completo da API
 */
router.get('/status', async (req, res) => {
    try {
        const dbStatus = await databaseService.ping().then(() => 'connected').catch(() => 'disconnected');
        const whatsappStatus = whatsappService.isClientReady() ? 'connected' : 'disconnected';

        res.json({
            status: 'operational',
            services: {
                database: dbStatus,
                whatsapp: whatsappStatus,
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'degraded',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route GET /api/campaigns/pending
 * @description Lista campanhas pendentes
 */
router.get('/campaigns/pending', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const campaigns = await databaseService.getPendingCampaigns(limit);

        res.json({
            success: true,
            data: campaigns
        });
    } catch (error) {
        res.status(500).json({
            error: 'Erro ao buscar campanhas pendentes',
            details: error.message
        });
    }
});

// routes/api.js - ADICIONE ESTAS ROTAS
router.post('/campaigns/:id/process', async (req, res) => {
    try {
        const campaignId = req.params.id;
        const { message, delay = 2000 } = req.body;

        console.log(`🚀 Processando campanha ID: ${campaignId}`);

        // Buscar contatos da campanha no MySQL
        const contacts = await databaseService.getCampaignContacts(campaignId);

        if (!contacts || contacts.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Nenhum contato encontrado para esta campanha'
            });
        }

        console.log(`📞 Enviando para ${contacts.length} contatos da campanha ${campaignId}`);

        // Se message não foi enviada, usar uma mensagem padrão
        const finalMessage = message || `Mensagem da campanha ${campaignId}`;

        // Enviar mensagens
        const results = await whatsappService.sendBulkMessages(contacts, finalMessage, delay);

        // Estatísticas
        const sent = results.filter(r => r.success).length;
        const failed = results.filter(r => !r.success).length;

        res.json({
            success: true,
            campaignId: campaignId,
            stats: {
                total: contacts.length,
                sent: sent,
                failed: failed,
                successRate: ((sent / contacts.length) * 100).toFixed(2) + '%'
            },
            results: results
        });

    } catch (error) {
        console.error('❌ Erro ao processar campanha:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Rota alternativa para disparo geral
router.post('/send-campaign', async (req, res) => {
    try {
        const { campaignId, message, limit = 100, delay = 2000 } = req.body;

        if (!campaignId) {
            return res.status(400).json({
                success: false,
                error: 'campaignId é obrigatório'
            });
        }

        console.log(`🚀 Disparando campanha ID: ${campaignId}`);

        // Buscar contatos
        const contacts = await databaseService.getCampaignContacts(campaignId);

        if (!contacts || contacts.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Nenhum contato encontrado'
            });
        }

        // Limitar contatos se necessário
        const limitedContacts = limit ? contacts.slice(0, limit) : contacts;

        const finalMessage = message || `Mensagem da campanha ${campaignId}`;

        const results = await whatsappService.sendBulkMessages(limitedContacts, finalMessage, delay);

        const sent = results.filter(r => r.success).length;
        const failed = results.filter(r => !r.success).length;

        res.json({
            success: true,
            stats: {
                total: limitedContacts.length,
                sent: sent,
                failed: failed
            }
        });

    } catch (error) {
        console.error('❌ Erro no disparo:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});
module.exports = router;