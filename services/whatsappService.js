const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const EventEmitter = require('events');

class WhatsAppService extends EventEmitter {
  constructor() {
    super();
    this.client = null;
    this.isAuthenticated = false;
    this.qrCode = null;
    this.status = 'initializing';
    this.initializeClient();
  }

  initializeClient() {
    console.log('🔧 Inicializando WhatsApp Web...');

    this.client = new Client({
      authStrategy: new LocalAuth({
        clientId: "whatsapp-dispatcher"
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      },
      webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
      }
    });

    // Evento QR Code
    this.client.on('qr', (qr) => {
      console.log('📱 QR Code recebido!');
      this.qrCode = qr;
      this.status = 'waiting_qr';

      // Gerar QR Code no terminal
      qrcode.generate(qr, { small: true });
      console.log('✅ QR Code gerado no terminal! Escaneie com seu WhatsApp.');

      this.emit('qr', qr);
    });

    // Evento de Autenticação
    this.client.on('authenticated', () => {
      console.log('✅ WhatsApp autenticado com sucesso!');
      this.isAuthenticated = true;
      this.status = 'authenticated';
      this.emit('authenticated');
    });

    // Evento de Pronto
    this.client.on('ready', () => {
      console.log('🎉 WhatsApp está pronto para enviar mensagens!');
      this.isAuthenticated = true;
      this.status = 'ready';
      this.emit('ready');
    });

    // Evento de Desconexão
    this.client.on('disconnected', (reason) => {
      console.log('❌ WhatsApp desconectado:', reason);
      this.isAuthenticated = false;
      this.status = 'disconnected';
      this.emit('disconnected', reason);
    });

    // Evento de Erro
    this.client.on('auth_failure', (error) => {
      console.error('❌ Falha na autenticação:', error);
      this.status = 'auth_failure';
      this.emit('auth_failure', error);
    });

    // Inicializar cliente
    this.client.initialize().catch(error => {
      console.error('❌ Erro na inicialização:', error);
      this.status = 'error';
    });
  }

  // Obter status atual
  getStatus() {
    return {
      ready: this.status === 'ready',
      authenticated: this.isAuthenticated,
      hasQR: !!this.qrCode,
      status: this.status,
      message: this.getStatusMessage(),
      qrCode: this.qrCode
    };
  }

  getStatusMessage() {
    const messages = {
      'initializing': 'Inicializando WhatsApp...',
      'waiting_qr': 'Aguardando escaneamento do QR Code',
      'authenticated': 'Autenticado, sincronizando...',
      'ready': 'Pronto para enviar mensagens',
      'disconnected': 'Desconectado',
      'auth_failure': 'Falha na autenticação',
      'error': 'Erro no serviço'
    };
    return messages[this.status] || 'Status desconhecido';
  }

  // Enviar mensagem
  async sendMessage(phoneNumber, message) {
    if (!this.client || this.status !== 'ready') {
      throw new Error('WhatsApp não está pronto. Status: ' + this.status);
    }

    // Formatar número (remover caracteres especiais)
    const formattedNumber = phoneNumber.replace(/\D/g, '');

    // Verificar se o número é válido
    if (!formattedNumber) {
      throw new Error('Número de telefone inválido: ' + phoneNumber);
    }

    // Adicionar código do país se necessário
    let finalNumber = formattedNumber;
    if (!formattedNumber.startsWith('55')) {
      finalNumber = '55' + formattedNumber;
    }

    // Verificar se o número está registrado no WhatsApp
    const isRegistered = await this.client.isRegisteredUser(finalNumber + '@c.us');
    if (!isRegistered) {
      throw new Error(`Número ${finalNumber} não está registrado no WhatsApp`);
    }

    // Enviar mensagem
    try {
      const result = await this.client.sendMessage(finalNumber + '@c.us', message);

      console.log(`✅ Mensagem enviada para ${finalNumber}: ${message.substring(0, 50)}...`);

      return {
        id: result.id.id,
        timestamp: result.timestamp,
        from: result.from,
        to: result.to,
        status: 'sent'
      };
    } catch (error) {
      console.error(`❌ Erro ao enviar para ${finalNumber}:`, error.message);
      throw error;
    }
  }

  // Enviar mensagem em massa com controle de taxa
  async sendBulkMessages(contacts, message, options = {}) {
    const {
      delayBetweenMessages = 2000, // 2 segundos entre mensagens
      batchSize = 5, // 5 mensagens por lote
      batchDelay = 10000 // 10 segundos entre lotes
    } = options;

    const results = {
      total: contacts.length,
      sent: 0,
      failed: 0,
      details: []
    };

    console.log(`📤 Iniciando envio em massa para ${contacts.length} contatos`);

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];

      try {
        console.log(`📱 Enviando ${i + 1}/${contacts.length} para: ${contact.phoneNumber}`);

        const result = await this.sendMessage(contact.phoneNumber, message);

        results.details.push({
          contactId: contact.id,
          name: contact.name,
          phone: contact.phoneNumber,
          status: 'sent',
          messageId: result.id,
          timestamp: result.timestamp
        });

        results.sent++;

        console.log(`✅ Enviado para ${contact.name} (${contact.phoneNumber})`);

      } catch (error) {
        console.error(`❌ Falha para ${contact.name}:`, error.message);

        results.details.push({
          contactId: contact.id,
          name: contact.name,
          phone: contact.phoneNumber,
          status: 'failed',
          error: error.message,
          timestamp: new Date().toISOString()
        });

        results.failed++;
      }

      // Controle de taxa entre mensagens
      if (delayBetweenMessages > 0 && i < contacts.length - 1) {
        console.log(`⏳ Aguardando ${delayBetweenMessages}ms...`);
        await new Promise(resolve => setTimeout(resolve, delayBetweenMessages));
      }

      // Controle de taxa entre lotes
      if (batchSize > 0 && (i + 1) % batchSize === 0 && i < contacts.length - 1) {
        console.log(`🔄 Lote de ${batchSize} mensagens enviado. Aguardando ${batchDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, batchDelay));
      }
    }

    return results;
  }

  // Desconectar cliente
  async disconnect() {
    if (this.client) {
      await this.client.destroy();
      this.isAuthenticated = false;
      this.status = 'disconnected';
    }
  }

  // Reconectar cliente
  async reconnect() {
    await this.disconnect();
    this.initializeClient();
  }
}

module.exports = WhatsAppService;