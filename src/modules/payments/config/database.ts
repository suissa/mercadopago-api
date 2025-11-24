import mongoose from 'mongoose';
import { DatabaseConfig } from '../interfaces';
import { config } from 'dotenv';
config();
const defaultDbName = process.env.MONGODB_DB || 'payments';

// Configuração padrão do MongoDB
const defaultConfig: DatabaseConfig = {
  uri: process.env.MONGODB_URI || 'mongodb://admin:xibaxiba12345654@localhost:27777/payments?authSource=admin',
  
  options: {
    maxPoolSize: 10, // Limite de conexões simultâneas
    serverSelectionTimeoutMS: 5000, // Timeout para seleção do servidor
    socketTimeoutMS: 45000, // Timeout do socket
    heartbeatFrequencyMS: 10000, // Frequência do heartbeat
    maxIdleTimeMS: 30000, // Tempo máximo de inatividade
    retryWrites: true, // Retry automático de escritas
    w: 'majority', // Write concern
    readPreference: 'primary' // Preferência de leitura
  }
};

console.log("URI do MongoDB:",defaultConfig.uri);
// Classe para gerenciar a conexão com o MongoDB
export class PaymentDatabase {
  private static instance: PaymentDatabase;
  private connection: typeof mongoose | null = null;
  private config: DatabaseConfig;
  private isConnecting = false;
  private connectionPromise: Promise<typeof mongoose> | null = null;

  constructor(config?: Partial<DatabaseConfig>) {
    this.config = {
      ...defaultConfig,
      ...config,
      options: {
        ...defaultConfig.options,
        ...config?.options
      }
    };
  }

  // Singleton pattern
  public static getInstance(config?: Partial<DatabaseConfig>): PaymentDatabase {
    if (!PaymentDatabase.instance) {
      PaymentDatabase.instance = new PaymentDatabase(config);
    }
    return PaymentDatabase.instance;
  }

  // Conectar ao MongoDB
  public async connect(): Promise<typeof mongoose> {
    if (this.connection?.connection.readyState === 1) {
      return this.connection;
    }

    if (this.isConnecting && this.connectionPromise) {
      return this.connectionPromise;
    }

    this.isConnecting = true;
    this.connectionPromise = this.establishConnection();

    try {
      this.connection = await this.connectionPromise;
      this.isConnecting = false;
      return this.connection;
    } catch (error) {
      this.isConnecting = false;
      this.connectionPromise = null;
      throw error;
    }
  }

  // Estabelecer conexão
  private async establishConnection(): Promise<typeof mongoose> {
    try {
      console.log('🔌 Conectando ao MongoDB...');
      console.log(`📍 URI: ${this.maskUri(this.config.uri)}`);

      // Configurar eventos de conexão
      this.setupConnectionEvents();

      // Conectar com as opções configuradas
      const connection = await mongoose.connect(this.config.uri, this.config.options as any);

      console.log('✅ Conectado ao MongoDB com sucesso!');
      console.log(`📊 Database: ${connection.connection.name}`);
      console.log(`🖥️  Host: ${connection.connection.host}:${connection.connection.port}`);
      console.log(`📊 ReadyState: ${this.getReadyStateText(connection.connection.readyState)}`);

      return connection;
    } catch (error: any) {
      console.error('❌ Erro ao conectar ao MongoDB:', error.message);
      throw new Error(`Falha na conexão com MongoDB: ${error.message}`);
    }
  }

  // Configurar eventos da conexão
  private setupConnectionEvents(): void {
    const db = mongoose.connection;

    db.on('connecting', () => {
      console.log('🔄 Conectando ao MongoDB...');
    });

    db.on('connected', () => {
      console.log('🟢 Conectado ao MongoDB');
    });

    db.on('open', () => {
      console.log('📂 Conexão MongoDB aberta');
    });

    db.on('disconnecting', () => {
      console.log('🔄 Desconectando do MongoDB...');
    });

    db.on('disconnected', () => {
      console.log('🔴 Desconectado do MongoDB');
    });

    db.on('close', () => {
      console.log('📭 Conexão MongoDB fechada');
    });

    db.on('reconnected', () => {
      console.log('🔄 Reconectado ao MongoDB');
    });

    db.on('error', (error) => {
      console.error('❌ Erro na conexão MongoDB:', error);
    });

    db.on('fullsetup', () => {
      console.log('⚙️ Setup completo do MongoDB replica set');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('🛑 Recebido SIGINT. Fechando conexão MongoDB...');
      await this.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('🛑 Recebido SIGTERM. Fechando conexão MongoDB...');
      await this.disconnect();
      process.exit(0);
    });
  }

  // Desconectar do MongoDB
  public async disconnect(): Promise<void> {
    try {
      if (this.connection) {
        await mongoose.disconnect();
        this.connection = null;
        console.log('👋 Desconectado do MongoDB');
      }
    } catch (error: any) {
      console.error('❌ Erro ao desconectar do MongoDB:', error.message);
    }
  }

