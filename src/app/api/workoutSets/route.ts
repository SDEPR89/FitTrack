import { db } from "@/src/db";
import { programExercises, workoutSets } from "@/src/db/schema";
import { NextResponse, NextRequest } from "next/server";
import { eq, and, InferInsertModel } from "drizzle-orm";

export const dynamic = "force-dynamic";

function getWorkspaceId(request: NextRequest): number | null {
  const header = request.headers.get("x-workspace-id");
  if (!header) return null;
  const id = Number(header);
  return Number.isNaN(id) ? null : id;
}

export async function GET(request: NextRequest) {
  try {
    const exerciseIdParam = request.nextUrl.searchParams.get("exerciseId");
    if (exerciseIdParam === null) {
      return NextResponse.json(
        { error: "exerciseId is required" },
        { status: 400 }
      );
    }
    const exerciseId = Number(exerciseIdParam);
    if (Number.isNaN(exerciseId)) {
      return NextResponse.json(
        { error: "exerciseId must be number" },
        { status: 400 }
      );
    }

    const workspaceId = getWorkspaceId(request);
    const programIdParam = request.nextUrl.searchParams.get("programId");
    const programId = programIdParam === null ? NaN : Number(programIdParam);
    if (!Number.isInteger(programId)) {
      return NextResponse.json(
        { error: "programId is required" },
        { status: 400 }
      );
    }

    const filters = [
      eq(workoutSets.exerciseId, exerciseId),
      eq(workoutSets.programId, programId),
    ];
    if (workspaceId !== null) filters.push(eq(workoutSets.workspaceId, workspaceId));
    const result = await db.select().from(workoutSets).where(and(...filters));

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body is missing or not valid JSON" },
        { status: 400 }
      );
    }

    const { setNumber, exerciseId, programId, weightKg, reps, isChecked } = body;

    if (!Number.isInteger(Number(exerciseId)) || !Number.isInteger(Number(programId))) {
      return NextResponse.json(
        { error: "exerciseId and programId are required" },
        { status: 400 }
      );
    }

    const programExercise = await db
      .select({ id: programExercises.id })
      .from(programExercises)
      .where(
        and(
          eq(programExercises.programId, Number(programId)),
          eq(programExercises.exerciseId, Number(exerciseId))
        )
      );
    if (programExercise.length === 0) {
      return NextResponse.json(
        { error: "Exercise is not part of this program" },
        { status: 400 }
      );
    }

    const workspaceId = getWorkspaceId(request);

    const createData: InferInsertModel<typeof workoutSets> = {
      exerciseId: Number(exerciseId),
      programId: Number(programId),
      workspaceId: workspaceId ?? null,
    };
    if (setNumber !== undefined) createData.setNumber = setNumber;
    if (weightKg !== undefined) createData.weightKg = weightKg;
    if (reps !== undefined) createData.reps = reps;
    if (isChecked !== undefined) createData.isChecked = isChecked;

    const createWorkout = await db
      .insert(workoutSets)
      .values(createData)
      .returning();

    return NextResponse.json(
      { message: "Workout set created successfully", data: createWorkout },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
