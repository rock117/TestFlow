import { Assertion, AssertionResult, ResponseData } from '../types';
import { TestContext } from '../core/context';

export type AssertionValidator = (
  actual: any,
  expected: any,
  context: TestContext
) => boolean | Promise<boolean>;

export type AssertionHandler = (
  assertion: Assertion,
  response: ResponseData,
  context: TestContext
) => AssertionResult | Promise<AssertionResult>;

export abstract class BaseAssertion {
  abstract readonly type: string;
  
  abstract evaluate(
    assertion: Assertion,
    response: ResponseData,
    context: TestContext
  ): Promise<AssertionResult>;
  
  protected createResult(
    assertion: Assertion,
    passed: boolean,
    actual?: any,
    expected?: any,
    message?: string,
    error?: Error
  ): AssertionResult {
    return {
      assertion,
      passed,
      actual,
      expected,
      message: message ?? assertion.message,
      error
    };
  }
}
