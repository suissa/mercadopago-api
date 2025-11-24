import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Carregar variáveis de ambiente
dotenv.config();

interface PixTestResult {
  success: boolean;
  data?: any;
  error?: string;
  duration: number;
}

class PixTester {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `http://localhost:${process.env.PORT || 4004}`;
  }

  private async makePixPayment(paymentData: any): Promise<PixTestResult> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.baseUrl}/payment/pix`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      });

      const data = await response.json();
      const duration = Date.now() - startTime;

      return {
        success: response.status === 200 && (data as any).success,
        data: data,
        duration
      };
    } catch (error: any) {
      const duration = Date.now() - startTime;
      return {
        success: false,
        error: error.message,
        duration
      };
    }
  }

  async testPixPayment(): Promise<void> {
    console.log('🔍 Testando pagamento PIX...\n');

    const pixPayload = {
      transaction_amount: 100.00,
      description: 'Pagamento PIX via script de teste',
      payer: {
        email: 'test@test.com',
        first_name: 'Test',
        last_name: 'User',
        identification: {
          type: 'CPF',
          number: '19119119100'
        }
      },
      external_reference: `pix_test_${Date.now()}`,
      notification_url: 'https://webhook.site/unique-id'
    };

    console.log('📤 Enviando requisição PIX:');
    console.log(JSON.stringify(pixPayload, null, 2));
    console.log('\n⏳ Processando...\n');

    const result = await this.makePixPayment(pixPayload);

    if (result.success && result.data?.success) {
      console.log('✅ SUCESSO - Pagamento PIX criado!');
      console.log(`   🆔 ID do Pagamento: ${result.data.data?.id}`);
      console.log(`   📊 Status: ${result.data.data?.status}`);
      console.log(`   💰 Valor: R$ ${result.data.data?.transaction_amount}`);
      console.log(`   📅 Data: ${result.data.data?.date_created}`);
      console.log(`   ⏱️  Tempo de resposta: ${result.duration}ms`);
      
      if (result.data.data?.point_of_interaction?.transaction_data?.qr_code) {
        console.log('\n📱 PIX COPIA E COLA:');
        console.log(result.data.data.point_of_interaction.transaction_data.qr_code);
      }
      
      if (result.data.data?.point_of_interaction?.transaction_data?.qr_code_base64) {
        console.log('\n🖼️  QR Code Base64 disponível (use para gerar imagem)');
      }
      
      if (result.data.data?.point_of_interaction?.transaction_data?.ticket_url) {
        console.log(`\n🔗 URL do comprovante: ${result.data.data.point_of_interaction.transaction_data.ticket_url}`);
      }
    } else {
      console.log('❌ ERRO - Falha ao criar pagamento PIX');
      console.log(`   ⏱️  Tempo de resposta: ${result.duration}ms`);
      
      if (result.error) {
        console.log(`   🚨 Erro: ${result.error}`);
      }
      
      if (result.data?.error) {
        console.log(`   📋 Detalhes: ${result.data.error.message}`);
        console.log(`   🔢 Status: ${result.data.error.status}`);
        
        if (result.data.error.cause) {
          console.log('   📄 Causas:');
          result.data.error.cause.forEach((cause: any, index: number) => {
            console.log(`     ${index + 1}. ${cause.code}: ${cause.description}`);
          });
        }
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('💡 DICAS PARA USAR O PIX:');
    console.log('='.repeat(60));
    console.log('1. Use o QR Code gerado em um app bancário');
    console.log('2. O pagamento fica pendente até ser aprovado');
    console.log('3. Configure webhooks para receber notificações');
    console.log('4. Use credenciais de produção para pagamentos reais');
    console.log('='.repeat(60));
  }

  async testWithCustomAmount(amount: number, description?: string): Promise<void> {
    console.log(`\n🎯 Testando PIX com valor personalizado: R$ ${amount}`);
    
    const pixPayload = {
      transaction_amount: amount,
      description: description || `Pagamento PIX personalizado - R$ ${amount}`,
      payer: {
        email: 'test@test.com',
        first_name: 'Test',
        last_name: 'User',
        identification: {
          type: 'CPF',
          number: '19119119100'
        }
      },
      external_reference: `pix_custom_${Date.now()}`
    };

    const result = await this.makePixPayment(pixPayload);

    if (result.success && result.data?.success) {
      console.log(`✅ PIX de R$ ${amount} criado com sucesso!`);
      console.log(`   🆔 ID: ${result.data.data?.id}`);
      console.log(`   📊 Status: ${result.data.data?.status}`);
    } else {
      console.log(`❌ Erro ao criar PIX de R$ ${amount}`);
      if (result.data?.error) {
        console.log(`   📋 Erro: ${result.data.error.message}`);
      }
    }
  }
}

// Executar teste
async function runPixTest() {
  console.log('🚀 SCRIPT DE TESTE PIX - MERCADO PAGO');
  console.log('=====================================\n');
  
  // Verificar se as credenciais estão configuradas
  if (!process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.MERCADOPAGO_ACCESS_TOKEN === 'YOUR_ACCESS_TOKEN_HERE') {
    console.log('⚠️  AVISO: MERCADOPAGO_ACCESS_TOKEN não configurado!');
    console.log('   Configure suas credenciais no arquivo .env\n');
  }

  const tester = new PixTester();
  
  // Teste principal
  await tester.testPixPayment();
  
  // Testes com valores personalizados (comentado por padrão)
  // await tester.testWithCustomAmount(50.00, 'Teste PIX R$ 50');
  // await tester.testWithCustomAmount(250.00, 'Teste PIX R$ 250');
  
  console.log('\n🎯 Teste PIX concluído!');
}

// Executar se for chamado diretamente
if (require.main === module) {
  runPixTest().catch(console.error);
}

export { PixTester };
