import { NextRequest, NextResponse } from 'next/server';
import { GeneticProgramming, type GeneticConfig } from '@/lib/genetic-programming';
import { db } from '@/db';
import { evolvedSolutions } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { listEvolvedSolutions, saveEvolvedSolution } from '@/lib/memory-store';

export async function POST(request: NextRequest) {
  try {
    const { problemType, problemDescription, targetFunction, config } = await request.json();

    if (
      !targetFunction ||
      !Array.isArray(targetFunction.testCases) ||
      targetFunction.testCases.length === 0
    ) {
      return NextResponse.json(
        { error: 'A targetFunction with at least one test case is required.' },
        { status: 400 }
      );
    }

    // Create fitness function from target test cases
    const fitnessFunction = (evaluate: (vars: Record<string, number>) => number): number => {
      let totalError = 0;

      for (const testCase of targetFunction.testCases) {
        const result = evaluate(testCase.input);
        const expected = testCase.output;
        totalError += Math.abs(result - expected);
      }

      const avgError = totalError / targetFunction.testCases.length;
      // Convert error to fitness (0-1, where 1 is perfect)
      return 1 / (1 + avgError);
    };

    const gp = new GeneticProgramming(config as Partial<GeneticConfig>);
    const solutions: any[] = [];

    // Evolve with progress tracking
    const best = await gp.evolve(fitnessFunction, (generation, individual) => {
      solutions.push({
        generation,
        fitness: individual.fitness,
        expression: gp.geneToString(individual.genome),
      });
    });

    if (!best) {
      return NextResponse.json(
        { error: 'Evolution produced no result. Try increasing maxGenerations.' },
        { status: 500 }
      );
    }

    const expression = gp.geneToString(best.genome);

    // Persist best solution (database when configured, in-memory otherwise)
    let solutionId: number | null = null;
    if (db) {
      const [saved] = await db.insert(evolvedSolutions).values({
        problemType,
        problemDescription,
        generation: gp.getGeneration(),
        fitness: best.fitness,
        genome: best.genome,
        metadata: {
          expression,
          config,
          evolutionHistory: solutions.slice(-10), // Last 10 generations
        },
      }).returning();
      solutionId = saved.id;
    } else {
      solutionId = saveEvolvedSolution({
        problemType,
        problemDescription,
        generation: gp.getGeneration(),
        fitness: best.fitness,
        genome: best.genome,
        metadata: {
          expression,
          config,
          evolutionHistory: solutions.slice(-10),
        },
      }).id;
    }

    return NextResponse.json({
      success: true,
      solution: {
        id: solutionId,
        expression,
        fitness: best.fitness,
        generation: gp.getGeneration(),
        genome: best.genome,
      },
      history: solutions,
    });
  } catch (error: any) {
    console.error('Genetic evolution error:', error);
    return NextResponse.json(
      { error: error.message || 'Evolution failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');

    if (db) {
      const solutions = await db
        .select()
        .from(evolvedSolutions)
        .orderBy(desc(evolvedSolutions.fitness))
        .limit(limit);

      return NextResponse.json({ solutions });
    }

    return NextResponse.json({ solutions: listEvolvedSolutions(limit) });
  } catch (error: any) {
    console.error('Failed to fetch solutions:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch solutions' },
      { status: 500 }
    );
  }
}
