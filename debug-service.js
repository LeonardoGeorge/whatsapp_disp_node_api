require('dotenv').config();

console.log('🔍 INICIANDO DEPURAÇÃO DO WHATSAPP SERVICE\n');

// Verificar se o arquivo do service existe
const fs = require('fs');
const path = require('path');

const servicePath = path.join(__dirname, 'services', 'whatsappService.js');
console.log('📁 Caminho do service:', servicePath);
console.log('✅ Arquivo existe:', fs.existsSync(servicePath));

if (fs.existsSync(servicePath)) {
    try {
        const serviceContent = fs.readFileSync(servicePath, 'utf8');
        console.log('📄 Conteúdo do service (primeiras 500 chars):');
        console.log(serviceContent.substring(0, 500) + '...');

        // Verificar métodos disponíveis
        const WhatsAppService = require('./services/whatsappService');
        const serviceInstance = new WhatsAppService();

        console.log('\n🔧 MÉTODOS DISPONÍVEIS:');
        console.log('- getStatus:', typeof serviceInstance.getStatus);
        console.log('- initializeWhatsAppClient:', typeof serviceInstance.initializeWhatsAppClient);
        console.log('- init:', typeof serviceInstance.init);

        console.log('\n📊 STATUS ATUAL:');
        console.log(serviceInstance.getStatus());

    } catch (error) {
        console.error('❌ Erro ao carregar service:', error.message);
    }
}

console.log('\n🔍 VERIFICANDO VARIÁVEIS DE AMBIENTE:');
console.log('PORT:', process.env.PORT);
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_DATABASE:', process.env.DB_DATABASE);
console.log('DB_USERNAME:', process.env.DB_USERNAME);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'vazio');