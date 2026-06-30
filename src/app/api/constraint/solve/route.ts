import { NextRequest, NextResponse } from 'next/server';
import { ConstraintSolver, type CSProblem } from '@/lib/constraint-solver';
import { db } from '@/db';
import { constraintProblems } from '@/db/schema';

export async function POST(request: NextRequest) {
  try {
    const { name, description, problem } = await request.json();

    const solver = new ConstraintSolver(problem as CSProblem);
    const startTime = Date.now();
    
    const solution = solver.solve();
    const solvingTime = Date.now() - startTime;

    // Save to database
    const [saved] = await db.insert(constraintProblems).values({
      name,
      description,
      variables: problem.variables,
      constraints: problem.constraints.map((c: any) => ({
        type: c.type,
        variables: c.variables,
        description: c.description,
      })),
      solution: solution?.assignment || null,
      solutionMethod: 'backtracking',
      solvingTime,
      isSolved: solution !== null,
      solvedAt: solution ? new Date() : null,
    }).returning();

    return NextResponse.json({
      success: solution !== null,
      solution: solution?.assignment || null,
      backtrackCount: solution?.backtrackCount || 0,
      timeMs: solvingTime,
      problemId: saved.id,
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

    const problems = await db
      .select()
      .from(constraintProblems)
      .orderBy(constraintProblems.createdAt)
      .limit(limit);

    return NextResponse.json({ problems });
  } catch (error: any) {
    console.error('Failed to fetch problems:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch problems' },
      { status: 500 }
    );
  }
}
