const fs = require('fs');
const path = require('path');

const sessionPath = path.join(__dirname, 'sessions');

try {
    if (fs.existsSync(sessionPath)) {
        fs.rmSync(sessionPath, { recursive: true, force: true });
        console.log('✅ Sessão anterior removida com sucesso!');
    } else {
        console.log('ℹ️  Nenhuma sessão anterior encontrada.');
    }
} catch (error) {
    console.error('❌ Erro ao limpar sessão:', error);
}