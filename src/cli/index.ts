#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import * as path from 'path';
import { TestRunner, TestContext } from '../core';
import { FileLoader, DataLoaderRegistry } from '../loaders';
import { ReportGenerator } from '../reporters';
import { EmailPlugin } from '../plugins';
import { EnvLoader } from '../utils/env-loader';
import { logger, setLogLevel } from '../utils/logger';
import { TestSuite, TestReport } from '../types';

const program = new Command();

program
  .name('testflow')
  .description('Flexible API Testing Framework for REST and GraphQL')
  .version('1.0.0');

program
  .command('run')
  .description('Run API tests')
  .argument('[path]', 'Test file or directory path', './tests/api')
  .option('-e, --env <environment>', 'Environment to use', 'dev')
  .option('-c, --config <config>', 'Config file path')
  .option('-r, --report <formats>', 'Report formats (html,json,junit)', 'html,json')
  .option('-o, --output <dir>', 'Output directory for reports', './reports')
  .option('--email', 'Send email report', false)
  .option('-v, --verbose', 'Enable verbose logging', false)
  .option('--parallel <workers>', 'Number of parallel workers', '1')
  .option('--stop-on-failure', 'Stop execution on first failure', false)
  .option('--tags <tags>', 'Filter tests by tags (comma-separated)')
  .action(async (testPath: string, options) => {
    try {
      await runTests(testPath, options);
    } catch (error) {
      console.error(chalk.red('Test execution failed:'), error);
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List available tests')
  .argument('[path]', 'Test file or directory path', './tests/api')
  .option('-e, --env <environment>', 'Environment to use', 'dev')
  .action(async (testPath: string, options) => {
    try {
      await listTests(testPath, options);
    } catch (error) {
      console.error(chalk.red('Failed to list tests:'), error);
      process.exit(1);
    }
  });

program
  .command('validate')
  .description('Validate test configuration files')
  .argument('[path]', 'Test file or directory path', './tests/api')
  .action(async (testPath: string) => {
    try {
      await validateTests(testPath);
    } catch (error) {
      console.error(chalk.red('Validation failed:'), error);
      process.exit(1);
    }
  });

program
  .command('env')
  .description('Environment management')
  .argument('[action]', 'Action (list, switch)', 'list')
  .option('-n, --name <name>', 'Environment name to switch to')
  .action(async (action: string, options) => {
    try {
      await manageEnv(action, options);
    } catch (error) {
      console.error(chalk.red('Environment operation failed:'), error);
      process.exit(1);
    }
  });

async function runTests(testPath: string, options: any): Promise<void> {
  console.log(chalk.blue.bold('\n🚀 TestFlow API Testing Framework\n'));

  if (options.verbose) {
    setLogLevel('debug');
  }

  console.log(chalk.gray(`Loading environment: ${options.env}`));
  const envConfig = EnvLoader.load(options.env, './config/environments');
  EnvLoader.expandVariables();

  console.log(chalk.gray(`API Base URL: ${process.env.API_BASE_URL}`));

  const context = new TestContext(process.env);

  const dataLoaderRegistry = new DataLoaderRegistry();

  console.log(chalk.gray(`Loading tests from: ${testPath}`));
  const fileLoader = dataLoaderRegistry.getFileLoader();
  
  let suites: TestSuite[] = [];
  const absolutePath = path.resolve(process.cwd(), testPath);

  try {
    if (absolutePath.endsWith('.yaml') || absolutePath.endsWith('.yml') || absolutePath.endsWith('.json')) {
      const suite = await fileLoader.loadTestSuites(absolutePath);
      suites = suite;
    } else {
      suites = await fileLoader.loadDirectory(absolutePath);
    }
  } catch (error) {
    throw new Error(`Failed to load tests from ${testPath}: ${error}`);
  }

  if (options.tags) {
    const filterTags = options.tags.split(',').map((t: string) => t.trim().toLowerCase());
    suites = suites.map(suite => ({
      ...suite,
      tests: suite.tests.filter(test => 
        test.tags?.some(tag => filterTags.includes(tag.toLowerCase()))
      )
    })).filter(suite => suite.tests.length > 0);
  }

  if (suites.length === 0) {
    console.log(chalk.yellow('No tests found matching criteria'));
    return;
  }

  console.log(chalk.gray(`Found ${suites.reduce((sum, s) => sum + s.tests.length, 0)} tests in ${suites.length} suites\n`));

  const runner = new TestRunner({
    context,
    httpTimeout: parseInt(process.env.TEST_TIMEOUT ?? '30000'),
    retryCount: parseInt(process.env.RETRY_COUNT ?? '0'),
    parallelWorkers: parseInt(options.parallel),
    stopOnFailure: options.stopOnFailure
  }, undefined, dataLoaderRegistry);

  if (options.email) {
    const emailPlugin = EmailPlugin.fromEnv();
    runner.registerPlugin(emailPlugin);
  }

  console.log(chalk.blue('Running tests...\n'));
  const startTime = Date.now();

  const result = await runner.runSuites(suites);
  const { report, success } = result;

  console.log(chalk.blue('\nGenerating reports...'));
  const reportFormats = options.report.split(',');
  const reportGenerator = new ReportGenerator(options.output, 'TestFlow Report');
  const reportPaths = await reportGenerator.generate(report, reportFormats);

  console.log(chalk.green('\nReports generated:'));
  reportPaths.forEach(p => console.log(chalk.gray(`  - ${p}`)));

  console.log(chalk.blue.bold('\n📊 Test Results Summary\n'));
  console.log(`  Total:  ${report.totalTests}`);
  console.log(`  ${chalk.green('Passed:')} ${report.passed}`);
  console.log(`  ${chalk.red('Failed:')} ${report.failed}`);
  console.log(`  ${chalk.yellow('Skipped:')} ${report.skipped}`);
  console.log(`  Pass Rate: ${report.passRate >= 80 ? chalk.green(report.passRate.toFixed(1) + '%') : chalk.red(report.passRate.toFixed(1) + '%')}`);
  console.log(`  Duration: ${formatDuration(report.duration)}`);

  if (!success) {
    console.log(chalk.red('\n❌ Tests failed!\n'));
    process.exit(1);
  } else {
    console.log(chalk.green('\n✅ All tests passed!\n'));
  }
}

async function listTests(testPath: string, options: any): Promise<void> {
  console.log(chalk.blue.bold('\n📋 Available Tests\n'));

  const fileLoader = new FileLoader();
  const absolutePath = path.resolve(process.cwd(), testPath);

  let suites: TestSuite[] = [];
  
  if (absolutePath.endsWith('.yaml') || absolutePath.endsWith('.yml') || absolutePath.endsWith('.json')) {
    suites = await fileLoader.loadTestSuites(absolutePath);
  } else {
    suites = await fileLoader.loadDirectory(absolutePath);
  }

  suites.forEach(suite => {
    console.log(chalk.cyan.bold(`\n${suite.name}`));
    console.log(chalk.gray(`  ID: ${suite.id}`));
    if (suite.description) {
      console.log(chalk.gray(`  Description: ${suite.description}`));
    }
    console.log(chalk.gray(`  Tests: ${suite.tests.length}`));
    
    suite.tests.forEach(test => {
      const status = test.enabled === false ? chalk.yellow('[DISABLED]') : chalk.green('[ENABLED]');
      console.log(`    ${status} ${test.name}`);
      if (test.tags?.length) {
        console.log(chalk.gray(`      Tags: ${test.tags.join(', ')}`));
      }
    });
  });
}

async function validateTests(testPath: string): Promise<void> {
  console.log(chalk.blue.bold('\n🔍 Validating Tests\n'));

  const fileLoader = new FileLoader();
  const absolutePath = path.resolve(process.cwd(), testPath);

  let suites: TestSuite[] = [];
  
  try {
    if (absolutePath.endsWith('.yaml') || absolutePath.endsWith('.yml') || absolutePath.endsWith('.json')) {
      suites = await fileLoader.loadTestSuites(absolutePath);
    } else {
      suites = await fileLoader.loadDirectory(absolutePath);
    }

    console.log(chalk.green(`✓ Loaded ${suites.length} test suites`));

    let totalTests = 0;
    let errors: string[] = [];

    suites.forEach(suite => {
      totalTests += suite.tests.length;
      suite.tests.forEach(test => {
        if (!test.id) {
          errors.push(`Suite "${suite.name}": Test missing ID`);
        }
        if (!test.name) {
          errors.push(`Suite "${suite.name}": Test missing name`);
        }
        if (!test.request) {
          errors.push(`Suite "${suite.name}": Test "${test.name}" missing request`);
        }
        if (!test.assertions || test.assertions.length === 0) {
          errors.push(`Suite "${suite.name}": Test "${test.name}" has no assertions`);
        }
      });
    });

    console.log(chalk.green(`✓ Validated ${totalTests} test cases`));

    if (errors.length > 0) {
      console.log(chalk.yellow(`\n⚠ Found ${errors.length} validation warnings:`));
      errors.forEach(err => console.log(chalk.yellow(`  - ${err}`)));
    } else {
      console.log(chalk.green('\n✓ All tests are valid'));
    }
  } catch (error) {
    console.log(chalk.red(`✗ Validation failed: ${error}`));
    throw error;
  }
}

async function manageEnv(action: string, options: any): Promise<void> {
  switch (action) {
    case 'list':
      console.log(chalk.blue.bold('\n🌐 Available Environments\n'));
      console.log('  - dev');
      console.log('  - staging');
      console.log('  - prod');
      console.log(chalk.gray(`\n  Current: ${process.env.ACTIVE_ENV ?? 'dev'}`));
      break;
    case 'switch':
      if (!options.name) {
        console.log(chalk.red('Please specify environment name with -n option'));
        return;
      }
      console.log(chalk.green(`Environment switched to: ${options.name}`));
      console.log(chalk.gray('Note: Set ACTIVE_ENV environment variable or use --env flag'));
      break;
    default:
      console.log(chalk.yellow(`Unknown action: ${action}`));
  }
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}m ${seconds}s`;
}

program.parse();
