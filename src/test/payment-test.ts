import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Carregar variáveis de ambiente
dotenv.config();

interface TestResult {
  route: string;
  success: boolean;
  status: number;
  data?: any;
  error?: string;
  duration: number;
}

class PaymentTester {
  private baseUrl: string;
  private results: TestResult[] = [];

  constructor() {
    this.baseUrl = `http://localhost:${process.env.PORT || 4004}`;
  }

  private async makeRequest(url: string, method: string, body?: any): Promise<{ status: number; data: any; duration: number }> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();
      const duration = Date.now() - startTime;

      return {
        status: response.status,
        data,
        duration
      };
    } catch (error: any) {
      const duration = Date.now() - startTime;
      throw {
        message: error.message,
        duration
      };
    }
  }

  async testHealthCheck(): Promise<void> {
    console.log('🔍 Testando health check...');
    
    try {
      const result = await this.makeRequest(`${this.baseUrl}/health`, 'GET');
      
      this.results.push({
        route: 'GET /health',
        success: result.status === 200,
        status: result.status,
        data: result.data,
        duration: result.duration
      });

      if (result.status === 200) {
        console.log('✅ Health check passou');
      } else {
        console.log('❌ Health check falhou');
      }
    } catch (error: any) {
      this.results.push({
        route: 'GET /health',
        success: false,
        status: 0,
        error: error.message,
        duration: error.duration || 0
      });
      console.log('❌ Erro no health check:', error.message);
    }
  }

  async testPixPayment(): Promise<void> {
    console.log('🔍 Testando pagamento PIX...');

    const pixPayload = {
      transaction_amount: 100.00,
      description: 'Pagamento de teste PIX',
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
      notification_url: 'https://webhook.site/your-webhook-url'
    };

    try {
      const result = await this.makeRequest(`${this.baseUrl}/payment/pix`, 'POST', pixPayload);
      
      this.results.push({
        route: 'POST /payment/pix',
        success: result.status === 200,
        status: result.status,
        data: result.data,
        duration: result.duration
      });

      if (result.status === 200 && result.data.success) {
        console.log('✅ Pagamento PIX criado com sucesso');
        console.log(`   ID: ${result.data.data?.id}`);
        console.log(`   Status: ${result.data.data?.status}`);
        if (result.data.data?.point_of_interaction?.transaction_data?.qr_code) {
          console.log('   🔗 QR Code PIX gerado');
        }
      } else {
        console.log('❌ Falha ao criar pagamento PIX');
        console.log('   Resposta:', JSON.stringify(result.data, null, 2));
      }
    } catch (error: any) {
      this.results.push({
        route: 'POST /payment/pix',
        success: false,
        status: 0,
        error: error.message,
        duration: error.duration || 0
      });
      console.log('❌ Erro no pagamento PIX:', error.message);
    }
  }

  async testCreditCardPayment(): Promise<void> {
    console.log('🔍 Testando pagamento cartão de crédito...');

    // Nota: Este é um token de teste - em produção use tokens reais do Mercado Pago
    const creditCardPayload = {
      transaction_amount: 150.00,
      token: 'ae4e50b2a8f3h6d4f1c2d4f8a9b0c1d2',  // Token de teste
      description: 'Pagamento de teste cartão de crédito',
      installments: 1,
      payment_method_id: 'visa',
      issuer_id: '25',
      payer: {
        email: 'test@test.com',
        identification: {
          type: 'CPF',
          number: '19119119100'
        }
      },
      external_reference: `card_test_${Date.now()}`,
      notification_url: 'https://webhook.site/your-webhook-url'
    };

    try {
      const result = await this.makeRequest(`${this.baseUrl}/payment/creditcard`, 'POST', creditCardPayload);
      
      this.results.push({
        route: 'POST /payment/creditcard',
        success: result.status === 200,
        status: result.status,
        data: result.data,
        duration: result.duration
      });

      if (result.status === 200 && result.data.success) {
        console.log('✅ Pagamento cartão criado com sucesso');
        console.log(`   ID: ${result.data.data?.id}`);
        console.log(`   Status: ${result.data.data?.status}`);
        console.log(`   Parcelas: ${result.data.data?.installments}`);
      } else {
        console.log('❌ Falha ao criar pagamento cartão');
        console.log('   Resposta:', JSON.stringify(result.data, null, 2));
      }
    } catch (error: any) {
      this.results.push({
        route: 'POST /payment/creditcard',
        success: false,
        status: 0,
        error: error.message,
        duration: error.duration || 0
      });
      console.log('❌ Erro no pagamento cartão:', error.message);
    }
  }

  generateReport(): void {
    console.log('\n📊 RELATÓRIO DE TESTES');
    console.log('========================');
    
    const totalTests = this.results.length;
    const successfulTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - successfulTests;
    
    console.log(`Total de testes: ${totalTests}`);
    console.log(`Sucessos: ${successfulTests}`);
    console.log(`Falhas: ${failedTests}`);
    console.log(`Taxa de sucesso: ${((successfulTests / totalTests) * 100).toFixed(1)}%`);
    
    console.log('\nDetalhes dos testes:');
    this.results.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      console.log(`${index + 1}. ${status} ${result.route} - ${result.duration}ms`);
      
      if (!result.success) {
        console.log(`   Erro: ${result.error || 'Status ' + result.status}`);
        if (result.data?.error) {
          console.log(`   Detalhes: ${result.data.error.message}`);
        }
      }
    });

    // Gerar relatório HTML
    this.generateHtmlReport();
  }

  private generateHtmlReport(): void {
    const timestamp = new Date().toISOString();
    const totalTests = this.results.length;
    const successfulTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - successfulTests;
    const successRate = ((successfulTests / totalTests) * 100).toFixed(1);

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório de Testes - API Mercado Pago</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: #fff;
            padding: 20px;
            max-width: 1200px;
            margin: 0 auto;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding-bottom: 20px;
            border-bottom: 1px solid #eee;
        }
        
        .header h1 {
            color: #2d3748;
            margin-bottom: 10px;
            font-weight: 600;
        }
        
        .timestamp {
            color: #666;
            font-size: 14px;
        }
        
        .summary {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .summary-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border: 1px solid #e9ecef;
            text-align: center;
        }
        
        .summary-card h3 {
            color: #495057;
            margin-bottom: 10px;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .summary-card .value {
            font-size: 24px;
            font-weight: 600;
            color: #2d3748;
        }
        
        .success { color: #28a745; }
        .error { color: #dc3545; }
        .info { color: #007bff; }
        
        .tests-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
            background: #fff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        .tests-table th,
        .tests-table td {
            padding: 12px 16px;
            text-align: left;
            border-bottom: 1px solid #eee;
        }
        
        .tests-table th {
            background: #f8f9fa;
            font-weight: 600;
            color: #495057;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .tests-table tr:hover {
            background: #f8f9fa;
        }
        
        .status-icon {
            font-size: 18px;
        }
        
        .route {
            font-family: 'Consolas', 'Monaco', monospace;
            background: #f1f3f4;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 13px;
        }
        
        .duration {
            color: #666;
            font-size: 13px;
        }
        
        .error-details {
            background: #fff5f5;
            border: 1px solid #fed7d7;
            border-radius: 4px;
            padding: 8px 12px;
            margin-top: 8px;
            font-size: 12px;
            color: #c53030;
        }
        
        @media (max-width: 768px) {
            body {
                padding: 10px;
            }
            
            .summary {
                grid-template-columns: 1fr;
            }
            
            .tests-table {
                font-size: 14px;
            }
            
            .tests-table th,
            .tests-table td {
                padding: 8px 12px;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📊 Relatório de Testes - API Mercado Pago</h1>
        <div class="timestamp">Executado em: ${timestamp}</div>
    </div>
    
    <div class="summary">
        <div class="summary-card">
            <h3>Total de Testes</h3>
            <div class="value info">${totalTests}</div>
        </div>
        <div class="summary-card">
            <h3>Sucessos</h3>
            <div class="value success">${successfulTests}</div>
        </div>
        <div class="summary-card">
            <h3>Falhas</h3>
            <div class="value error">${failedTests}</div>
        </div>
        <div class="summary-card">
            <h3>Taxa de Sucesso</h3>
            <div class="value ${successRate === '100.0' ? 'success' : failedTests > 0 ? 'error' : 'info'}">${successRate}%</div>
        </div>
    </div>
    
    <table class="tests-table">
        <thead>
            <tr>
                <th>Status</th>
                <th>Rota</th>
                <th>Duração</th>
                <th>Detalhes</th>
            </tr>
        </thead>
        <tbody>
            ${this.results.map((result, index) => `
                <tr>
                    <td>
                        <span class="status-icon ${result.success ? 'success' : 'error'}">
                            ${result.success ? '✅' : '❌'}
                        </span>
                    </td>
                    <td>
                        <span class="route">${result.route}</span>
                    </td>
                    <td>
                        <span class="duration">${result.duration}ms</span>
                    </td>
                    <td>
                        ${result.success 
                            ? `<span class="success">HTTP ${result.status}</span>`
                            : `<span class="error">HTTP ${result.status || 0}</span>
                               ${result.error ? `
                                 <div class="error-details">
                                   <strong>Erro:</strong> ${result.error}<br>
                                   ${result.data?.error?.message ? `<strong>Detalhes:</strong> ${result.data.error.message}` : ''}
                                 </div>
                               ` : ''}`
                        }
                    </td>
                </tr>
            `).join('')}
        </tbody>
    </table>
    
    <div style="text-align: center; color: #666; font-size: 12px; margin-top: 40px;">
        Relatório gerado automaticamente pela API de Testes Mercado Pago
    </div>
</body>
</html>`;

    // Salvar relatório HTML
    const fs = require('fs');
    const path = require('path');
    
    const reportsDir = path.join(process.cwd(), 'docs');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    const reportPath = path.join(reportsDir, `test-report-${Date.now()}.html`);
    fs.writeFileSync(reportPath, html);
    
    console.log(`\n📄 Relatório HTML gerado: ${reportPath}`);
  }

  async runAllTests(): Promise<void> {
    console.log('🚀 Iniciando testes da API Mercado Pago\n');
    
    // Verificar se as variáveis de ambiente estão configuradas
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.MERCADOPAGO_ACCESS_TOKEN === 'YOUR_ACCESS_TOKEN_HERE') {
      console.log('⚠️  AVISO: MERCADOPAGO_ACCESS_TOKEN não configurado. Os testes de pagamento podem falhar.');
      console.log('   Configure suas credenciais no arquivo .env\n');
    }

    await this.testHealthCheck();
    await this.testPixPayment();
    await this.testCreditCardPayment();
    
    this.generateReport();
  }
}

// Executar testes
const tester = new PaymentTester();
tester.runAllTests().catch(console.error);
