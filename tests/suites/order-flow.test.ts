import { TestSuite, TestCase, Assertion } from '../../src/types';

export const orderFlowSuite: TestSuite = {
  id: 'order-flow',
  name: 'Order Flow Integration Tests',
  description: 'End-to-end order processing workflow tests',
  tags: ['integration', 'orders'],
  enabled: true,
  tests: []
};

export const loginTest: TestCase = {
  id: 'login-for-order',
  name: 'Login for order flow',
  request: {
    method: 'POST',
    url: '/api/auth/login',
    body: {
      username: '${env.TEST_USERNAME}',
      password: '${env.TEST_PASSWORD}'
    }
  },
  assertions: [
    { type: 'status', operator: 'equals', expected: 200 }
  ],
  extract: [
    { name: 'authToken', type: 'jsonPath', path: '$.data.token' }
  ]
};

export const createOrderTest: TestCase = {
  id: 'create-order',
  name: 'Create new order',
  dependencies: [{ testName: 'login-for-order' }],
  request: {
    method: 'POST',
    url: '/api/orders',
    headers: {
      'Authorization': 'Bearer ${ctx.authToken}'
    },
    body: {
      items: [
        { productId: 'prod-001', quantity: 2 },
        { productId: 'prod-002', quantity: 1 }
      ],
      shippingMethod: 'STANDARD'
    }
  },
  assertions: [
    { type: 'status', operator: 'equals', expected: 201 },
    { type: 'jsonPath', path: '$.data.orderId', operator: 'exists' }
  ],
  extract: [
    { name: 'orderId', type: 'jsonPath', path: '$.data.orderId' }
  ]
};

export const processPaymentTest: TestCase = {
  id: 'process-payment',
  name: 'Process payment for order',
  dependencies: [{ testName: 'create-order' }],
  request: {
    method: 'POST',
    url: '/api/orders/${ctx.orderId}/payment',
    headers: {
      'Authorization': 'Bearer ${ctx.authToken}'
    },
    body: {
      method: 'CREDIT_CARD',
      cardNumber: '4111111111111111',
      expiryMonth: 12,
      expiryYear: 2025,
      cvv: '123'
    }
  },
  assertions: [
    { type: 'status', operator: 'equals', expected: 200 },
    { type: 'jsonPath', path: '$.data.status', operator: 'equals', expected: 'COMPLETED' }
  ]
};

export const verifyOrderStatusTest: TestCase = {
  id: 'verify-order-status',
  name: 'Verify order status after payment',
  dependencies: [{ testName: 'process-payment' }],
  request: {
    method: 'GET',
    url: '/api/orders/${ctx.orderId}',
    headers: {
      'Authorization': 'Bearer ${ctx.authToken}'
    }
  },
  assertions: [
    { type: 'status', operator: 'equals', expected: 200 },
    { type: 'jsonPath', path: '$.data.status', operator: 'equals', expected: 'PAID' },
    { type: 'jsonPath', path: '$.data.payment.paid', operator: 'equals', expected: true }
  ]
};

orderFlowSuite.tests = [
  loginTest,
  createOrderTest,
  processPaymentTest,
  verifyOrderStatusTest
];

export default orderFlowSuite;
