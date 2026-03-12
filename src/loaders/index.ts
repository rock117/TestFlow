import { DataLoader } from './base';
import { FileLoader } from './file-loader';
import { DatabaseLoader, DatabaseType } from './db-loader';
import { DataSourceConfig } from '../types';
import { logger } from '../utils/logger';

export class DataLoaderRegistry {
  private loaders: Map<string, DataLoader> = new Map();
  private fileLoader: FileLoader;

  constructor() {
    this.fileLoader = new FileLoader();
    this.register(this.fileLoader);
  }

  register(loader: DataLoader): void {
    this.loaders.set(loader.name, loader);
    logger.debug(`Data loader registered: ${loader.name}`);
  }

  get(name: string): DataLoader | undefined {
    return this.loaders.get(name);
  }

  getOrThrow(name: string): DataLoader {
    const loader = this.loaders.get(name);
    if (!loader) {
      throw new Error(`Data loader not found: ${name}`);
    }
    return loader;
  }

  has(name: string): boolean {
    return this.loaders.has(name);
  }

  remove(name: string): boolean {
    return this.loaders.delete(name);
  }

  list(): string[] {
    return Array.from(this.loaders.keys());
  }

  registerDatabase(dbType: DatabaseType, config?: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  }): void {
    const loader = config 
      ? new DatabaseLoader({ type: dbType, ...config })
      : DatabaseLoader.fromEnv(dbType);
    
    this.register(loader);
  }

  async loadFromConfig(configs: DataSourceConfig[]): Promise<void> {
    for (const config of configs) {
      if (!config.enabled) continue;

      try {
        switch (config.type) {
          case 'mysql':
            this.registerDatabase('mysql', {
              type: 'mysql',
              host: config.config.host ?? process.env.DB_MYSQL_HOST,
              port: config.config.port ?? parseInt(process.env.DB_MYSQL_PORT ?? '3306'),
              user: config.config.user ?? process.env.DB_MYSQL_USER,
              password: config.config.password ?? process.env.DB_MYSQL_PASSWORD,
              database: config.config.database ?? process.env.DB_MYSQL_DATABASE
            });
            break;
          case 'postgresql':
            this.registerDatabase('postgresql', {
              type: 'postgresql',
              host: config.config.host ?? process.env.DB_PG_HOST,
              port: config.config.port ?? parseInt(process.env.DB_PG_PORT ?? '5432'),
              user: config.config.user ?? process.env.DB_PG_USER,
              password: config.config.password ?? process.env.DB_PG_PASSWORD,
              database: config.config.database ?? process.env.DB_PG_DATABASE
            });
            break;
          default:
            logger.warn(`Unknown data source type: ${config.type}`);
        }
      } catch (error) {
        logger.error(`Failed to register data source ${config.type}:`, error);
      }
    }
  }

  getFileLoader(): FileLoader {
    return this.fileLoader;
  }

  async closeAll(): Promise<void> {
    for (const loader of this.loaders.values()) {
      if (loader instanceof DatabaseLoader) {
        await loader.close();
      }
    }
  }
}

export { DataLoader, BaseLoader } from './base';
export { FileLoader } from './file-loader';
export { DatabaseLoader } from './db-loader';
