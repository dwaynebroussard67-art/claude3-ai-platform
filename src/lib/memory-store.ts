// In-memory fallback store.
//
// Used when DATABASE_URL is not configured (e.g. local demos, previews)
// so every feature of the app keeps working. Mirrors the PostgreSQL
// tables from `src/db/schema.ts` closely enough for the API routes and UI.

export interface ConversationRow {
  id: number;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageRow {
  id: number;
  conversationId: number;
  role: string;
  content: string;
  tokens: number | null;
  createdAt: Date;
}

export interface EvolvedSolutionRow {
  id: number;
  problemType: string;
  problemDescription: string;
  generation: number;
  fitness: number;
  genome: unknown;
  metadata: unknown;
  createdAt: Date;
}

export interface ConstraintProblemRow {
  id: number;
  name: string;
  description: string;
  variables: unknown;
  constraints: unknown;
  solution: Record<string, number> | null;
  solutionMethod: string | null;
  solvingTime: number | null;
  isSolved: boolean;
  createdAt: Date;
  solvedAt: Date | null;
}

export interface MemoryStore {
  conversations: ConversationRow[];
  messages: MessageRow[];
  evolvedSolutions: EvolvedSolutionRow[];
  constraintProblems: ConstraintProblemRow[];
}

let nextId = 1;

function makeId(): number {
  return nextId++;
}

const store: MemoryStore = {
  conversations: [],
  messages: [],
  evolvedSolutions: [],
  constraintProblems: [],
};

export const memoryStore = store;

function trim<T>(arr: T[], max: number): T[] {
  while (arr.length > max) arr.shift();
  return arr;
}

// ---- Conversations ----

export function createConversation(title: string): ConversationRow {
  const now = new Date();
  const conversation: ConversationRow = {
    id: makeId(),
    title: title || "New Conversation",
    createdAt: now,
    updatedAt: now,
  };
  store.conversations.unshift(conversation);
  trim(store.conversations, 500);
  return conversation;
}

export function listConversations(): ConversationRow[] {
  return [...store.conversations].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );
}

export function touchConversation(id: number): void {
  const conversation = store.conversations.find((c) => c.id === id);
  if (conversation) conversation.updatedAt = new Date();
}

// ---- Messages ----

export function addMessage(
  conversationId: number,
  role: string,
  content: string,
  tokens?: number | null
): MessageRow {
  const message: MessageRow = {
    id: makeId(),
    conversationId,
    role,
    content,
    tokens: tokens ?? null,
    createdAt: new Date(),
  };
  store.messages.push(message);
  trim(store.messages, 5000);
  touchConversation(conversationId);
  return message;
}

export function listMessages(conversationId: number): MessageRow[] {
  return store.messages
    .filter((m) => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

// ---- Evolved solutions ----

export function saveEvolvedSolution(input: {
  problemType: string;
  problemDescription: string;
  generation: number;
  fitness: number;
  genome: unknown;
  metadata: unknown;
}): EvolvedSolutionRow {
  const solution: EvolvedSolutionRow = {
    id: makeId(),
    problemType: input.problemType,
    problemDescription: input.problemDescription,
    generation: input.generation,
    fitness: input.fitness,
    genome: input.genome,
    metadata: input.metadata,
    createdAt: new Date(),
  };
  store.evolvedSolutions.push(solution);
  trim(store.evolvedSolutions, 500);
  return solution;
}

export function listEvolvedSolutions(limit: number): EvolvedSolutionRow[] {
  return [...store.evolvedSolutions]
    .sort((a, b) => b.fitness - a.fitness)
    .slice(0, limit);
}

// ---- Constraint problems ----

export function saveConstraintProblem(input: {
  name: string;
  description: string;
  variables: unknown;
  constraints: unknown;
  solution: Record<string, number> | null;
  solutionMethod: string;
  solvingTime: number;
  isSolved: boolean;
}): ConstraintProblemRow {
  const problem: ConstraintProblemRow = {
    id: makeId(),
    name: input.name,
    description: input.description,
    variables: input.variables,
    constraints: input.constraints,
    solution: input.solution,
    solutionMethod: input.solutionMethod,
    solvingTime: input.solvingTime,
    isSolved: input.isSolved,
    createdAt: new Date(),
    solvedAt: input.isSolved ? new Date() : null,
  };
  store.constraintProblems.push(problem);
  trim(store.constraintProblems, 500);
  return problem;
}

export function listConstraintProblems(limit: number): ConstraintProblemRow[] {
  return [...store.constraintProblems]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}
