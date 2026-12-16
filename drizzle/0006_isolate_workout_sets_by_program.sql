ALTER TABLE "workout_sets" ADD COLUMN "program_id" integer;
--> statement-breakpoint
WITH ranked_programs AS (
	SELECT
		ws.id AS workout_set_id,
		pe.program_id,
		ROW_NUMBER() OVER (PARTITION BY ws.id ORDER BY p.id) AS program_rank
	FROM "workout_sets" ws
	JOIN "program_exercises" pe ON pe.exercise_id = ws.exercise_id
	JOIN "programs" p ON p.id = pe.program_id
	WHERE p.workspace_id IS NOT DISTINCT FROM ws.workspace_id
)
UPDATE "workout_sets" ws
SET "program_id" = ranked_programs.program_id
FROM ranked_programs
WHERE ranked_programs.workout_set_id = ws.id
	AND ranked_programs.program_rank = 1;
--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_program_id_programs_id_fk"
	FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "workout_sets_program_id_exercise_id_idx"
	ON "workout_sets" USING btree ("program_id", "exercise_id");
