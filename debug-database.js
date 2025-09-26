require('dotenv').config();
const mysql = require('mysql2/promise');

console.log('🔍 TESTANDO CONEXÃO COM BANCO DE DADOS\n');

const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'whatsapp_disparador'
};

console.log('📊 CONFIGURAÇÃO DO BANCO:');
console.log(dbConfig);

async function testConnection() {
    try {
        console.log('\n🔗 TENTANDO CONECTAR...');
        const connection = await mysql.createConnection(dbConfig);

        console.log('✅ CONEXÃO BEM-SUCEDIDA!');

        // Testar consulta
        console.log('\n📋 TESTANDO CONSULTA...');
        const [rows] = await connection.execute('SELECT COUNT(*) as total FROM contacts');
        console.log('📊 Total de contatos:', rows[0].total);

        // Listar tabelas
        const [tables] = await connection.execute('SHOW TABLES');
        console.log('\n📦 TABELAS DISPONÍVEIS:');
        tables.forEach(table => {
            console.log('-', table[Object.keys(table)[0]]);
        });

        await connection.end();
        console.log('\n🎉 TODOS OS TESTES PASSARAM!');

    } catch (error) {
        console.error('❌ ERRO NA CONEXÃO:', error.message);
        console.error('Código do erro:', error.code);
        console.error('Stack:', error.stack);
    }
}

testConnection();