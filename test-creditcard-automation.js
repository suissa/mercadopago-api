const { CreditCardAutomation } = require('./creditcard-automation.js');

/**
 * 🧪 Script de Teste - Automação de Cartão de Crédito
 * 
 * Este é um exemplo de como usar a classe CreditCardAutomation
 * para automatizar o preenchimento do formulário de cartão.
 */

async function testCreditCardAutomation() {
    console.log('🧪 Iniciando teste de automação...');
    
    const automation = new CreditCardAutomation();
    
    try {
        // ⚠️ CONFIGURE OS DADOS DO CARTÃO AQUI
        // Use cartões de teste do Mercado Pago
        automation.setCardData({
            number: '4509953566233704', // Visa de teste
            month: '11',                // Novembro
            year: '25',                 // 2025
            cvv: '123'                  // CVV de teste
        });
        
        console.log('🚀 Executando automação...');
        await automation.run();
        
        console.log('✅ Teste concluído com sucesso!');
        
    } catch (error) {
        console.error('❌ Erro no teste:', error.message);
    } finally {
        await automation.close();
    }
}

// Executar teste
testCreditCardAutomation();
