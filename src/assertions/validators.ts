import { AssertionOperator } from '../types';
import { TestContext } from '../core/context';

export class AssertionValidators {
  private static validators: Map<AssertionOperator, (actual: any, expected: any) => boolean> = new Map();

  static {
    this.validators.set('equals', (actual, expected) => {
      return actual === expected;
    });

    this.validators.set('notEquals', (actual, expected) => {
      return actual !== expected;
    });

    this.validators.set('contains', (actual, expected) => {
      if (typeof actual === 'string') {
        return actual.includes(String(expected));
      }
      if (Array.isArray(actual)) {
        return actual.includes(expected);
      }
      return false;
    });

    this.validators.set('notContains', (actual, expected) => {
      if (typeof actual === 'string') {
        return !actual.includes(String(expected));
      }
      if (Array.isArray(actual)) {
        return !actual.includes(expected);
      }
      return true;
    });

    this.validators.set('exists', (actual) => {
      return actual !== undefined && actual !== null;
    });

    this.validators.set('notExists', (actual) => {
      return actual === undefined || actual === null;
    });

    this.validators.set('greaterThan', (actual, expected) => {
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    });

    this.validators.set('lessThan', (actual, expected) => {
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    });

    this.validators.set('greaterThanOrEqual', (actual, expected) => {
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    });

    this.validators.set('lessThanOrEqual', (actual, expected) => {
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    });

    this.validators.set('matches', (actual, expected) => {
      if (typeof actual !== 'string') return false;
      const pattern = expected instanceof RegExp ? expected : new RegExp(expected);
      return pattern.test(actual);
    });

    this.validators.set('type', (actual, expected) => {
      const actualType = Array.isArray(actual) ? 'array' : typeof actual;
      return actualType === expected;
    });

    this.validators.set('jsonSchema', (actual, expected) => {
      try {
        const Ajv = require('ajv');
        const ajv = new Ajv();
        const validate = ajv.compile(expected);
        return validate(actual);
      } catch {
        return false;
      }
    });
  }

  static validate(operator: AssertionOperator, actual: any, expected: any): boolean {
    const validator = this.validators.get(operator);
    if (!validator) {
      throw new Error(`Unknown assertion operator: ${operator}`);
    }
    return validator(actual, expected);
  }

  static register(operator: AssertionOperator, validator: (actual: any, expected: any) => boolean): void {
    this.validators.set(operator, validator);
  }

  static has(operator: AssertionOperator): boolean {
    return this.validators.has(operator);
  }
}
