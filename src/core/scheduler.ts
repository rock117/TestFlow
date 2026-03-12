import { TestCase, Dependency, TestSuite } from '../types';
import { TestContext } from './context';

export interface ScheduledTest {
  testCase: TestCase;
  dependencies: string[];
  level: number;
}

export interface SchedulerResult {
  scheduled: ScheduledTest[];
  skipped: string[];
  cycles: string[][];
}

export class TestScheduler {
  private context: TestContext;

  constructor(context: TestContext) {
    this.context = context;
  }

  schedule(suite: TestSuite): SchedulerResult {
    const tests = suite.tests.filter(t => t.enabled !== false && t.skip !== true);
    const testMap = new Map<string, TestCase>();
    const depGraph = new Map<string, string[]>();
    const scheduled: ScheduledTest[] = [];
    const skipped: string[] = [];
    const cycles: string[][] = [];

    tests.forEach(test => {
      testMap.set(test.id, test);
      depGraph.set(test.id, []);
    });

    tests.forEach(test => {
      if (test.dependencies) {
        test.dependencies.forEach(dep => {
          if (testMap.has(dep.testName)) {
            depGraph.get(test.id)!.push(dep.testName);
          } else {
            skipped.push(test.id);
            depGraph.delete(test.id);
          }
        });
      }
    });

    const cycleResult = this.detectCycles(depGraph);
    cycles.push(...cycleResult);
    cycleResult.forEach(cycle => {
      cycle.forEach(node => {
        depGraph.delete(node);
        skipped.push(node);
      });
    });

    const sorted = this.topologicalSort(depGraph);
    const levelMap = this.calculateLevels(depGraph, sorted);

    sorted.forEach(testId => {
      const testCase = testMap.get(testId);
      if (testCase && depGraph.has(testId)) {
        scheduled.push({
          testCase,
          dependencies: depGraph.get(testId) || [],
          level: levelMap.get(testId) || 0
        });
      }
    });

    return { scheduled, skipped: [...new Set(skipped)], cycles };
  }

  scheduleMultiple(suites: TestSuite[]): Map<string, SchedulerResult> {
    const results = new Map<string, SchedulerResult>();
    suites.forEach(suite => {
      results.set(suite.id, this.schedule(suite));
    });
    return results;
  }

  canExecute(testId: string, completedTests: Set<string>, depGraph: Map<string, string[]>): boolean {
    const dependencies = depGraph.get(testId) || [];
    return dependencies.every(dep => completedTests.has(dep));
  }

  getExecutableTests(
    scheduled: ScheduledTest[],
    completedTests: Set<string>,
    inProgress: Set<string>
  ): ScheduledTest[] {
    return scheduled.filter(item => {
      if (completedTests.has(item.testCase.id) || inProgress.has(item.testCase.id)) {
        return false;
      }
      return item.dependencies.every(dep => completedTests.has(dep));
    });
  }

  groupByLevel(scheduled: ScheduledTest[]): Map<number, ScheduledTest[]> {
    const groups = new Map<number, ScheduledTest[]>();
    scheduled.forEach(item => {
      const level = item.level;
      if (!groups.has(level)) {
        groups.set(level, []);
      }
      groups.get(level)!.push(item);
    });
    return groups;
  }

  private detectCycles(depGraph: Map<string, string[]>): string[][] {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const path: string[] = [];

    const dfs = (node: string): boolean => {
      visited.add(node);
      recursionStack.add(node);
      path.push(node);

      const neighbors = depGraph.get(node) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (dfs(neighbor)) {
            return true;
          }
        } else if (recursionStack.has(neighbor)) {
          const cycleStart = path.indexOf(neighbor);
          cycles.push(path.slice(cycleStart));
          return true;
        }
      }

      path.pop();
      recursionStack.delete(node);
      return false;
    };

    depGraph.forEach((_, node) => {
      if (!visited.has(node)) {
        dfs(node);
      }
    });

    return cycles;
  }

  private topologicalSort(depGraph: Map<string, string[]>): string[] {
    const result: string[] = [];
    const visited = new Set<string>();
    const temp = new Set<string>();

    const visit = (node: string): boolean => {
      if (temp.has(node)) {
        return false;
      }
      if (visited.has(node)) {
        return true;
      }

      temp.add(node);

      const neighbors = depGraph.get(node) || [];
      for (const neighbor of neighbors) {
        if (!visit(neighbor)) {
          return false;
        }
      }

      temp.delete(node);
      visited.add(node);
      result.push(node);
      return true;
    };

    depGraph.forEach((_, node) => {
      if (!visited.has(node)) {
        visit(node);
      }
    });

    return result;
  }

  private calculateLevels(depGraph: Map<string, string[]>, sorted: string[]): Map<string, number> {
    const levels = new Map<string, number>();

    sorted.forEach(node => {
      const dependencies = depGraph.get(node) || [];
      if (dependencies.length === 0) {
        levels.set(node, 0);
      } else {
        const maxDepLevel = Math.max(
          ...dependencies.map(dep => levels.get(dep) ?? 0)
        );
        levels.set(node, maxDepLevel + 1);
      }
    });

    return levels;
  }
}
