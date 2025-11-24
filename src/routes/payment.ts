import { FastifyInstance, FastifyPluginOptions, FastifyRequest, FastifyReply } from 'fastify';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import { PixPaymentRequest, CreditCardPaymentRequest, PaymentResponse, ApiResponse } from '../types/payment';
import { createPaymentService } from '../modules/payments/services/create';
import { IPaymentDocument } from '../modules/payments/interfaces';

export async function paymentRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  // Configurar cliente Mercado Pago
  const client = new MercadoPagoConfig({
    accessToken: 'TEST-4209958735294737-090208-4faaf7be6c57df4a83838e58a73ea8ca-86142715', //||process.env.MERCADOPAGO_ACCESS_TOKEN!,
    options: { timeout: 5000 }
  });

  const payment = new Payment(client);

  // Schema para validação do PIX
  const pixPaymentSchema = {
    type: 'object',
    required: ['transaction_amount', 'description', 'payer', 'patient_id'],
    properties: {
      transaction_amount: { type: 'number', minimum: 0.01 },
      description: { type: 'string', minLength: 1, maxLength: 600 },
      payer: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
          first_name: { type: 'string' },
          last_name: { type: 'string' },
          identification: {
            type: 'object',
            properties: {
              type: { type: 'string' },
              number: { type: 'string' }
            }
          }
        }
      },
      external_reference: { type: 'string' },
      notification_url: { type: 'string', format: 'uri' },
      patient_id: { type: 'string', minLength: 1 }
    }
  };

  // Schema para validação do cartão de crédito
  const creditCardPaymentSchema = {
    type: 'object',
    required: ['transaction_amount', 'token', 'description', 'installments', 'payment_method_id', 'payer'],
    properties: {
      transaction_amount: { type: 'number', minimum: 0.01 },
      token: { type: 'string', minLength: 1 },
      description: { type: 'string', minLength: 1, maxLength: 600 },
      installments: { type: 'integer', minimum: 1, maximum: 24 },
      payment_method_id: { type: 'string' },
      issuer_id: { type: 'string' },
      payer: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
          identification: {
            type: 'object',
            properties: {
              type: { type: 'string' },
              number: { type: 'string' }
            }
          }
        }
      },
      external_reference: { type: 'string' },
      notification_url: { type: 'string', format: 'uri' },
      patient_id: { type: 'string' },
      form_id: { type: 'string' }
    }
  };

  /**
   * Rota para pagamento via PIX
   */
  fastify.post<{ Body: PixPaymentRequest }>('/pix', {
    schema: {
      description: 'Criar pagamento via PIX',
      tags: ['Payment'],
      body: pixPaymentSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                status: { type: 'string' },
                status_detail: { type: 'string' },
                transaction_amount: { type: 'number' },
                payment_method_id: { type: 'string' },
                date_created: { type: 'string' },
                qr_code: { type: 'string' },
                qr_code_base64: { type: 'string' },
                ticket_url: { type: 'string' },
                payer: { type: 'object' },
                point_of_interaction: { type: 'object' },
                mongo_id: { type: 'string' },
                patient_id: { type: 'string' }
              }
            }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                message: { type: 'string' },
                status: { type: 'number' }
              }
            }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: PixPaymentRequest }>, reply: FastifyReply) => {
    try {
      const { patient_id, ...paymentData } = request.body;
      
      fastify.log.info(`Iniciando pagamento PIX - Valor: ${request.body.transaction_amount}, Paciente: ${patient_id}`);
      console.log("paymentData", paymentData);
      console.log("request.body", request.body);

      // Validar se patient_id foi fornecido
      if (!patient_id) {
        return reply.code(400).send({
          success: false,
          error: {
            message: 'patient_id é obrigatório para pagamentos PIX',
            status: 400
          }
        });
      }

      const body = {
        transaction_amount: paymentData.transaction_amount,
        description: paymentData.description,
        payment_method_id: 'pix',
        payer: {
          email: paymentData.payer.email,
          first_name: paymentData.payer.first_name,
          last_name: paymentData.payer.last_name,
          identification: paymentData.payer.identification
        },
        external_reference: paymentData.external_reference,
        notification_url: paymentData.notification_url
      };
      console.log("body", body);
      // Criar pagamento no Mercado Pago
      const mercadoPagoResult = await payment.create({ body });
      
      fastify.log.info(`Pagamento PIX criado no Mercado Pago - ID: ${mercadoPagoResult.id}, Status: ${mercadoPagoResult.status}`);
      console.log("PRINCIPAL mercadoPagoResult", mercadoPagoResult);
      // Preparar dados para salvar no MongoDB
      const mongoPaymentData: Partial<IPaymentDocument> = {
        patientId: patient_id,
        mercadoPagoData: {
          id: mercadoPagoResult.id || 0,
          dateCreated: new Date(mercadoPagoResult.date_created || new Date()),
          dateApproved: mercadoPagoResult.date_approved ? new Date(mercadoPagoResult.date_approved) : undefined,
          dateLastUpdated: new Date(mercadoPagoResult.date_last_updated || new Date()),
          moneyReleaseDate: mercadoPagoResult.money_release_date ? new Date(mercadoPagoResult.money_release_date) : undefined,
          operationType: mercadoPagoResult.operation_type,
          issuerId: mercadoPagoResult.issuer_id,
          paymentMethodId: mercadoPagoResult.payment_method_id,
          paymentTypeId: mercadoPagoResult.payment_type_id,
          status: (mercadoPagoResult.status as any) || 'pending',
          statusDetail: (mercadoPagoResult.status_detail as any) || 'pending_waiting_payment',
          currencyId: mercadoPagoResult.currency_id || 'BRL',
          description: mercadoPagoResult.description,
          liveMode: mercadoPagoResult.live_mode || false,
          sponsorId: mercadoPagoResult.sponsor_id?.toString(),
          authorizationCode: mercadoPagoResult.authorization_code,
          collectorId: mercadoPagoResult.collector_id,
          payer: {
            id: mercadoPagoResult.payer?.id,
            email: mercadoPagoResult.payer?.email || paymentData.payer.email,
            firstName: mercadoPagoResult.payer?.first_name,
            lastName: mercadoPagoResult.payer?.last_name,
            phone: mercadoPagoResult.payer?.phone,
            identification: mercadoPagoResult.payer?.identification ? {
              type: mercadoPagoResult.payer.identification.type || 'CPF',
              number: mercadoPagoResult.payer.identification.number || ''
            } : undefined,
            address: mercadoPagoResult.payer?.address ? {
              streetName: mercadoPagoResult.payer.address.street_name,
              streetNumber: mercadoPagoResult.payer.address.street_number?.toString(),
              zipCode: mercadoPagoResult.payer.address.zip_code,
              city: (mercadoPagoResult.payer.address as any).city_name,
              state: (mercadoPagoResult.payer.address as any).state_name,
              country: (mercadoPagoResult.payer.address as any).country_name
            } : undefined
          },
          metadata: mercadoPagoResult.metadata,
          order: mercadoPagoResult.order,
          externalReference: mercadoPagoResult.external_reference,
          transactionAmount: mercadoPagoResult.transaction_amount || 0,
          transactionAmountRefunded: mercadoPagoResult.transaction_amount_refunded || 0,
          couponAmount: mercadoPagoResult.coupon_amount || 0,
          differentialPricingId: mercadoPagoResult.differential_pricing_id,
          deductionSchema: mercadoPagoResult.deduction_schema,
          transactionDetails: mercadoPagoResult.transaction_details ? {
            netReceivedAmount: mercadoPagoResult.transaction_details.net_received_amount,
            totalPaidAmount: mercadoPagoResult.transaction_details.total_paid_amount,
            overpaidAmount: mercadoPagoResult.transaction_details.overpaid_amount,
            externalResourceUrl: mercadoPagoResult.transaction_details.external_resource_url,
            installmentAmount: mercadoPagoResult.transaction_details.installment_amount,
            financialInstitution: mercadoPagoResult.transaction_details.financial_institution,
            paymentMethodReferenceId: mercadoPagoResult.transaction_details.payment_method_reference_id,
            payableDeduction: mercadoPagoResult.transaction_details.payable_deferral_period ? parseFloat(mercadoPagoResult.transaction_details.payable_deferral_period) : undefined,
            payableGross: undefined,
            payableNet: undefined,
            verificationType: undefined,
            verificationCodeUrl: undefined,
            bankTransferId: undefined,
            bankInfo: undefined
          } : undefined,
          feeDetails: mercadoPagoResult.fee_details,
          captured: mercadoPagoResult.captured || true,
          binaryMode: mercadoPagoResult.binary_mode || false,
          callForAuthorizeId: mercadoPagoResult.call_for_authorize_id,
          statementDescriptor: mercadoPagoResult.statement_descriptor,
          installments: mercadoPagoResult.installments || 1,
          card: mercadoPagoResult.card,
          notificationUrl: mercadoPagoResult.notification_url,
          refunds: mercadoPagoResult.refunds,
          processingMode: mercadoPagoResult.processing_mode,
          merchantAccountId: mercadoPagoResult.merchant_account_id,
          acquirer: (mercadoPagoResult as any).acquirer,
          merchantNumber: (mercadoPagoResult as any).merchant_number,
          pointOfInteraction: mercadoPagoResult.point_of_interaction
        },
        serviceType: 'pix_payment',
        serviceDescription: paymentData.description,
        internalReference: `PIX_${patient_id}_${mercadoPagoResult.id}`,
        notes: `Pagamento via PIX - Paciente: ${patient_id}`,
        tags: ['pix', 'instant_payment'],
        customFields: {
          originalRequest: {
            transaction_amount: paymentData.transaction_amount,
            payment_method_id: 'pix'
          }
        },
        syncStatus: 'synced',
        createdBy: 'pix_form'
      };

      // Salvar no MongoDB usando o service
      const mongoResult = await createPaymentService(mongoPaymentData, { autoProcess: true });
      
      if (!mongoResult.success) {
        const errorMsg = mongoResult.error?.message || 'Erro desconhecido';
        fastify.log.error(`Erro ao salvar pagamento PIX no MongoDB: ${errorMsg}`);
        // Mesmo com erro no MongoDB, retornamos sucesso do Mercado Pago
        // pois o pagamento foi processado com sucesso
      } else {
        fastify.log.info(`Pagamento PIX salvo no MongoDB - ID: ${mongoResult.data?.id}`);
      }

      // Resposta com dados do Mercado Pago (compatibilidade com frontend)
      const response: ApiResponse<any> = {
        success: true,
        data: {
          id: mercadoPagoResult.id,
          status: mercadoPagoResult.status,
          status_detail: mercadoPagoResult.status_detail,
          transaction_amount: mercadoPagoResult.transaction_amount,
          payment_method_id: mercadoPagoResult.payment_method_id,
          date_created: mercadoPagoResult.date_created,
          // Dados específicos do PIX - CAMPOS PRINCIPAIS
          qr_code: mercadoPagoResult.point_of_interaction?.transaction_data?.qr_code || null,
          qr_code_base64: mercadoPagoResult.point_of_interaction?.transaction_data?.qr_code_base64 || null,
          ticket_url: mercadoPagoResult.point_of_interaction?.transaction_data?.ticket_url || null,
          // Dados do pagador
          payer: mercadoPagoResult.payer,
          // Dados completos do point_of_interaction (para compatibilidade)
          point_of_interaction: mercadoPagoResult.point_of_interaction,
          // Dados adicionais do MongoDB se disponível
          mongo_id: mongoResult.data?.id,
          patient_id: patient_id
        }
      };

      return reply.code(200).send(response);
    } catch (error: any) {
      fastify.log.error('Erro ao criar pagamento PIX', error);
      console.log("PRINCIPAL error", error);
      const response: ApiResponse<never> = {
        success: false,
        error: {
          message: error.message || 'Erro interno do servidor',
          error: error.name || 'InternalError',
          status: error.status || 500,
          cause: error.cause
        }
      };
      console.log("response", response);
      return reply.code(error.status || 500).send(response);
    }
  });

  /**
   * Rota para pagamento via cartão de crédito
   */
  fastify.post<{ Body: CreditCardPaymentRequest }>('/creditcard', {
    schema: {
      description: 'Criar pagamento via cartão de crédito',
      tags: ['Payment'],
      body: creditCardPaymentSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                status: { type: 'string' },
                status_detail: { type: 'string' },
                transaction_amount: { type: 'number' },
                payment_method_id: { type: 'string' },
                installments: { type: 'number' },
                date_created: { type: 'string' }
              }
            }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                message: { type: 'string' },
                status: { type: 'number' }
              }
            }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: CreditCardPaymentRequest }>, reply: FastifyReply) => {
    try {
      const { patient_id, form_id, ...paymentData } = request.body;
      
      fastify.log.info(`Iniciando pagamento cartão - Valor: ${request.body.transaction_amount}, Parcelas: ${request.body.installments}, Paciente: ${patient_id}`);

      // Validar se patient_id e form_id foram fornecidos
      if (!patient_id) {
        return reply.code(400).send({
          success: false,
          error: {
            message: 'patient_id é obrigatório para pagamentos de cartão',
            status: 400
          }
        });
      }
      console.log("paymentData", paymentData);
      const body = {
        transaction_amount: paymentData.transaction_amount,
        token: paymentData.token,
        description: paymentData.description,
        installments: paymentData.installments,
        payment_method_id: paymentData.payment_method_id,
        issuer_id: paymentData.issuer_id ? parseInt(paymentData.issuer_id) : undefined,
        payer: {
          email: paymentData.payer.email,
          identification: paymentData.payer.identification
        },
        external_reference: paymentData.external_reference,
        notification_url: paymentData.notification_url
      };
      console.log("body", body);
      // Criar pagamento no Mercado Pago
      const mercadoPagoResult = await payment.create({ body });
      
      fastify.log.info(`Pagamento cartão criado no Mercado Pago - ID: ${mercadoPagoResult.id}, Status: ${mercadoPagoResult.status}`);
      console.log("mercadoPagoResult", mercadoPagoResult);
      // Preparar dados para salvar no MongoDB
      const mongoPaymentData: Partial<IPaymentDocument> = {
        patientId: patient_id,
        mercadoPagoData: {
          id: mercadoPagoResult.id || 0,
          dateCreated: new Date(mercadoPagoResult.date_created || new Date()),
          dateApproved: mercadoPagoResult.date_approved ? new Date(mercadoPagoResult.date_approved) : undefined,
          dateLastUpdated: new Date(mercadoPagoResult.date_last_updated || new Date()),
          moneyReleaseDate: mercadoPagoResult.money_release_date ? new Date(mercadoPagoResult.money_release_date) : undefined,
          operationType: mercadoPagoResult.operation_type,
          issuerId: mercadoPagoResult.issuer_id,
          paymentMethodId: mercadoPagoResult.payment_method_id,
          paymentTypeId: mercadoPagoResult.payment_type_id,
          status: (mercadoPagoResult.status as any) || 'pending',
          statusDetail: (mercadoPagoResult.status_detail as any) || 'pending_waiting_payment',
          currencyId: mercadoPagoResult.currency_id || 'BRL',
          description: mercadoPagoResult.description,
          liveMode: mercadoPagoResult.live_mode || false,
          sponsorId: mercadoPagoResult.sponsor_id?.toString(),
          authorizationCode: mercadoPagoResult.authorization_code,
          collectorId: mercadoPagoResult.collector_id,
          payer: {
            id: mercadoPagoResult.payer?.id,
            email: mercadoPagoResult.payer?.email || paymentData.payer.email,
            firstName: mercadoPagoResult.payer?.first_name,
            lastName: mercadoPagoResult.payer?.last_name,
            phone: mercadoPagoResult.payer?.phone,
            identification: mercadoPagoResult.payer?.identification ? {
              type: mercadoPagoResult.payer.identification.type || 'CPF',
              number: mercadoPagoResult.payer.identification.number || ''
            } : undefined,
            address: mercadoPagoResult.payer?.address ? {
              streetName: mercadoPagoResult.payer.address.street_name,
              streetNumber: mercadoPagoResult.payer.address.street_number?.toString(),
              zipCode: mercadoPagoResult.payer.address.zip_code,
              city: (mercadoPagoResult.payer.address as any).city_name,
              state: (mercadoPagoResult.payer.address as any).state_name,
              country: (mercadoPagoResult.payer.address as any).country_name
            } : undefined
          },
          metadata: mercadoPagoResult.metadata,
          order: mercadoPagoResult.order,
          externalReference: mercadoPagoResult.external_reference,
          transactionAmount: mercadoPagoResult.transaction_amount || 0,
          transactionAmountRefunded: mercadoPagoResult.transaction_amount_refunded || 0,
          couponAmount: mercadoPagoResult.coupon_amount || 0,
          differentialPricingId: mercadoPagoResult.differential_pricing_id,
          deductionSchema: mercadoPagoResult.deduction_schema,
          transactionDetails: mercadoPagoResult.transaction_details ? {
            netReceivedAmount: mercadoPagoResult.transaction_details.net_received_amount,
            totalPaidAmount: mercadoPagoResult.transaction_details.total_paid_amount,
            overpaidAmount: mercadoPagoResult.transaction_details.overpaid_amount,
            externalResourceUrl: mercadoPagoResult.transaction_details.external_resource_url,
            installmentAmount: mercadoPagoResult.transaction_details.installment_amount,
            financialInstitution: mercadoPagoResult.transaction_details.financial_institution,
            paymentMethodReferenceId: mercadoPagoResult.transaction_details.payment_method_reference_id,
            payableDeduction: mercadoPagoResult.transaction_details.payable_deferral_period ? parseFloat(mercadoPagoResult.transaction_details.payable_deferral_period) : undefined,
            payableGross: undefined,
            payableNet: undefined,
            verificationType: undefined,
            verificationCodeUrl: undefined,
            bankTransferId: undefined,
            bankInfo: undefined
          } : undefined,
          feeDetails: mercadoPagoResult.fee_details,
          captured: mercadoPagoResult.captured || true,
          binaryMode: mercadoPagoResult.binary_mode || false,
          callForAuthorizeId: mercadoPagoResult.call_for_authorize_id,
          statementDescriptor: mercadoPagoResult.statement_descriptor,
          installments: mercadoPagoResult.installments || 1,
          card: mercadoPagoResult.card,
          notificationUrl: mercadoPagoResult.notification_url,
          refunds: mercadoPagoResult.refunds,
          processingMode: mercadoPagoResult.processing_mode,
          merchantAccountId: mercadoPagoResult.merchant_account_id,
          acquirer: (mercadoPagoResult as any).acquirer,
          merchantNumber: (mercadoPagoResult as any).merchant_number,
          pointOfInteraction: mercadoPagoResult.point_of_interaction
        },
        serviceType: 'credit_card_payment',
        serviceDescription: paymentData.description,
        internalReference: `CARD_${patient_id}_${mercadoPagoResult.id}`,
        notes: `Pagamento via cartão de crédito - Form ID: ${form_id || 'N/A'}`,
        tags: ['credit_card', 'form_payment'],
        customFields: {
          formId: form_id,
          originalRequest: {
            transaction_amount: paymentData.transaction_amount,
            installments: paymentData.installments,
            payment_method_id: paymentData.payment_method_id,
            issuer_id: paymentData.issuer_id
          }
        },
        syncStatus: 'synced',
        createdBy: 'credit_card_form'
      };
      console.log("mongoPaymentData", mongoPaymentData);
      // Salvar no MongoDB usando o service
      const mongoResult = await createPaymentService(mongoPaymentData, { autoProcess: true });
      
      if (!mongoResult.success) {
        const errorMsg = mongoResult.error?.message || 'Erro desconhecido';
        fastify.log.error(`Erro ao salvar pagamento no MongoDB: ${errorMsg}`);
        // Mesmo com erro no MongoDB, retornamos sucesso do Mercado Pago
        // pois o pagamento foi processado com sucesso
      } else {
        fastify.log.info(`Pagamento salvo no MongoDB - ID: ${mongoResult.data?.id}`);
      }
      // Resposta com dados do Mercado Pago (compatibilidade com frontend)
      const response: ApiResponse<any> = {
        success: true,
        data: {
          id: mercadoPagoResult.id,
          status: mercadoPagoResult.status,
          status_detail: mercadoPagoResult.status_detail,
          transaction_amount: mercadoPagoResult.transaction_amount,
          payment_method_id: mercadoPagoResult.payment_method_id,
          installments: mercadoPagoResult.installments,
          date_created: mercadoPagoResult.date_created,
          // Dados adicionais do MongoDB se disponível
          mongo_id: mongoResult.data?.id,
          patient_id: patient_id,
          form_id: form_id
        }
      };
      console.log("response", response);
      return reply.code(200).send(response);
    } catch (error: any) {
      fastify.log.error('Erro ao criar pagamento cartão', error);
      console.log("error", error);
      const response: ApiResponse<never> = {
        success: false,
        error: {
          message: error.message || 'Erro interno do servidor',
          error: error.name || 'InternalError',
          status: error.status || 500,
          cause: error.cause
        }
      };

      return reply.code(error.status || 500).send(response);
    }
  });
}
