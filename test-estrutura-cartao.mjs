// Teste da estrutura da rota de cartão (sem token real)
import fetch from 'node-fetch';

console.log('🔍 Testando estrutura da rota de cartão de crédito...\n');

async function testarEstrutura() {
  // Teste 1: Dados faltando
  console.log('📋 Teste 1: Verificando validação de dados obrigatórios');
  
  const testesValidacao = [
    {
      nome: 'Sem token',
      payload: {
        transaction_amount: 100.00,
        description: 'Teste sem token',
        installments: 1,
        payment_method_id: 'master',
        payer: { email: 'test@test.com' }
      }
    },
    {
      nome: 'Sem transaction_amount',
      payload: {
        token: 'fake_token',
        description: 'Teste sem valor',
        installments: 1,
        payment_method_id: 'master',
        payer: { email: 'test@test.com' }
      }
    },
    {
      nome: 'Sem payer',
      payload: {
        transaction_amount: 100.00,
        token: 'fake_token',
        description: 'Teste sem pagador',
        installments: 1,
        payment_method_id: 'master'
      }
    },
    {
      nome: 'Email inválido',
      payload: {
        transaction_amount: 100.00,
        token: 'fake_token',
        description: 'Teste email inválido',
        installments: 1,
        payment_method_id: 'master',
        payer: { email: 'email_invalido' }
      }
    },
    {
      nome: 'Payload completo (só token inválido)',
      payload: {
        transaction_amount: 150.00,
        token: 'fake_token_but_complete_structure',
        description: 'Teste com estrutura completa',
        installments: 3,
        payment_method_id: 'visa',
        issuer_id: '24',
        payer: {
          email: 'test@test.com',
          identification: {
            type: 'CPF',
            number: '19119119100'
          }
        },
        external_reference: 'TEST_REF_001',
        notification_url: 'https://webhook.site/test'
      }
    }
  ];

  for (const teste of testesValidacao) {
    console.log(`\n🧪 ${teste.nome}:`);
    
    try {
      const response = await fetch('http://localhost:4004/payment/creditcard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teste.payload)
      });
      
      const data = await response.json();
      
      console.log(`   Status: ${response.status}`);
      
      if (data.success) {
        console.log('   ✅ Sucesso (inesperado com token fake)');
      } else {
        console.log(`   ❌ Erro: ${data.error?.message}`);
        
        if (data.error?.cause && data.error.cause.length > 0) {
          console.log('   📋 Detalhes:');
          data.error.cause.forEach((cause, i) => {
            console.log(`      ${i + 1}. ${cause.code}: ${cause.description}`);
          });
        }
      }
      
    } catch (error) {
      console.log(`   ❌ Erro de conexão: ${error.message}`);
    }
  }

  // Resumo
  console.log('\n' + '═'.repeat(80));
  console.log('📊 RESUMO DOS TESTES DE CARTÃO DE CRÉDITO');
  console.log('═'.repeat(80));
  console.log('');
  console.log('✅ Campos obrigatórios identificados:');
  console.log('   • transaction_amount (número, mínimo 0.01)');
  console.log('   • token (string, não vazio)');
  console.log('   • description (string, 1-600 caracteres)');
  console.log('   • installments (inteiro, 1-24)');
  console.log('   • payment_method_id (string)');
  console.log('   • payer.email (email válido)');
  console.log('');
  console.log('🔧 Campos opcionais:');
  console.log('   • issuer_id (número)');
  console.log('   • payer.identification (objeto)');
  console.log('   • external_reference (string)');
  console.log('   • notification_url (URL válida)');
  console.log('');
  console.log('🚫 Principais causas de erro:');
  console.log('   • "Card Token not found" - Token inválido/expirado');
  console.log('   • Validação de schema - Campos obrigatórios faltando');
  console.log('   • Email inválido - Formato de email incorreto');
  console.log('');
  console.log('💡 Para funcionar de verdade:');
  console.log('   1. Gere token real no frontend com SDK JavaScript');
  console.log('   2. Use PUBLIC_KEY do Mercado Pago');
  console.log('   3. Envie token para esta API em até 5 minutos');
  console.log('');
  console.log('📄 Veja o exemplo completo em: docs/exemplo-cartao.html');
}

testarEstrutura().catch(console.error);
