console.log('🚀 Teste direto iniciado...');

const dotenv = require('dotenv');
console.log('📦 dotenv carregado');

dotenv.config();
console.log('⚙️ Config aplicada');

console.log('🔍 Variáveis:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('ACCESS_TOKEN presente:', !!process.env.MERCADOPAGO_ACCESS_TOKEN);

if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
    console.log('Token início:', process.env.MERCADOPAGO_ACCESS_TOKEN.substring(0, 15) + '...');
    
    try {
        console.log('📦 Importando Mercado Pago...');
        const { MercadoPagoConfig, Payment } = require('mercadopago');
        
        console.log('⚙️ Configurando client...');
        const client = new MercadoPagoConfig({ 
            accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN
        });
        
        console.log('💳 Criando instância Payment...');
        const payment = new Payment(client);
        
        console.log('🔍 Testando get com ID: 1340926547');
        
        payment.get({ id: 1340926547 })
            .then(result => {
                console.log('✅ SUCESSO!');
                console.log('═'.repeat(40));
                console.log('ID:', result.id);
                console.log('Status:', result.status);
                console.log('Valor:', result.transaction_amount);
                console.log('Método:', result.payment_method_id);
                console.log('Criado:', result.date_created);
                console.log('═'.repeat(40));
                console.log('🎯 Função funciona! Pronto para webhook!');
            })
            .catch(error => {
                console.error('❌ ERRO na consulta:');
                console.error('Mensagem:', error.message);
                console.error('Status:', error.status);
                if (error.cause) {
                    console.error('Causa:', error.cause);
                }
            });
            
    } catch (error) {
        console.error('❌ Erro ao importar SDK:', error.message);
    }
} else {
    console.error('❌ ACCESS_TOKEN não encontrado!');
}
