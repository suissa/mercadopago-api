#!/usr/bin/env node
import { MercadoPagoConfig, Preference } from 'mercadopago';
import dotenv from 'dotenv';

// Carrega as variáveis de ambiente
dotenv.config();

/**
 * Script para criar uma preferência de pagamento no Mercado Pago
 * 
 * Para usar credenciais de teste:
 * 1. No seu painel do Mercado Pago, vá em "Credenciais" > "Credenciais de teste"
 * 2. Use o ACCESS_TOKEN de teste (começará com TEST-)
 * 3. Configure no seu .env: MERCADOPAGO_ACCESS_TOKEN=TEST-xxxxxx
 * 
 * Credenciais de comprador de teste:
 * Email: test_user_123456@testuser.com
 * Senha: qatest123
 * 
 * Cartões de teste para Brasil:
 * - Visa: 4013 5406 8274 6260
 * - Mastercard: 5031 7557 3453 0604
 * - American Express: 3711 803032 57522
 * - Elo: 5067 2686 5051 7446
 */

console.log('🚀 Iniciando script de preferência do Mercado Pago...\n');

// Verifica se o ACCESS_TOKEN está configurado
const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
if (!accessToken) {
  console.error('❌ Erro: MERCADOPAGO_ACCESS_TOKEN não encontrado no .env');
  console.log('📝 Crie um arquivo .env com:');
  console.log('MERCADOPAGO_ACCESS_TOKEN=TEST-xxxxxxxx (use sua credencial de teste)');
  process.exit(1);
}

if (!accessToken.startsWith('TEST-')) {
  console.warn('⚠️  Aviso: Você não está usando credenciais de teste!');
  console.log('   Para testes, use um ACCESS_TOKEN que comece com "TEST-"');
}

// Configura o cliente do Mercado Pago
const client = new MercadoPagoConfig({
  accessToken: accessToken,
  options: {
    timeout: 5000,
    idempotencyKey: 'abc' + Date.now()
  }
});

const preference = new Preference(client);

// Dados da preferência
const preferenceData = {
  items: [
    {
      id: 'item-001',
      title: 'Produto de Teste - Mercado Pago Agent',
      description: 'Produto para teste de integração',
      quantity: 1,
      unit_price: 100.50,
      currency_id: 'BRL'
    }
  ],
  payer: {
    name: 'João',
    surname: 'Silva',
    email: 'test_user_123456@testuser.com', // Email de teste
    phone: {
      area_code: '11',
      number: '999999999'
    },
    address: {
      street_name: 'Rua das Flores',
      street_number: 123,
      zip_code: '01234-567'
    }
  },
  back_urls: {
    success: 'https://www.mercadopago.com.br/success',
    failure: 'https://www.mercadopago.com.br/failure',
    pending: 'https://www.mercadopago.com.br/pending'
  },
  auto_return: 'approved',
  payment_methods: {
    excluded_payment_methods: [],
    excluded_payment_types: [],
    installments: 12
  },
  notification_url: 'https://webhook.site/unique-id', // Substitua por sua URL
  statement_descriptor: 'MERCADOPAGO_AGENT',
  external_reference: 'REF-' + Date.now(),
  expires: false
};

console.log('📋 Dados da preferência:');
console.log(JSON.stringify(preferenceData, null, 2));
console.log('\n🔄 Criando preferência...\n');

try {
  const result = await preference.create({
    body: preferenceData
  });

  console.log('✅ Preferência criada com sucesso!');
  console.log('\n📊 Resultado:');
  console.log(`🆔 ID: ${result.id}`);
  console.log(`🔗 Init Point: ${result.init_point}`);
  console.log(`🏪 Sandbox Init Point: ${result.sandbox_init_point}`);
  console.log(`💰 Total: R$ ${preferenceData.items[0].unit_price}`);
  console.log(`📧 Email do comprador: ${preferenceData.payer.email}`);
  
  console.log('\n🎯 Para testar o pagamento:');
  console.log('1. Acesse o link do sandbox:', result.sandbox_init_point);
  console.log('2. Use as credenciais de comprador de teste:');
  console.log('   Email: test_user_123456@testuser.com');
  console.log('   Senha: qatest123');
  console.log('3. Use um cartão de teste (ex: 4013 5406 8274 6260)');
  
  console.log('\n💳 Cartões de teste para Brasil:');
  console.log('• Visa: 4013 5406 8274 6260');
  console.log('• Mastercard: 5031 7557 3453 0604');
  console.log('• CVV: 123');
  console.log('• Validade: qualquer data futura');
  console.log('• Nome: qualquer nome');

  console.log('\n📄 Resposta completa:');
  console.log(JSON.stringify(result, null, 2));

} catch (error) {
  console.error('❌ Erro ao criar preferência:');
  console.error('Status:', error.status);
  console.error('Mensagem:', error.message);
  
  if (error.cause) {
    console.error('Detalhes:', JSON.stringify(error.cause, null, 2));
  }
  
  console.log('\n🔧 Dicas para resolver:');
  console.log('1. Verifique se o ACCESS_TOKEN está correto');
  console.log('2. Use credenciais de TESTE (começam com TEST-)');
  console.log('3. Verifique sua conexão com a internet');
  console.log('4. Consulte a documentação: https://www.mercadopago.com.br/developers');
}
