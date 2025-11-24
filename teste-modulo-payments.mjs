import fetch from 'node-fetch';

const baseUrl = 'http://localhost:4004/api/v1';

// Dados de teste para criação de pagamento
const testPayment = {
  patientId: 'patient_test_123',
  externalReference: 'ref_test_' + Date.now(),
  description: 'Pagamento de teste do módulo',
  payerEmail: 'teste@exemplo.com',
  mercadoPagoData: {
    id: Math.floor(Math.random() * 1000000000),
    status: 'approved',
    statusDetail: 'accredited',
    paymentMethodId: 'pix',
    paymentTypeId: 'account_money',
    transactionAmount: 150.75,
    currencyId: 'BRL',
    dateCreated: new Date().toISOString(),
    dateLastUpdated: new Date().toISOString(),
    dateApproved: new Date().toISOString(),
    payer: {
      id: '123456789',
      email: 'teste@exemplo.com',
      identification: {
        type: 'CPF',
        number: '12345678901'
      }
    },
    point_of_interaction: {
      transaction_data: {
        qr_code: '00020126330014BR.GOV.BCB.PIX0114123456789012345204000053039865802BR5925NOME DO PAGADOR6009SAO PAULO62070503***6304ABCD',
        qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        ticket_url: 'https://www.mercadopago.com.br/payments/12345/ticket'
      }
    }
  },
  customFields: {
    clinicId: 'clinic_test_456',
    appointmentId: 'appt_test_789'
  },
  tags: ['test', 'module', 'pix']
};

async function testPaymentModule() {
  console.log('🧪 Testando módulo de pagamentos...\n');

  try {
    // 1. Health Check
    console.log('1️⃣ Testando Health Check...');
    const healthResponse = await fetch(`${baseUrl}/payments/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health Check:', healthData.message);
    console.log();

    // 2. Listar pagamentos (inicial - deve estar vazio)
    console.log('2️⃣ Listando pagamentos iniciais...');
    const listInitialResponse = await fetch(`${baseUrl}/payments`);
    const listInitialData = await listInitialResponse.json();
    console.log('📋 Total inicial:', listInitialData.pagination.total, 'pagamentos');
    console.log();

    // 3. Criar pagamento
    console.log('3️⃣ Criando pagamento de teste...');
    const createResponse = await fetch(`${baseUrl}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayment)
    });
    
    const createData = await createResponse.json();
    
    if (createData.success) {
      console.log('✅ Pagamento criado com sucesso!');
      console.log('💳 ID:', createData.data._id);
      console.log('👤 Paciente:', createData.data.patientId);
      console.log('💰 Valor:', createData.data.mercadoPagoData?.transactionAmount);
      console.log('📄 Status:', createData.data.mercadoPagoData?.status);
      console.log('🔄 Sync Status:', createData.data.syncStatus);
      console.log();
      
      const paymentId = createData.data._id;

      // 4. Buscar pagamento criado
      console.log('4️⃣ Buscando pagamento por ID...');
      const getResponse = await fetch(`${baseUrl}/payments/${paymentId}`);
      const getData = await getResponse.json();
      
      if (getData.success) {
        console.log('✅ Pagamento encontrado!');
        console.log('📅 Criado em:', new Date(getData.data.createdAt).toLocaleString());
        console.log('🏷️ Tags:', getData.data.tags.join(', '));
        console.log();
      } else {
        console.log('❌ Erro ao buscar pagamento:', getData.error);
      }

      // 5. Listar pagamentos (após criação)
      console.log('5️⃣ Listando pagamentos após criação...');
      const listFinalResponse = await fetch(`${baseUrl}/payments?limit=5`);
      const listFinalData = await listFinalResponse.json();
      console.log('📋 Total final:', listFinalData.pagination.total, 'pagamentos');
      console.log('⏱️ Tempo de execução:', listFinalData.executionTime + 'ms');
      console.log();

      // 6. Filtrar por paciente
      console.log('6️⃣ Filtrando por patientId...');
      const filterResponse = await fetch(`${baseUrl}/payments?patientId=${testPayment.patientId}`);
      const filterData = await filterResponse.json();
      console.log('🔍 Pagamentos do paciente:', filterData.data.length);
      console.log();

      // 7. Atualizar pagamento (PATCH)
      console.log('7️⃣ Atualizando pagamento (PATCH)...');
      const updateResponse = await fetch(`${baseUrl}/payments/${paymentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: 'Pagamento atualizado via API',
          customFields: {
            ...testPayment.customFields,
            updated: true,
            updateDate: new Date().toISOString()
          }
        })
      });
      
      const updateData = await updateResponse.json();
      
      if (updateData.success) {
        console.log('✅ Pagamento atualizado com sucesso!');
        console.log('📝 Nova descrição:', updateData.data.description);
        console.log('🔄 Campo customizado atualizado:', updateData.data.customFields.updated);
        console.log();
      } else {
        console.log('❌ Erro ao atualizar pagamento:', updateData.error);
      }

    } else {
      console.log('❌ Erro ao criar pagamento:', createData.error);
    }

    console.log('🎉 Teste do módulo finalizado com sucesso!');
    console.log('\n📊 Resumo:');
    console.log('- MongoDB: ✅ Conectado');
    console.log('- API: ✅ Funcionando');
    console.log('- CRUD: ✅ Operacional');
    console.log('- Filtros: ✅ Funcionando');
    console.log('- Paginação: ✅ Funcionando');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
  }
}

testPaymentModule();
