#!/usr/bin/env node

// Script rápido para gerar PIX
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const baseUrl = 'http://localhost:4004';

async function createPix(amount = 100, description = 'Pagamento PIX') {
  console.log(`💸 Criando PIX de R$ ${amount}...`);
  
  const payload = {
    transaction_amount: amount,
    description: description,
    payer: {
      email: 'test@test.com',
      first_name: 'Test',
      last_name: 'User',
      identification: {
        type: 'CPF',
        number: '19119119100'
      }
    },
    external_reference: `quick_pix_${Date.now()}`
  };

  try {
    const response = await fetch(`${baseUrl}/payment/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (data.success) {
      console.log('✅ PIX criado com sucesso!');
      console.log(`🆔 ID: ${data.data.id}`);
      console.log(`💰 Valor: R$ ${data.data.transaction_amount}`);
      console.log(`📊 Status: ${data.data.status}`);
      console.log('\n📱 QR CODE PIX:');
      console.log(data.data.point_of_interaction?.transaction_data?.qr_code || 'QR Code não disponível');
      
      if (data.data.point_of_interaction?.transaction_data?.ticket_url) {
        console.log(`\n🔗 Comprovante: ${data.data.point_of_interaction.transaction_data.ticket_url}`);
      }
    } else {
      console.log('❌ Erro:', data.error?.message || 'Erro desconhecido');
    }
  } catch (error) {
    console.log('❌ Erro de conexão:', error.message);
    console.log('💡 Certifique-se que o servidor está rodando na porta 4004');
  }
}

// Pegar argumentos da linha de comando
const args = process.argv.slice(2);
const amount = args[0] ? parseFloat(args[0]) : 100;
const description = args[1] || 'Pagamento PIX via script rápido';

createPix(amount, description);
