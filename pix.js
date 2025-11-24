// Script final para PIX - Execute com: node pix.js [valor]
const valor = process.argv[2] || 100;

console.log(`💸 Criando PIX de R$ ${valor}...\n`);

// Script que você pode executar diretamente
const script = `
import fetch from 'node-fetch';

const payload = {
  transaction_amount: ${valor},
  description: 'PIX R$ ${valor} - Script direto',
  payer: {
    email: 'test@test.com',
    first_name: 'Test',
    last_name: 'User',
    identification: {
      type: 'CPF',
      number: '19119119100'
    }
  },
  external_reference: 'pix_${Date.now()}'
};

try {
  const response = await fetch('http://localhost:4004/payment/pix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  const data = await response.json();
  
  if (data.success) {
    console.log('✅ PIX criado!');
    console.log('🆔 ID:', data.data.id);
    console.log('💰 Valor: R$', data.data.transaction_amount);
    console.log('📊 Status:', data.data.status);
    console.log('\\n📱 QR CODE:');
    console.log(data.data.point_of_interaction?.transaction_data?.qr_code);
  } else {
    console.log('❌ Erro:', data.error?.message);
  }
} catch (error) {
  console.log('❌ Erro de conexão. Servidor rodando?');
}
`;

console.log('🔥 Execute este comando para criar o PIX:');
console.log('==========================================');
console.log(`npx tsx -e "${script.replace(/\n/g, ' ').trim()}"`);
console.log('\n📋 OU salve o código acima em um arquivo .mjs e execute com node');
console.log('\n💡 Exemplos:');
console.log('  node pix.js        (R$ 100)');
console.log('  node pix.js 50     (R$ 50)');
console.log('  node pix.js 250    (R$ 250)');
