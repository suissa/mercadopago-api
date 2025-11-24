import { MercadoPagoConfig, Preference } from 'mercadopago';
import dotenv from 'dotenv';

dotenv.config();

const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
});

const preference = new Preference(client);

preference.create({
  body: {
    items: [
      {
        id: '1234567890',
        title: 'Meu produto',
        quantity: 1,
        unit_price: 2000
      }
    ],
  }
})
.then(result => {
  console.log('✅ Preferência criada!');
  console.log('🆔 ID:', result.id);
  console.log('🔗 Link de pagamento:', result.sandbox_init_point || result.init_point);
  console.log('💰 Valor: R$', result.items[0].unit_price / 100);
})
.catch(error => {
  console.error('❌ Erro:', error.message);
  console.error('Status:', error.status);
  if (error.cause) {
    console.error('Detalhes:', error.cause);
  }
});
