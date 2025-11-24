const { chromium } = require('@playwright/test');

/**
 * 🤖 Script de Automação - Formulário de Cartão de Crédito
 * 
 * Este script automatiza o preenchimento do formulário de cartão de crédito
 * usando Playwright para interagir com os campos do Mercado Pago SDK.
 * 
 * Campos automatizados:
 * - Número do cartão (#form-checkout__cardNumber)
 * - Mês de expiração (#form-checkout__expirationMonth)
 * - Ano de expiração (#form-checkout__expirationYear)
 * - Código de segurança (#form-checkout__securityCode)
 * - Botão de pagamento (#card-button)
 */

class CreditCardAutomation {
    constructor() {
        this.browser = null;
        this.page = null;
        this.cardData = {
            number: '5031 4332 1540 6351',
            month: '11',
            year: '30',
            cvv: '123'
        };
    }

    /**
     * Configura os dados do cartão de crédito
     * @param {Object} cardData - Dados do cartão
     * @param {string} cardData.number - Número do cartão
     * @param {string} cardData.month - Mês de expiração (MM)
     * @param {string} cardData.year - Ano de expiração (AA)
     * @param {string} cardData.cvv - Código de segurança
     */
    setCardData(cardData) {
        this.cardData = { ...cardData };
        console.log('💳 Dados do cartão configurados:', {
            number: this.maskCardNumber(cardData.number),
            month: cardData.month,
            year: cardData.year,
            cvv: '***'
        });
    }

    /**
     * Mascara o número do cartão para exibição segura
     * @param {string} cardNumber - Número do cartão
     * @returns {string} Número mascarado
     */
    maskCardNumber(cardNumber) {
        if (!cardNumber || cardNumber.length < 8) return '****';
        return cardNumber.slice(0, 4) + ' **** **** ' + cardNumber.slice(-4);
    }

    /**
     * Inicializa o navegador e a página
     */
    async initialize() {
        console.log('🚀 Iniciando automação do formulário de cartão...');
        
        this.browser = await chromium.launch({ 
            headless: false, // Mostra o navegador para debug
            slowMo: 1000 // Adiciona delay entre ações para visualização
        });
        
        this.page = await this.browser.newPage();
        
        // Configurar viewport
        await this.page.setViewportSize({ width: 1280, height: 720 });
        
        console.log('✅ Navegador inicializado');
    }

    /**
     * Navega para a página do formulário
     * @param {string} url - URL do formulário
     */
    async navigateToForm(url = 'http://localhost:4004/form/creditcard/a8928fff-b9b1-4b0e-b6e0-93009807319b') {
        console.log(`🌐 Navegando para: ${url}`);
        
        try {
            await this.page.goto(url, { 
                waitUntil: 'networkidle',
                timeout: 30000 
            });
            
            console.log('✅ Página carregada com sucesso');
            
            // Aguardar o SDK do Mercado Pago carregar
            await this.page.waitForSelector('#form-checkout__cardNumber', { 
                timeout: 10000 
            });
            
            console.log('✅ SDK do Mercado Pago carregado');
            
        } catch (error) {
            console.error('❌ Erro ao carregar a página:', error.message);
            throw error;
        }
    }

    /**
     * Preenche o número do cartão
     */
    async fillCardNumber() {
        console.log('💳 Preenchendo número do cartão...');
        
        try {
            // Aguardar o campo estar disponível
            await this.page.waitForSelector('#form-checkout__cardNumber iframe', { 
                timeout: 10000 
            });
            
            // O campo do cartão é um iframe do Mercado Pago
            const cardNumberFrame = this.page.frameLocator('#form-checkout__cardNumber iframe');
            const cardNumberInput = cardNumberFrame.locator('input[name="cardNumber"]');
            
            // Limpar e preencher o campo
            await cardNumberInput.click();
            await cardNumberInput.fill('');
            await cardNumberInput.press(this.cardData.number, { delay: 100 });
            
            console.log('✅ Número do cartão preenchido');
            
            // Aguardar um pouco para o BIN ser processado
            await this.page.waitForTimeout(2000);
            
        } catch (error) {
            console.error('❌ Erro ao preencher número do cartão:', error.message);
            throw error;
        }
    }

    /**
     * Preenche o mês de expiração
     */
    async fillExpirationMonth() {
        console.log('📅 Preenchendo mês de expiração...');
        
        try {
            const monthFrame = this.page.frameLocator('#form-checkout__expirationMonth iframe');
            const monthInput = monthFrame.locator('input[name="expirationMonth"]');
            
            await monthInput.click();
            await monthInput.fill('');
            await monthInput.press(this.cardData.month, { delay: 100 });
            
            console.log('✅ Mês de expiração preenchido');
            
        } catch (error) {
            console.error('❌ Erro ao preencher mês de expiração:', error.message);
            throw error;
        }
    }

