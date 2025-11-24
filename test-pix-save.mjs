import fetch from 'node-fetch';

// Configurações do teste
const API_BASE_URL = 'http://localhost:4004';
const patient_id = '666999';

// Dados de teste para PIX
const pixTestData = {
  "transaction_amount": 100.50,
  "description": "Teste de pagamento PIX - Consulta médica",
  "patient_id": patient_id,
  "payer": {
    "email": "teste@exemplo.com",
    "first_name": "João",
    "last_name": "Silva",
    "identification": {
      "type": "CPF",
      "number": "12345678901"
    }
  },
  "external_reference": `TEST_PIX_${Date.now()}`,
  "notification_url": "https://webhook.site/test-pix"
};

async function testPixPayment() {
  console.log('🧪 Iniciando teste de pagamento PIX...');
  console.log('📋 Dados do teste:', JSON.stringify(pixTestData, null, 2));
  
  try {
    const response = await fetch(`${API_BASE_URL}/payment/pix`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pixTestData)
    });

    const result = await response.json();
    
    console.log('\n📊 Resultado do teste:');
    console.log('Status HTTP:', response.status);
    console.log('Resposta:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('\n✅ Teste PASSOU!');
      console.log('🔑 ID do MercadoPago:', result.data.id);
      console.log('🆔 ID do MongoDB:', result.data.mongo_id);
      console.log('👤 ID do Paciente:', result.data.patient_id);
      console.log('📱 QR Code disponível:', !!result.data.qr_code);
      console.log('🔗 Ticket URL:', result.data.ticket_url);
      
      // Verificar se os dados essenciais estão presentes
      const checks = {
        'MercadoPago ID presente': !!result.data.id,
        'MongoDB ID presente': !!result.data.mongo_id,
        'Patient ID correto': result.data.patient_id ===patient_id,
        'QR Code gerado': !!result.data.qr_code,
        'Status válido': !!result.data.status,
        'Valor correto': result.data.transaction_amount === pixTestData.transaction_amount
      };
      
      console.log('\n🔍 Verificações:');
      Object.entries(checks).forEach(([check, passed]) => {
        console.log(`${passed ? '✅' : '❌'} ${check}`);
      });
      
      const allPassed = Object.values(checks).every(check => check);
      console.log(`\n${allPassed ? '🎉 TODOS OS TESTES PASSARAM!' : '⚠️  ALGUNS TESTES FALHARAM'}`);
      
    } else {
      console.log('\n❌ Teste FALHOU!');
      console.log('Erro:', result.error);
    }
    
  } catch (error) {
    console.error('\n💥 Erro durante o teste:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Executar o teste
testPixPayment();
