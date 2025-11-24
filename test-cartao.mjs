// Teste de cartão de crédito
import fetch from 'node-fetch';

console.log('💳 Testando pagamento com cartão de crédito...\n');

// Dados dos cartões de teste
const cartoes = {
  mastercard: {
    number: "5031433215406351",
    security_code: "123",
    expiration_month: "11",
    expiration_year: "30"
  },
  visa: {
    number: "4235647728025682", 
    security_code: "123",
    expiration_month: "11",
    expiration_year: "30"
  },
  amex: {
    number: "375365153556885",
    security_code: "1234",
    expiration_month: "11", 
    expiration_year: "30"
  }
};

async function testarCartao(tipo, dadosCartao) {
  console.log(`🔍 Testando ${tipo.toUpperCase()}...`);
  
  // Primeiro, vou tentar usar um token fake para ver a estrutura do erro
  const payload = {
    transaction_amount: 100.00,
    token: "fake_token_for_testing",
    description: `Teste ${tipo} - R$ 100`,
    installments: 1,
    payment_method_id: tipo === 'mastercard' ? 'master' : (tipo === 'amex' ? 'amex' : 'visa'),
    issuer_id: tipo === 'mastercard' ? '25' : (tipo === 'amex' ? '310' : '24'),
    payer: {
      email: 'test@test.com',
      identification: {
        type: 'CPF',
        number: '19119119100'
      }
    },
    external_reference: `card_test_${tipo}_${Date.now()}`
  };

  try {
    const response = await fetch('http://localhost:4004/payment/creditcard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    console.log(`📋 Resposta ${tipo}:`, JSON.stringify(data, null, 2));
    
    if (!data.success && data.error) {
      console.log(`❌ Erro ${tipo}:`, data.error.message);
      if (data.error.cause) {
        console.log('📄 Causas:');
        data.error.cause.forEach((cause, index) => {
          console.log(`  ${index + 1}. ${cause.code}: ${cause.description}`);
        });
      }
    }
    
  } catch (error) {
    console.log(`❌ Erro de conexão ${tipo}:`, error.message);
  }
  
  console.log('─'.repeat(60));
}

// Função para mostrar como gerar token (documentação)
function mostrarComoGerarToken() {
  console.log('\n💡 COMO GERAR TOKEN DE CARTÃO:');
  console.log('═'.repeat(60));
  console.log('Para usar cartão no Mercado Pago, você precisa:');
  console.log('');
  console.log('1. 📱 Frontend: Usar o SDK JavaScript do Mercado Pago');
  console.log('2. 🔐 Gerar token seguro do cartão no cliente');
  console.log('3. 📤 Enviar apenas o token para seu backend');
  console.log('');
  console.log('Exemplo JavaScript (frontend):');
  console.log('```javascript');
  console.log('const mp = new MercadoPago("PUBLIC_KEY");');
  console.log('const token = await mp.createCardToken({');
  console.log('  cardNumber: "5031433215406351",');
  console.log('  securityCode: "123",');
  console.log('  expirationMonth: "11",');
  console.log('  expirationYear: "30",');
  console.log('  cardholderName: "Test User"');
  console.log('});');
  console.log('```');
  console.log('');
  console.log('ℹ️  O token é válido por poucos minutos e deve ser usado imediatamente.');
  console.log('ℹ️  Nunca envie dados de cartão diretamente para seu backend!');
}

// Executar testes
async function executarTestes() {
  console.log('🧪 TESTANDO CARTÕES DE CRÉDITO');
  console.log('═'.repeat(60));
  
  await testarCartao('mastercard', cartoes.mastercard);
  await testarCartao('visa', cartoes.visa);
  await testarCartao('amex', cartoes.amex);
  
  mostrarComoGerarToken();
}

executarTestes().catch(console.error);
