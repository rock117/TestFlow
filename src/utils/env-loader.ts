import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { logger } from '../utils/logger';

export interface EnvConfig {
  [key: string]: string | undefined;
}

export class EnvLoader {
  private static loadedEnvs: Set<string> = new Set();

  static load(env: string = 'dev', envDir: string = './config/environments'): EnvConfig {
    const envPath = this.resolveEnvPath(env, envDir);
    
    if (this.loadedEnvs.has(envPath)) {
      logger.debug(`Environment already loaded: ${envPath}`);
      return process.env as EnvConfig;
    }

    if (!fs.existsSync(envPath)) {
      logger.warn(`Environment file not found: ${envPath}`);
      return this.loadDefaultEnv();
    }

    const result = dotenv.config({ path: envPath });
    
    if (result.error) {
      logger.error(`Failed to load environment: ${result.error.message}`);
      return this.loadDefaultEnv();
    }

    this.loadedEnvs.add(envPath);
    logger.info(`Environment loaded: ${envPath}`);
    
    this.expandVariables();
    
    return result.parsed ?? {};
  }

  static loadDefaultEnv(): EnvConfig {
    const defaultEnvPath = path.resolve(process.cwd(), '.env');
    
    if (fs.existsSync(defaultEnvPath)) {
      const result = dotenv.config({ path: defaultEnvPath });
      if (!result.error) {
        this.loadedEnvs.add(defaultEnvPath);
        logger.info(`Default environment loaded: ${defaultEnvPath}`);
        return result.parsed ?? {};
      }
    }

    logger.warn('No environment file found, using system environment variables');
    return process.env as EnvConfig;
  }

  static loadMultiple(envs: string[], envDir: string = './config/environments'): EnvConfig {
    let merged: EnvConfig = {};
    
    for (const env of envs) {
      const config = this.load(env, envDir);
      merged = { ...merged, ...config };
    }
    
    return merged;
  }

  static getEnvPath(env: string, envDir: string = './config/environments'): string {
    return path.resolve(process.cwd(), envDir, `.env.${env}`);
  }

  private static resolveEnvPath(env: string, envDir: string): string {
    const envFileName = env.startsWith('.env') ? env : `.env.${env}`;
    return path.resolve(process.cwd(), envDir, envFileName);
  }

  private static expandVariables(): void {
    const expandPattern = /\$\{([^}]+)\}/g;
    const expandValue = (value: string): string => {
      return value.replace(expandPattern, (_, varName: string) => {
        const envValue = process.env[varName];
        if (envValue === undefined) {
          logger.warn(`Environment variable '${varName}' not found for expansion`);
          return '';
        }
        return envValue;
      });
    };

    Object.keys(process.env).forEach(key => {
      const value = process.env[key];
      if (value && value.includes('${')) {
        process.env[key] = expandValue(value);
      }
    });
  }

  static clear(): void {
    this.loadedEnvs.clear();
  }

  static listLoaded(): string[] {
    return Array.from(this.loadedEnvs);
  }
}
