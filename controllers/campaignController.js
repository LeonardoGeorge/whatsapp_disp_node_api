const databaseService = require('../services/databaseService');
const whatsappService = require('../services/whatsappService');

async function processCampaign(req, res) {
    const campaignId = parseInt(req.params.id);

    if (!campaignId || campaignId <= 0) {
        return res.status(400).json({
            error: 'ID da campanha inválido'
        });
    }

    try {
        // Verifica se o WhatsApp está pronto
        if (!whatsappService.isClientReady()) {
            return res.status(503).json({
                error: 'WhatsApp não está conectado. Aguarde a autenticação.',
                qrRequired: true
            });
        }

        // Busca dados da campanha
        const campaign = await databaseService.getCampaign(campaignId);
        const contacts = await databaseService.getContactsForCampaign(campaignId);

        if (contacts.length === 0) {
            return res.status(404).json({
                error: 'Nenhum contato encontrado para esta campanha'
            });
        }

        console.log(`Iniciando campanha "${campaign.name}" para ${contacts.length} contatos`);

        const results = {
            total: contacts.length,
            sent: 0,
            failed: 0,
            errors: []
        };

        // Processa cada contato com delay para evitar bloqueio
        for (const contact of contacts) {
            try {
                console.log(`Enviando para: ${contact.name} (${contact.phoneNumber})`);

                await whatsappService.sendMessage(
                    contact.phoneNumber,
                    campaign.message_template,
                    campaign.image
                );

                await databaseService.updateCampaignContactStatus(
                    campaignId,
                    contact.id,
                    'sent'
                );

                results.sent++;

                // Delay entre mensagens (2 segundos)
                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                console.error(`Erro no contato ${contact.phoneNumber}:`, error.message);

                await databaseService.updateCampaignContactStatus(
                    campaignId,
                    contact.id,
                    'failed'
                );

                results.failed++;
                results.errors.push({
                    contact: contact.phoneNumber,
                    error: error.message
                });

                // Delay mesmo em caso de erro
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        res.json({
            success: true,
            campaign: campaign.name,
            results: results
        });

    } catch (error) {
        console.error('Erro no processamento da campanha:', error);

        res.status(500).json({
            error: 'Erro interno no processamento da campanha',
            details: error.message
        });
    }
}

module.exports = {
    processCampaign
};