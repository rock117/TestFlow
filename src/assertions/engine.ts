import { Assertion, AssertionResult, ResponseData } from '../types';
import { TestContext } from '../core/context';
import { BaseAssertion } from './base';
import { AssertionValidators } from './validators';
import { logger } from '../utils/logger';

export class AssertionEngine {
  private assertions: Map<string, BaseAssertion> = new Map();

  constructor() {
    this.registerBuiltInAssertions();
  }

  private registerBuiltInAssertions(): void {
    this.register('status', new StatusAssertion());
    this.register('headers', new HeadersAssertion());
    this.register('body', new BodyAssertion());
    this.register('jsonPath', new JsonPathAssertion());
    this.register('responseTime', new ResponseTimeAssertion());
    this.register('custom', new CustomAssertion());
  }

  register(type: string, assertion: BaseAssertion): void {
    this.assertions.set(type, assertion);
    logger.debug(`Assertion registered: ${type}`);
  }

  async evaluate(
    assertion: Assertion,
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult> {
    const handler = this.assertions.get(assertion.type);
    
    if (!handler) {
      return {
        assertion,
        passed: false,
        message: `Unknown assertion type: ${assertion.type}`,
        error: new Error(`Unknown assertion type: ${assertion.type}`)
      };
    }

    try {
      return await handler.evaluate(assertion, response, context);
    } catch (error) {
      return {
        assertion,
        passed: false,
        message: assertion.message,
        error: error instanceof Error ? error : new Error(String(error))
      };
    }
  }

  async evaluateAll(
    assertions: Assertion[],
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult[]> {
    const results: AssertionResult[] = [];
    
    for (const assertion of assertions) {
      const result = await this.evaluate(assertion, response, context);
      results.push(result);
    }
    
    return results;
  }
}

abstract class SimpleAssertion extends BaseAssertion {
  abstract getValue(response: ResponseData, path?: string): any;

  async evaluate(
    assertion: Assertion,
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult> {
    const actual = this.getValue(response, assertion.path);
    const expected = assertion.expected;
    const operator = assertion.operator;

    try {
      const passed = AssertionValidators.validate(operator, actual, expected);
      
      return this.createResult(
        assertion,
        passed,
        actual,
        expected,
        passed 
          ? assertion.message ?? 'Assertion passed'
          : assertion.message ?? `Expected ${JSON.stringify(actual)} ${operator} ${JSON.stringify(expected)}`
      );
    } catch (error) {
      return this.createResult(
        assertion,
        false,
        actual,
        expected,
        assertion.message,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }
}

class StatusAssertion extends SimpleAssertion {
  readonly type = 'status';
  
  getValue(response: ResponseData): number {
    return response.status;
  }
}

class HeadersAssertion extends SimpleAssertion {
  readonly type = 'headers';
  
  getValue(response: ResponseData, path?: string): any {
    if (!path) return response.headers;
    return response.headers[path.toLowerCase()];
  }
}

class BodyAssertion extends SimpleAssertion {
  readonly type = 'body';
  
  getValue(response: ResponseData): any {
    return response.data;
  }
}

class JsonPathAssertion extends BaseAssertion {
  readonly type = 'jsonPath';

  async evaluate(
    assertion: Assertion,
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult> {
    const { JSONPath } = require('jsonpath-plus');
    const actual = JSONPath({ path: assertion.path!, json: response.data, wrap: false });
    const expected = assertion.expected;
    const operator = assertion.operator;

    try {
      const passed = AssertionValidators.validate(operator, actual, expected);
      
      return this.createResult(
        assertion,
        passed,
        actual,
        expected,
        passed 
          ? assertion.message ?? 'JSONPath assertion passed'
          : assertion.message ?? `JSONPath ${assertion.path}: expected ${JSON.stringify(actual)} ${operator} ${JSON.stringify(expected)}`
      );
    } catch (error) {
      return this.createResult(
        assertion,
        false,
        actual,
        expected,
        assertion.message,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }
}

class ResponseTimeAssertion extends SimpleAssertion {
  readonly type = 'responseTime';
  
  getValue(response: ResponseData): number {
    return response.responseTime;
  }
}

class CustomAssertion extends BaseAssertion {
  readonly type = 'custom';

  async evaluate(
    assertion: Assertion,
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult> {
    if (typeof assertion.expected !== 'function') {
      return this.createResult(
        assertion,
        false,
        undefined,
        assertion.expected,
        'Custom assertion expected must be a function',
        new Error('Custom assertion expected must be a function')
      );
    }

    try {
      const customFn = assertion.expected as (response: ResponseData, context: TestContext) => boolean | Promise<boolean>;
      const passed = await customFn(response, context);
      
      return this.createResult(
        assertion,
        passed,
        undefined,
        'custom function',
        passed 
          ? assertion.message ?? 'Custom assertion passed'
          : assertion.message ?? 'Custom assertion failed'
      );
    } catch (error) {
      return this.createResult(
        assertion,
        false,
        undefined,
        'custom function',
        assertion.message,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }
}

export { AssertionValidators };
