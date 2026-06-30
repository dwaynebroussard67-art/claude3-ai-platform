import { NextRequest, NextResponse } from 'next/server';
import { GeneticProgramming, type GeneticConfig } from '@/lib/genetic-programming';
import { db } from '@/db';
import { evolvedSolutions } from '@/db/schema';

export async function POST(request: NextRequest) {
  try {
    const { problemType, problemDescription, targetFunction, config } = await request.json();

    // Create fitness function from target
    const fitnessFunction = (evaluate: (vars: Record<string, number>) => number): number => {
      let totalError = 0;
      let count = 0;

      // Test cases
      for (const testCase of targetFunction.testCases) {
        const result = evaluate(testCase.input);
        const expected = testCase.output;
        const error = Math.abs(result - expected);
        totalError += error;
        count++;
      }

      const avgError = totalError / count;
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

    // Save best solution to database
    const [saved] = await db.insert(evolvedSolutions).values({
      problemType,
      problemDescription,
      generation: gp.getGeneration(),
      fitness: best.fitness,
      genome: best.genome,
      metadata: {
        expression: gp.geneToString(best.genome),
        config,
        evolutionHistory: solutions.slice(-10), // Last 10 generations
      },
    }).returning();

    return NextResponse.json({
      success: true,
      solution: {
        id: saved.id,
        expression: gp.geneToString(best.genome),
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

    const solutions = await db
      .select()
      .from(evolvedSolutions)
      .orderBy(evolvedSolutions.fitness)
      .limit(limit);

    return NextResponse.json({ solutions });
  } catch (error: any) {
    console.error('Failed to fetch solutions:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch solutions' },
      { status: 500 }
    );
  }
}
