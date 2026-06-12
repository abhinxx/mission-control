"use server";

import { revalidatePath } from "next/cache";
import { createTask, setTaskStatus, type NewTaskInput } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

export async function updateTaskStatus(id: string, status: TaskStatus) {
  await setTaskStatus(id, status);
  revalidatePath("/");
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${id}`);
}

export async function addTask(input: NewTaskInput) {
  if (!input.title?.trim()) return { ok: false as const, error: "Title is required" };
  const task = await createTask(input);
  revalidatePath("/");
  revalidatePath("/tasks");
  return { ok: true as const, id: task.id };
}
