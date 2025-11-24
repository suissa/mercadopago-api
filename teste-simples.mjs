console.log('🚀 Iniciando teste simples...');

try {
    console.log('📦 Importando dotenv...');
    const dotenv = await import('dotenv');
    
    console.log('⚙️ Configurando dotenv...');
    dotenv.config();
    
    console.log('🔍 Verificando variáveis...');
    console.log('ACCESS_TOKEN:', process.env.MERCADOPAGO_ACCESS_TOKEN ? 'PRESENTE' : 'AUSENTE');
    
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
        console.error('❌ Token não encontrado!');
        process.exit(1);
    }
    
    console.log('📦 Importando Mercado Pago SDK...');
    const { MercadoPagoConfig, Payment } = await import('mercadopago');
    
    console.log('⚙️ Configurando client...');
    const client = new MercadoPagoConfig({ 
        accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
        options: { timeout: 5000 }
    });
    
    console.log('💳 Criando instância Payment...');
    const payment = new Payment(client);
    
    console.log('🔍 Testando busca por ID: 1340926547');
    const result = await payment.get({ id: 1340926547 });
    
    console.log('✅ Sucesso!');
    console.log('ID:', result.id);
    console.log('Status:', result.status);
    console.log('Valor:', result.transaction_amount);
    
} catch (error) {
    console.error('❌ Erro:', error.message);
    console.error('Stack:', error.stack);
}
