import { TestCase, TestSuite } from '../types';

export interface DataLoader {
  readonly name: string;
  readonly type: string;
  
  load(source: string): Promise<TestCase[] | TestSuite[] | Record<string, any>>;
  loadTestCases(source: string): Promise<TestCase[]>;
  loadTestSuites(source: string): Promise<TestSuite[]>;
  loadData(source: string): Promise<Record<string, any>>;
  validate(data: any): boolean;
}

export abstract class BaseLoader implements DataLoader {
  abstract readonly name: string;
  abstract readonly type: string;

  abstract load(source: string): Promise<TestCase[] | TestSuite[] | Record<string, any>>;

  async loadTestCases(source: string): Promise<TestCase[]> {
    const data = await this.load(source);
    if (Array.isArray(data) && this.isTestCases(data)) {
      return data;
    }
    if (typeof data === 'object' && 'tests' in data) {
      return data.tests;
    }
    throw new Error(`Source "${source}" does not contain valid test cases`);
  }

  async loadTestSuites(source: string): Promise<TestSuite[]> {
    const data = await this.load(source);
    if (Array.isArray(data) && this.isTestSuites(data)) {
      return data;
    }
    if (typeof data === 'object' && 'tests' in data) {
      return [data as TestSuite];
    }
    throw new Error(`Source "${source}" does not contain valid test suites`);
  }

  async loadData(source: string): Promise<Record<string, any>> {
    const data = await this.load(source);
    if (typeof data === 'object' && !Array.isArray(data)) {
      return data;
    }
    throw new Error(`Source "${source}" does not contain valid data object`);
  }

  validate(data: any): boolean {
    return data !== null && typeof data === 'object';
  }

  protected isTestCases(data: any[]): data is TestCase[] {
    return data.every(item => 'request' in item && 'assertions' in item);
  }

  protected isTestSuites(data: any[]): data is TestSuite[] {
    return data.every(item => 'tests' in item && Array.isArray(item.tests));
  }
}
