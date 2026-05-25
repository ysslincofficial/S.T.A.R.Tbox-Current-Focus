import { db, users, projects } from "@workspace/db";
import { eq } from "drizzle-orm";

export const DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001";
export const DEFAULT_PROJECT_ID = "00000000-0000-0000-0000-000000000001";

export async function seedDefaultProfile() {
  await db
    .insert(users)
    .values({ id: DEFAULT_USER_ID, name: "Default User" })
    .onConflictDoNothing();

  await db
    .insert(projects)
    .values({
      id: DEFAULT_PROJECT_ID,
      userId: DEFAULT_USER_ID,
      name: "My Project",
      description: "Default project",
    })
    .onConflictDoNothing();
}
