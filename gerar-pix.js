// Script simples para gerar PIX usando npx
console.log('💸 Gerando PIX de R$ 100...\n');

const payload = {
  transaction_amount: 100,
  description: 'Pagamento PIX - Script Simples',
  payer: {
    email: 'test@test.com',
    first_name: 'Test',
    last_name: 'User',
    identification: {
      type: 'CPF',
      number: '19119119100'
    }
  },
  external_reference: `pix_${Date.now()}`
};

console.log('📤 Payload:', JSON.stringify(payload, null, 2));
console.log('\n🔥 Execute com:');
console.log('npx tsx -e "');
console.log('const fetch = require(\"node-fetch\");');
console.log('fetch(\"http://localhost:4004/payment/pix\", {');
console.log('  method: \"POST\",');
console.log('  headers: { \"Content-Type\": \"application/json\" },');
console.log('  body: JSON.stringify(' + JSON.stringify(payload) + ')');
console.log('}).then(r => r.json()).then(console.log)');
console.log('"');

console.log('\n📋 Ou copie e cole no browser (método POST):');
console.log('URL: http://localhost:4004/payment/pix');
console.log('Body:', JSON.stringify(payload));

// Para usar de forma mais direta, deixe o comando pronto:
const command = `curl -X POST http://localhost:4004/payment/pix -H "Content-Type: application/json" -d '${JSON.stringify(payload)}'`;
console.log('\n🚀 Comando cURL pronto:');
console.log(command);
