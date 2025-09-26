const {Client, LocalAuth} = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');

let client;
let isAuthenticated = false;

// Inicializa o cliente Whatsapp
function initializeWhatsappClient() {
    client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: { headless: true }
    });

    client.on('qr', (qr) => {
        qrcode.generate(qr, { small: true });
        // Salva o QR Code em um arquivo para vizualização
        qrcode.toFile(path.join(__dirname, '../qrcode/qr.png'), qr);
    });

    client.on('authenticated', () => {
        isAuthenticated = true;
        console.log('Cliente autenticado com sucesso!');
    });

    client.on(('auth_failure'), msg => {
        console.error('Falha na autenticação:', msg);
        isAuthenticated = false;
    });

    client.on('ready', () => {
        console.log('Cliente pronto para uso!');
    });

    client.initialize();
}

// Inicializa na importação do módulo
initializeWhatsappClient();

exports.getQRCode = async (req, res) => {
    try {
        const qrPath = path.join(__dirname, '../qrcode/qr.png');
        if (fs.existsSync(qrPath)) {
            return res.sendFile(qrPath);
        }
        res.status(404).json({ message: 'QR Code não disponível ainda. Tente novamente.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getStatus = async (req, res) => {
    res.json({ authebticated: isAuthenticated });
};