    /**
     * Preenche o ano de expiração
     */
    async fillExpirationYear() {
        console.log('📅 Preenchendo ano de expiração...');
        
        try {
            const yearFrame = this.page.frameLocator('#form-checkout__expirationYear iframe');
            const yearInput = yearFrame.locator('input[name="expirationYear"]');
            
            await yearInput.click();
            await yearInput.fill('');
            await yearInput.press(this.cardData.year, { delay: 100 });
            
            console.log('✅ Ano de expiração preenchido');
            
        } catch (error) {
            console.error('❌ Erro ao preencher ano de expiração:', error.message);
            throw error;
        }
    }

    /**
     * Preenche o código de segurança (CVV)
     */
    async fillSecurityCode() {
        console.log('🔒 Preenchendo código de segurança...');
        
        try {
            const cvvFrame = this.page.frameLocator('#form-checkout__securityCode iframe');
            const cvvInput = cvvFrame.locator('input[name="securityCode"]');
            
            await cvvInput.click();
            await cvvInput.fill('');
            await cvvInput.press(this.cardData.cvv, { delay: 100 });
            
            console.log('✅ Código de segurança preenchido');
            
        } catch (error) {
            console.error('❌ Erro ao preencher código de segurança:', error.message);
            throw error;
        }
    }

    /**
     * Clica no botão de pagamento
     */
    async clickPaymentButton() {
        console.log('🚀 Clicando no botão de pagamento...');
        
        try {
            const paymentButton = this.page.locator('#card-button');
            
            // Aguardar o botão estar habilitado
            await paymentButton.waitFor({ state: 'visible', timeout: 5000 });
            
            // Verificar se o botão está habilitado
            const isDisabled = await paymentButton.isDisabled();
            if (isDisabled) {
                console.log('⚠️ Botão está desabilitado, aguardando...');
                await this.page.waitForTimeout(3000);
            }
            
            await paymentButton.click();
            console.log('✅ Botão de pagamento clicado');
            
            // Aguardar o processamento
            await this.page.waitForTimeout(5000);
            
        } catch (error) {
            console.error('❌ Erro ao clicar no botão de pagamento:', error.message);
            throw error;
        }
    }

    /**
     * Executa todo o processo de automação
     * @param {string} url - URL do formulário (opcional)
     */
    async run(url) {
        try {
            console.log('🎯 Iniciando processo de automação completo...');
            
            // Verificar se os dados do cartão foram configurados
            if (!this.cardData.number || !this.cardData.month || !this.cardData.year || !this.cardData.cvv) {
                throw new Error('❌ Dados do cartão não configurados. Use setCardData() primeiro.');
            }
            
            await this.initialize();
            await this.navigateToForm(url);
            
            // Preencher campos na ordem correta
            await this.fillCardNumber();
            await this.fillExpirationMonth();
            await this.fillExpirationYear();
            await this.fillSecurityCode();
            
            // Aguardar um pouco antes de clicar no botão
            await this.page.waitForTimeout(2000);
            
            await this.clickPaymentButton();
            
            console.log('🎉 Automação concluída com sucesso!');
            
        } catch (error) {
            console.error('💥 Erro durante a automação:', error.message);
            throw error;
        }
    }

    /**
     * Captura screenshot da página
     * @param {string} filename - Nome do arquivo (opcional)
     */
    async takeScreenshot(filename = 'creditcard-form.png') {
        if (this.page) {
            await this.page.screenshot({ 
                path: filename, 
                fullPage: true 
            });
            console.log(`📸 Screenshot salvo: ${filename}`);
        }
    }

    /**
     * Fecha o navegador
     */
    async close() {
        if (this.browser) {
            await this.browser.close();
            console.log('🔒 Navegador fechado');
        }
    }
}

// Função principal para execução
async function main() {
    const automation = new CreditCardAutomation();
    
    try {
        // ⚠️ IMPORTANTE: Configure os dados do cartão aqui
        // Substitua pelos valores reais do cartão de teste
        automation.setCardData({
            number: '4509953566233704', // Cartão de teste Visa
            month: '11',                // Mês (MM)
            year: '25',                 // Ano (AA)
            cvv: '123'                  // CVV
        });
        
        // Executar automação
        await automation.run();
        
        // Aguardar um pouco para visualizar o resultado
        await automation.page.waitForTimeout(10000);
        
        // Capturar screenshot final
        await automation.takeScreenshot('creditcard-automation-result.png');
        
    } catch (error) {
        console.error('💥 Erro na execução:', error.message);
        
        // Capturar screenshot em caso de erro
        await automation.takeScreenshot('creditcard-automation-error.png');
        
    } finally {
        await automation.close();
    }
}

// Exportar a classe para uso em outros módulos
module.exports = { CreditCardAutomation };

// Executar se chamado diretamente
if (require.main === module) {
    console.log('🤖 Iniciando automação do formulário de cartão de crédito...');
    console.log('⚠️  Certifique-se de que o servidor está rodando em http://localhost:4004');
    console.log('⚠️  Configure os dados do cartão na função main() antes de executar');
    console.log('');
    
    main().catch(console.error);
}
