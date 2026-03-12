import knex, { Knex } from 'knex';
import { BaseLoader } from './base';
import { TestCase, TestSuite, DataSourceConfig } from '../types';
import { logger } from '../utils/logger';

export type DatabaseType = 'mysql' | 'postgresql';

export interface DatabaseLoaderConfig {
  type: DatabaseType;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  pool?: {
    min?: number;
    max?: number;
  };
}

export class DatabaseLoader extends BaseLoader {
  readonly name: string;
  readonly type = 'database';
  
  private knex: Knex;
  private dbType: DatabaseType;

  constructor(config: DatabaseLoaderConfig) {
    super();
    this.name = `database-${config.type}`;
    this.dbType = config.type;
    
    const client = config.type === 'postgresql' ? 'pg' : 'mysql2';
    
    this.knex = knex({
      client,
      connection: {
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database
      },
      pool: config.pool ?? { min: 1, max: 5 }
    });
  }

  static fromEnv(dbType: DatabaseType): DatabaseLoader {
    const prefix = dbType === 'postgresql' ? 'DB_PG' : 'DB_MYSQL';
    
    return new DatabaseLoader({
      type: dbType,
      host: process.env[`${prefix}_HOST`] ?? 'localhost',
      port: parseInt(process.env[`${prefix}_PORT`] ?? (dbType === 'postgresql' ? '5432' : '3306')),
      user: process.env[`${prefix}_USER`] ?? '',
      password: process.env[`${prefix}_PASSWORD`] ?? '',
      database: process.env[`${prefix}_DATABASE`] ?? ''
    });
  }

  async load(source: string): Promise<TestCase[] | TestSuite[] | Record<string, any>> {
    const query = source.trim();
    
    if (query.toLowerCase().startsWith('select')) {
      return this.executeRawQuery(query);
    }
    
    return this.loadFromTable(source);
  }

  async loadTestCases(tableName: string): Promise<TestCase[]> {
    const rows = await this.knex(tableName).select('*');
    return rows.map(row => this.rowToTestCase(row));
  }

  async loadTestSuites(tableName: string): Promise<TestSuite[]> {
    const rows = await this.knex(tableName).select('*');
    return rows.map(row => this.rowToTestSuite(row));
  }

  async loadTestData(tableName: string, filters?: Record<string, any>): Promise<Record<string, any>[]> {
    let query = this.knex(tableName);
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        query = query.where(key, value);
      });
    }
    
    return query.select('*');
  }

  async executeRawQuery(sql: string): Promise<any[]> {
    const result = await this.knex.raw(sql);
    
    if (this.dbType === 'mysql') {
      return result[0];
    }
    
    return result.rows ?? result;
  }

  private async loadFromTable(tableName: string): Promise<Record<string, any>[]> {
    return this.knex(tableName).select('*');
  }

  private rowToTestCase(row: any): TestCase {
    let assertions = [];
    if (row.assertions) {
      assertions = typeof row.assertions === 'string' 
        ? JSON.parse(row.assertions) 
        : row.assertions;
    }

    let request = row.request;
    if (typeof request === 'string') {
      request = JSON.parse(request);
    }

    return {
      id: row.id?.toString() ?? row.test_id?.toString(),
      name: row.name ?? row.test_name,
      description: row.description,
      tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
      enabled: row.enabled !== false && row.enabled !== 0,
      skip: row.skip === true || row.skip === 1,
      timeout: row.timeout,
      retry: row.retry,
      request: request,
      assertions: assertions,
      extract: row.extract ? (typeof row.extract === 'string' ? JSON.parse(row.extract) : row.extract) : undefined
    };
  }

  private rowToTestSuite(row: any): TestSuite {
    let tests = [];
    if (row.tests) {
      tests = typeof row.tests === 'string' ? JSON.parse(row.tests) : row.tests;
    }

    return {
      id: row.id?.toString() ?? row.suite_id?.toString(),
      name: row.name ?? row.suite_name,
      description: row.description,
      tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
      enabled: row.enabled !== false && row.enabled !== 0,
      baseUrl: row.base_url ?? row.baseUrl,
      defaultHeaders: row.default_headers ?? row.defaultHeaders,
      tests
    };
  }

  async close(): Promise<void> {
    await this.knex.destroy();
    logger.info(`Database connection closed: ${this.name}`);
  }

  validate(data: any): boolean {
    return Array.isArray(data) || (typeof data === 'object' && data !== null);
  }
}
