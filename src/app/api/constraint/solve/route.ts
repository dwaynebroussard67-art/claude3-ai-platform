import { NextRequest, NextResponse } from 'next/server';
import {
  ConstraintSolver,
  Constraints,
  type CSProblem,
  type Constraint,
  type Variable,
} from '@/lib/constraint-solver';
import { db } from '@/db';
import { constraintProblems } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { listConstraintProblems, saveConstraintProblem } from '@/lib/memory-store';

// JSON-serializable constraint descriptor sent by the client.
// Functions can't cross the wire, so the client describes constraints by
// type + variables and we rebuild real predicates server-side.
interface ConstraintDescriptor {
  type: string;
  variables: string[];
  description: string;
  target?: number;
}

interface ProblemDescriptor {
  variables: Array<{ name: string; domain: number[] }>;
  constraints: ConstraintDescriptor[];
}

function buildPredicates(descriptors: ConstraintDescriptor[]): Constraint[] {
  return descriptors.map((descriptor) => {
    // A predicate already attached (only possible for in-process callers).
    if (typeof (descriptor as Partial<Constraint>).predicate === 'function') {
      return descriptor as unknown as Constraint;
    }

    switch (descriptor.type) {
      case 'global':
        return Constraints.allDifferent(descriptor.variables);
      case 'binary':
        return Constraints.notEquals(descriptor.variables[0], descriptor.variables[1]);
      case 'nqueens':
        return Constraints.queensNoAttack(descriptor.variables);
      case 'sum':
        return Constraints.sum(
          descriptor.variables,
          typeof descriptor.target === 'number' ? descriptor.target : 0
        );
      default:
        throw new Error(
          `Unknown constraint type "${descriptor.type}" for "${descriptor.description}". ` +
            'Supported types: global, binary, nqueens, sum.'
        );
    }
  });
}

function hydrateProblem(problem: ProblemDescriptor): CSProblem {
  const variables: Variable[] = problem.variables.map((v) => ({
    name: v.name,
    domain: v.domain,
  }));

  const constraints: Constraint[] = buildPredicates(problem.constraints);

  return { variables, constraints };
}

export async function POST(request: NextRequest) {
  try {
    const { name, description, problem } = await request.json();

    if (!problem || !Array.isArray(problem.variables) || !Array.isArray(problem.constraints)) {
      return NextResponse.json(
        { error: 'Invalid problem definition: variables and constraints arrays are required.' },
        { status: 400 }
      );
    }

    const hydrated = hydrateProblem(problem);

    const solver = new ConstraintSolver(hydrated);
    const startTime = Date.now();

    const solution = solver.solve();
    const solvingTime = Date.now() - startTime;

    // Persist (database when configured, in-memory otherwise)
    const serializedConstraints = problem.constraints.map((c: ConstraintDescriptor) => ({
      type: c.type,
      variables: c.variables,
      description: c.description,
    }));

    let problemId: number | null = null;
    if (db) {
      const [saved] = await db.insert(constraintProblems).values({
        name,
        description,
        variables: problem.variables,
        constraints: serializedConstraints,
        solution: solution?.assignment || null,
        solutionMethod: 'backtracking',
        solvingTime,
        isSolved: solution !== null,
        solvedAt: solution ? new Date() : null,
      }).returning();
      problemId = saved.id;
    } else {
      problemId = saveConstraintProblem({
        name,
        description,
        variables: problem.variables,
        constraints: serializedConstraints,
        solution: solution?.assignment || null,
        solutionMethod: 'backtracking',
        solvingTime,
        isSolved: solution !== null,
      }).id;
    }

    return NextResponse.json({
      success: solution !== null,
      solution: solution?.assignment || null,
      backtrackCount: solution?.backtrackCount || 0,
      timeMs: solvingTime,
      problemId,
    });
  } catch (error: any) {
    console.error('Constraint solving error:', error);
    return NextResponse.json(
      { error: error.message || 'Solving failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');

    if (db) {
      const problems = await db
        .select()
        .from(constraintProblems)
        .orderBy(desc(constraintProblems.createdAt))
        .limit(limit);

      return NextResponse.json({ problems });
    }

    return NextResponse.json({ problems: listConstraintProblems(limit) });
  } catch (error: any) {
    console.error('Failed to fetch problems:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch problems' },
      { status: 500 }
    );
  }
}
