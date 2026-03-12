import { v4 as uuidv4 } from 'uuid';

export class TestContext {
  private store: Map<string, any> = new Map();
  private envVars: Map<string, string> = new Map();
  public testData: Record<string, any> = {};
  public suiteData: Record<string, any> = {};

  constructor(env?: Record<string, string | undefined>) {
    if (env) {
      Object.entries(env).forEach(([key, value]) => {
        if (value !== undefined) {
          this.envVars.set(key, value);
        }
      });
    }
  }

  set(key: string, value: any): void {
    this.store.set(key, value);
  }

  get<T = any>(key: string): T | undefined {
    return this.store.get(key);
  }

  getOrThrow<T = any>(key: string): T {
    const value = this.store.get(key);
    if (value === undefined) {
      throw new Error(`Context key '${key}' not found`);
    }
    return value;
  }

  has(key: string): boolean {
    return this.store.has(key);
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  getEnv(key: string): string | undefined {
    return this.envVars.get(key) ?? process.env[key];
  }

  getEnvOrThrow(key: string): string {
    const value = this.getEnv(key);
    if (value === undefined) {
      throw new Error(`Environment variable '${key}' not found`);
    }
    return value;
  }

  setEnv(key: string, value: string): void {
    this.envVars.set(key, value);
  }

  getAllEnv(): Record<string, string | undefined> {
    const result: Record<string, string | undefined> = {};
    this.envVars.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  resolveVariable(value: string): string {
    const envPattern = /\$\{env\.([^}]+)\}/g;
    const ctxPattern = /\$\{ctx\.([^}]+)\}/g;

    let resolved = value;

    resolved = resolved.replace(envPattern, (_, key: string) => {
      const envValue = this.getEnv(key);
      if (envValue === undefined) {
        throw new Error(`Environment variable '${key}' not found in template`);
      }
      return envValue;
    });

    resolved = resolved.replace(ctxPattern, (_, key: string) => {
      const ctxValue = this.get(key);
      if (ctxValue === undefined) {
        throw new Error(`Context variable '${key}' not found in template`);
      }
      return String(ctxValue);
    });

    return resolved;
  }

  resolveObject<T extends Record<string, any>>(obj: T): T {
    if (typeof obj === 'string') {
      return this.resolveVariable(obj) as T;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.resolveObject(item)) as T;
    }

    if (obj !== null && typeof obj === 'object') {
      const resolved: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        resolved[key] = this.resolveObject(value);
      }
      return resolved as T;
    }

    return obj;
  }

  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    this.store.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  clone(): TestContext {
    const cloned = new TestContext();
    this.store.forEach((value, key) => cloned.set(key, value));
    this.envVars.forEach((value, key) => cloned.setEnv(key, value));
    cloned.testData = { ...this.testData };
    cloned.suiteData = { ...this.suiteData };
    return cloned;
  }

  static createRequestId(): string {
    return uuidv4();
  }
}
