import { FastifyInstance, FastifyPluginOptions, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs/promises';

// Interface para o request da rota
interface CreatePatientFormRequest {
  patientId: string;
  value: number;
  description: string;
}

// Interface para o response
interface CreatePatientFormResponse {
  success: boolean;
  data: {
    formUrl: string;
    formId: string;
    patientId: string;
  };
  error?: {
    message: string;
    status: number;
  };
}

// Armazenamento em memória para mapear formId -> dados do formulário
// Em produção, isso deveria ser um banco de dados
interface FormData {
  patientId: string;
  value: number;
  description: string;
}
const formMappings = new Map<string, FormData>();

export async function creditCardPatientRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  
  // Schema para validação do request
  const createPatientFormSchema = {
    type: 'object',
    required: ['patientId', 'value', 'description'],
    properties: {
      patientId: { 
        type: 'string', 
        minLength: 1, 
        maxLength: 100,
        description: 'ID único do paciente'
      },
      value: {
        type: 'number',
        minimum: 1.00,
        description: 'Valor do pagamento'
      },
      description: {
        type: 'string',
        minLength: 1,
        maxLength: 600,
        description: 'Descrição do pagamento'
      }
    }
  };

  /**
   * Rota POST /credicard/patient
   * Cria um formulário de cartão de crédito personalizado para um paciente
   */
  fastify.post<{ Body: CreatePatientFormRequest }>('/credicard/patient', {
    schema: {
      description: 'Criar formulário de cartão de crédito para paciente',
      tags: ['CreditCard'],
      body: createPatientFormSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                formUrl: { type: 'string', format: 'uri' },
                formId: { type: 'string' },
                patientId: { type: 'string' }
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
  }, async (request: FastifyRequest<{ Body: CreatePatientFormRequest }>, reply: FastifyReply) => {
    try {
      const { patientId, value, description } = request.body;
      
      fastify.log.info(`Criando formulário de cartão para paciente: ${patientId}, valor: R$ ${value}`);

      // Gerar ID único para o formulário
      const formId = uuidv4();
      
      // Armazenar mapeamento formId -> dados do formulário
      formMappings.set(formId, { patientId, value, description });
      
      // Construir URL do formulário (sem expor o patientId)
      const formUrl = `${request.protocol}://${request.hostname}/form/creditcard/${formId}`;
      
      const response: CreatePatientFormResponse = {
        success: true,
        data: {
          formUrl,
          formId,
          patientId
        }
      };

      fastify.log.info(`Formulário criado com sucesso - FormID: ${formId}, PatientID: ${patientId}`);
      
      return reply.code(200).send(response);
      
    } catch (error: any) {
      fastify.log.error('Erro ao criar formulário de cartão para paciente', error);

      const response: CreatePatientFormResponse = {
        success: false,
        data: {
          formUrl: '',
          formId: '',
          patientId: ''
        },
        error: {
          message: error.message || 'Erro interno do servidor',
          status: error.status || 500
        }
      };

      return reply.code(error.status || 500).send(response);
    }
  });

  /**
   * Rota GET /form/creditcard/:formId
   * Serve o formulário HTML personalizado para o paciente
   */
  fastify.get<{ Params: { formId: string } }>('/form/creditcard/:formId', {
    schema: {
      description: 'Obter formulário de cartão de crédito por ID',
      tags: ['CreditCard'],
      params: {
        type: 'object',
        required: ['formId'],
        properties: {
          formId: { type: 'string' }
        }
      }
    }
  }, async (request: FastifyRequest<{ Params: { formId: string } }>, reply: FastifyReply) => {
    try {
      const { formId } = request.params;
      
      // Buscar dados do formulário associado ao formId
      const formData = formMappings.get(formId);
      
      if (!formData) {
        fastify.log.warn(`Formulário não encontrado: ${formId}`);
        return reply.code(404).send({
          success: false,
          error: {
            message: 'Formulário não encontrado',
            status: 404
          }
        });
      }

      fastify.log.info(`Servindo formulário - FormID: ${formId}, PatientID: ${formData.patientId}, Valor: R$ ${formData.value}`);

      // Ler o template HTML dedicado para formulários de cartão
      const templatePath = path.join(__dirname, '..', '..', 'public', 'creditcard-form.html');
      let htmlTemplate = await fs.readFile(templatePath, 'utf-8');

      // Adicionar script para incluir os dados do formulário
      const patientScript = `
        <script>
          // Variáveis globais com os dados do paciente e formulário
          window.PATIENT_ID = '${formData.patientId}';
          window.FORM_ID = '${formId}';
          window.PAYMENT_VALUE = ${formData.value};
          window.PAYMENT_DESCRIPTION = '${formData.description.replace(/'/g, "\\'")}';
          
          // Log para debug
          console.log('Formulário carregado para paciente:', window.PATIENT_ID);
          console.log('ID do formulário:', window.FORM_ID);
          console.log('Valor do pagamento:', window.PAYMENT_VALUE);
          console.log('Descrição:', window.PAYMENT_DESCRIPTION);
        </script>
      `;

      // Inserir o script antes do fechamento do head
      htmlTemplate = htmlTemplate.replace('</head>', `${patientScript}</head>`);

      // Configurar o tipo de resposta como HTML
      reply.type('text/html');
      return reply.send(htmlTemplate);
      
    } catch (error: any) {
      fastify.log.error('Erro ao servir formulário de cartão', error);
      
      return reply.code(500).send(`
        <html>
          <head><title>Erro</title></head>
          <body>
            <h1>Erro ao carregar formulário</h1>
            <p>Ocorreu um erro ao carregar o formulário de pagamento.</p>
            <p>Erro: ${error.message}</p>
          </body>
        </html>
      `);
    }
  });

  /**
   * Rota GET /credicard/mapping/:formId
   * Endpoint para obter o patientId associado a um formId (para debug/admin)
   */
  fastify.get<{ Params: { formId: string } }>('/credicard/mapping/:formId', {
    schema: {
      description: 'Obter mapeamento formId -> patientId (debug)',
      tags: ['CreditCard'],
      params: {
        type: 'object',
        required: ['formId'],
        properties: {
          formId: { type: 'string' }
        }
      }
    }
  }, async (request: FastifyRequest<{ Params: { formId: string } }>, reply: FastifyReply) => {
    try {
      const { formId } = request.params;
      const formData = formMappings.get(formId);
      
      if (!formData) {
        return reply.code(404).send({
          success: false,
          error: {
            message: 'Mapeamento não encontrado',
            status: 404
          }
        });
      }

      return reply.send({
        success: true,
        data: {
          formId,
          patientId: formData.patientId,
          value: formData.value,
          description: formData.description
        }
      });
      
    } catch (error: any) {
      fastify.log.error('Erro ao buscar mapeamento', error);
      
      return reply.code(500).send({
        success: false,
        error: {
          message: error.message || 'Erro interno do servidor',
          status: 500
        }
      });
    }
  });
}
