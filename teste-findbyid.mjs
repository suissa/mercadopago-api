import { MercadoPagoConfig, Payment } from 'mercadopago';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

console.log('🔧 Depuração - Carregando .env...');
console.log('ACCESS_TOKEN presente:', !!process.env.MERCADOPAGO_ACCESS_TOKEN);
console.log('ACCESS_TOKEN início:', process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 10) + '...');

// Verificar se temos o ACCESS_TOKEN
if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
    console.error('❌ MERCADOPAGO_ACCESS_TOKEN não encontrado no .env');
    process.exit(1);
}

// Configurar SDK
const client = new MercadoPagoConfig({ 
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
    options: { timeout: 5000 }
});

const payment = new Payment(client);

async function testarFindById() {
    // ID fornecido pelo usuário para teste
    const paymentId = 1340926547;
    
    console.log('🔍 Testando findById do Payment...');
    console.log(`📋 ID para teste: ${paymentId}`);
    console.log('⏳ Fazendo requisição...\n');
    
    try {
        const response = await payment.get({ id: paymentId });
        
        console.log('✅ Sucesso! Dados do pagamento encontrado:');
        console.log('═'.repeat(50));
        console.log(`🆔 ID: ${response.id}`);
        console.log(`📊 Status: ${response.status}`);
        console.log(`📝 Status Detail: ${response.status_detail}`);
        console.log(`💰 Valor: ${response.currency_id} ${response.transaction_amount}`);
        console.log(`📋 Descrição: ${response.description}`);
        console.log(`📅 Criado em: ${response.date_created}`);
        console.log(`🔄 Última atualização: ${response.date_last_updated}`);
        console.log(`💳 Método: ${response.payment_method_id}`);
        console.log(`📧 Email do pagador: ${response.payer?.email || 'N/A'}`);
        
        if (response.external_reference) {
            console.log(`🔗 Referência externa: ${response.external_reference}`);
        }
        
        // Informações relevantes para webhook
        console.log('\n🎯 Informações importantes para webhook:');
        console.log(`   - Tipo: payment`);
        console.log(`   - ID: ${response.id}`);
        console.log(`   - Status atual: ${response.status}`);
        console.log(`   - Método funciona: ✅ payment.get({ id: ${paymentId} })`);
        
        console.log('\n📝 Função equivalente em Node.js:');
        console.log('   const payment = new Payment(client);');
        console.log(`   const result = await payment.get({ id: ${paymentId} });`);
        
        return response;
        
    } catch (error) {
        console.error('❌ Erro ao buscar pagamento:');
        console.error('═'.repeat(50));
        
        if (error.message) {
            console.error(`💬 Mensagem: ${error.message}`);
        }
        
        if (error.status) {
            console.error(`📊 Status HTTP: ${error.status}`);
        }
        
        if (error.cause) {
            console.error(`🔍 Detalhes:`, error.cause);
        }
        
        // Sugestões de erro
        if (error.status === 404) {
            console.error('\n💡 Possíveis causas:');
            console.error('   - ID do pagamento não existe');
            console.error('   - Pagamento pertence a outra conta');
            console.error('   - ID está incorreto');
        } else if (error.status === 401) {
            console.error('\n💡 Possíveis causas:');
            console.error('   - ACCESS_TOKEN inválido');
            console.error('   - Token expirado');
            console.error('   - Permissões insuficientes');
        }
        
        return null;
    }
}

// Executar teste
console.log('🧪 TESTE: Payment.findById() - Mercado Pago SDK');
console.log('═'.repeat(60));

testarFindById().then((result) => {
    if (result) {
        console.log('\n🎉 Teste concluído com sucesso!');
        console.log('✅ Função payment.get() funciona corretamente');
        console.log('🚀 Pronto para implementar webhook!');
    } else {
        console.log('\n❌ Teste falhou - verificar erro acima');
    }
}).catch((error) => {
    console.error('\n💥 Erro inesperado:', error);
});