  // Verificar status da conexão
  public isConnected(): boolean {
    return this.connection?.connection.readyState === 1;
  }

  // Obter status da conexão
  public getConnectionStatus(): {
    isConnected: boolean;
    readyState: number;
    readyStateText: string;
    host?: string;
    port?: number;
    database?: string;
  } {
    const readyState = mongoose.connection.readyState;
    
    return {
      isConnected: readyState === 1,
      readyState,
      readyStateText: this.getReadyStateText(readyState),
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      database: mongoose.connection.name
    };
  }

  // Obter texto do ready state
  private getReadyStateText(state: number): string {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };
    return states[state as keyof typeof states] || 'unknown';
  }

  // Mascarar URI para logs (esconder senha)
  private maskUri(uri: string): string {
    return uri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
  }

  // Verificar saúde da conexão
  public async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    details: {
      connection: boolean;
      ping: boolean;
      database: string;
      collections: string[];
    };
  }> {
    try {
      const isConnected = this.isConnected();
      
      if (!isConnected) {
        return {
          status: 'unhealthy',
          details: {
            connection: false,
            ping: false,
            database: '',
            collections: []
          }
        };
      }

      // Testar ping
      const pingResult = await mongoose.connection.db?.admin().ping();
      const isPingOk = pingResult?.ok === 1;

      // Listar collections
      const collections = await mongoose.connection.db?.listCollections().toArray() || [];
      const collectionNames = collections.map(col => col.name);

      return {
        status: isPingOk ? 'healthy' : 'unhealthy',
        details: {
          connection: isConnected,
          ping: isPingOk,
          database: mongoose.connection.name,
          collections: collectionNames
        }
      };
    } catch (error) {
      console.error('❌ Erro no health check do MongoDB:', error);
      return {
        status: 'unhealthy',
        details: {
          connection: false,
          ping: false,
          database: '',
          collections: []
        }
      };
    }
  }

  // Obter estatísticas da conexão
  public async getStats(): Promise<{
    connections: any;
    database: any;
    serverStatus?: any;
  }> {
    try {
      if (!this.isConnected()) {
        throw new Error('Não conectado ao MongoDB');
      }

      const [connectionStats, dbStats] = await Promise.all([
        mongoose.connection.db?.admin().serverStatus(),
        mongoose.connection.db?.stats()
      ]);

      return {
        connections: connectionStats?.connections,
        database: dbStats,
        serverStatus: {
          uptime: connectionStats?.uptime,
          version: connectionStats?.version,
          process: connectionStats?.process
        }
      };
    } catch (error: any) {
      console.error('❌ Erro ao obter estatísticas do MongoDB:', error.message);
      throw error;
    }
  }

  // Limpar collection (apenas para desenvolvimento/testes)
  public async clearCollection(collectionName: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Operação não permitida em produção');
    }

    try {
      await mongoose.connection.db?.collection(collectionName).deleteMany({});
      console.log(`🗑️ Collection ${collectionName} limpa`);
    } catch (error: any) {
      console.error(`❌ Erro ao limpar collection ${collectionName}:`, error.message);
      throw error;
    }
  }

  // Criar índices de performance
  public async createIndexes(): Promise<void> {
    try {
      console.log('🔍 Criando índices de performance...');
      
      // Os índices já estão definidos no schema, mas podemos forçar a criação
      await mongoose.connection.db?.collection('payments').createIndexes([
        { key: { patientId: 1, createdAt: -1 }, name: 'patient_created_idx' },
        { key: { 'mercadoPagoData.id': 1 }, name: 'mp_id_idx', unique: true },
        { key: { 'mercadoPagoData.status': 1, createdAt: -1 }, name: 'status_created_idx' },
        { key: { syncStatus: 1, syncLastAttempt: 1 }, name: 'sync_status_idx' }
      ]);
      
      console.log('✅ Índices criados com sucesso');
    } catch (error: any) {
      console.error('❌ Erro ao criar índices:', error.message);
      // Não falhar se os índices já existem
      if (!error.message.includes('already exists')) {
        throw error;
      }
    }
  }
}

// Instância singleton
export const paymentDatabase = PaymentDatabase.getInstance();

// Função helper para conectar
export async function connectToPaymentDatabase(config?: Partial<DatabaseConfig>): Promise<typeof mongoose> {
  const db = PaymentDatabase.getInstance(config);
  return await db.connect();
}

// Função helper para desconectar
export async function disconnectFromPaymentDatabase(): Promise<void> {
  await paymentDatabase.disconnect();
}

// Função helper para health check
export async function checkPaymentDatabaseHealth() {
  return await paymentDatabase.healthCheck();
}

export { };
