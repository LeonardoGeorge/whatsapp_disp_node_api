require('dotenv').config();

const PORT = process.env.PORT || 3000;

console.log('🚀 INICIANDO API WHATSAPP DISPARADOR');
console.log('📊 Variáveis de ambiente:', {
    PORT: PORT,
    NODE_ENV: process.env.NODE_ENV,
    DB_HOST: process.env.DB_HOST,
    DB_DATABASE: process.env.DB_DATABASE
});

const express = require('express');
const path = require('path');
const cors = require('cors');

// ✅ IMPORT CORRETO
const WhatsAppService = require('./services/whatsappService');

const app = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// ✅ CRIAR INSTÂNCIA DO WHATSAPP
console.log('🔧 Criando instância do WhatsAppService...');
const whatsappService = new WhatsAppService();

// ✅ ROTA PRINCIPAL DO LARAVEL
app.get('/api/health/whatsapp', (req, res) => {
    try {
        const status = whatsappService.getStatus();

        console.log('📡 Status solicitado:', status.status);

        res.json({
            ready: status.ready,
            authenticated: status.authenticated,
            hasQR: status.hasQR,
            status: status.status,
            message: status.message
        });
    } catch (error) {
        console.error('❌ Erro no health/whatsapp:', error);
        res.status(500).json({
            ready: false,
            authenticated: false,
            hasQR: false,
            status: 'error',
            message: 'Erro interno'
        });
    }
});

// ✅ ROTA SIMPLES DE TESTE
app.get('/api/test', (req, res) => {
    res.json({
        message: 'API funcionando!',
        timestamp: new Date().toISOString()
    });
});

// ✅ ROTA PADRÃO
app.get('/', (req, res) => {
    res.json({
        message: 'WhatsApp Disparador API',
        endpoints: {
            health: '/api/health/whatsapp',
            test: '/api/test'
        }
    });
});

// ✅ INICIAR SERVIDOR
app.listen(PORT, () => {
    console.log(`\n🎉 SERVIDOR RODANDO NA PORTA ${PORT}`);
    console.log(`🔗 WhatsApp Status: http://localhost:${PORT}/api/health/whatsapp`);
    console.log(`🔗 Teste: http://localhost:${PORT}/api/test`);
    console.log('\n⏳ Aguardando QR Code do WhatsApp...');
});