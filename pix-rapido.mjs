// PIX Rápido - Execute com: node pix-rapido.mjs [valor]
import fetch from 'node-fetch';

const valor = process.argv[2] || 100;
console.log(`💸 Criando PIX de R$ ${valor}...`);

const payload = {
  transaction_amount: parseFloat(valor),
  description: `PIX R$ ${valor} - Script rápido`,
  patient_id: '666999',
  payer: {
    email: 'test@test.com',
    first_name: 'Test',
    last_name: 'User',
    identification: {
      type: 'CPF',
      number: '19119119100'
    }
  },
  external_reference: `pix_rapido_${Date.now()}`
};

try {
  const response = await fetch('http://localhost:4004/payment/pix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  const data = await response.json();
  
  if (data.success) {
    console.log('\n✅ PIX CRIADO COM SUCESSO!');
    console.log(`🆔 ID: ${data.data.id}`);
    console.log(`💰 Valor: R$ ${data.data.transaction_amount}`);
    console.log(`📊 Status: ${data.data.status}`);
    console.log(`📅 Data: ${data.data.date_created}`);
    console.log('\n📱 PIX COPIA E COLA:');
    console.log(data.data.point_of_interaction?.transaction_data?.qr_code || 'Código PIX não disponível');
    
    if (data.data.point_of_interaction?.transaction_data?.qr_code_base64) {
      console.log('\n🖼️  QR Code Base64 disponível (use para gerar imagem do QR Code)');
    }
    
    if (data.data.point_of_interaction?.transaction_data?.ticket_url) {
      console.log(`\n🔗 Comprovante: ${data.data.point_of_interaction.transaction_data.ticket_url}`);
    }
  } else {
    console.log('\n❌ ERRO:', data.error?.message || 'Erro desconhecido');
    if (data.error?.cause) {
      console.log('📋 Detalhes:', data.error.cause.map(c => c.description).join(', '));
    }
  }
} catch (error) {
  console.log('\n❌ Erro de conexão:', error.message);
  console.log('💡 Certifique-se que o servidor está rodando em http://localhost:4004');
}
