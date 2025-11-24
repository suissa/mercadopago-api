# 🔧 Solução: Botão de Pagamento Não Aparece

## 🚨 Problema
Você está na página de pagamento do Mercado Pago, escolhe as parcelas, mas o botão "Pagar" não aparece.

## ✅ Soluções Mais Comuns

### 1. **Problemas com Javascript/Browser**
```bash
# Limpe o cache do navegador
Ctrl + Shift + R (ou Ctrl + F5)
```

### 2. **Dados de Teste Incompletos**
Verifique se está usando os dados corretos do usuário teste:

**🇧🇷 Brasil (MLB):**
- **Email**: `test_user_123456@testuser.com`
- **Senha**: `qatest123`
- **CPF**: `11144477735`

### 3. **Navegador Privado/Incógnito**
- Abra uma nova aba privada/incógnita
- Acesse o link de pagamento novamente
- Teste com outro navegador (Chrome, Firefox, Safari)

### 4. **Verificar Console do Navegador**
```javascript
// Abra F12 > Console e veja se há erros
// Procure por erros como:
- "Script blocked"
- "Network error"
- "Payment method error"
```

### 5. **Modo Mobile**
Se estiver no desktop, teste no mobile:
- Abra as ferramentas de desenvolvedor (F12)
- Ative o modo mobile (ícone de celular)
- Recarregue a página

### 6. **Verificar a Preferência**
Verifique se sua preferência está configurada corretamente:

```javascript
// Execute no seu script de teste
node teste-preferencia-simples.mjs
```

### 7. **URLs de Retorno**
Configure URLs de retorno válidas na preferência:

```javascript
const preference = new Preference(client);

preference.create({
  body: {
    items: [
      {
        title: 'Meu produto',
        quantity: 1,
        unit_price: 2000
      }
    ],
    back_urls: {
      success: "https://seusite.com/success",
      failure: "https://seusite.com/failure", 
      pending: "https://seusite.com/pending"
    },
    auto_return: "approved"
  }
})
```

### 8. **Solução Específica para Sandbox**
No ambiente de teste, às vezes o botão não aparece por questões de cache:

1. **Saia da conta teste**
2. **Limpe todos os cookies** do mercadopago.com
3. **Entre novamente** com as credenciais de teste
4. **Acesse o link** da preferência novamente

### 9. **Verificar Status da Preferência**
```bash
# Teste se a preferência está ativa
curl -X GET \
  'https://api.mercadopago.com/checkout/preferences/SEU_PREFERENCE_ID' \
  -H 'Authorization: Bearer SEU_ACCESS_TOKEN'
```

### 10. **Recriar a Preferência**
Se nada funcionar, recrie a preferência:

```bash
# Execute o script novamente
node script-preferencia.mjs
```

## 🔍 Debugging Avançado

### Console Javascript
```javascript
// Rode no console do navegador
console.log('MP object:', window.MP);
console.log('Payment methods:', window.paymentMethods);

// Verifique se há elementos hidden
document.querySelectorAll('[style*="display: none"]').forEach(el => {
    console.log('Hidden element:', el);
});
```

### Verificar Network
1. F12 > Network
2. Recarregue a página
3. Procure por requisições com status 400/500
4. Verifique se todas as APIs do MP carregaram

## 📱 Teste Completo

### Passo a Passo:
1. **Navegador privado** ✅
2. **Credenciais corretas** ✅
3. **URL válida** ✅
4. **Javascript habilitado** ✅
5. **Sem adblockers** ✅

### Se AINDA não funcionar:
```bash
# Recrie tudo do zero
rm .env 2>/dev/null
cp env.example .env
# Configure suas credenciais
node script-preferencia.mjs
```

## 🆘 Último Recurso

Se mesmo assim não funcionar, pode ser:
- **Problema temporário** do Mercado Pago Sandbox
- **Credenciais de teste inválidas**
- **Conta de teste bloqueada**

### Solução:
1. Aguarde 10-15 minutos
2. Tente com **outro usuário de teste**
3. Verifique no [painel do MP](https://www.mercadopago.com.br/developers/panel) se suas credenciais estão ativas

---

## 📞 Links Úteis
- [Documentação MP](https://www.mercadopago.com/developers/pt/docs)
- [Status do Sistema](https://status.mercadopago.com/)
- [Suporte Técnico](https://www.mercadopago.com.br/developers/pt/support)
