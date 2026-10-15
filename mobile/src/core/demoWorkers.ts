import type { CreateWorkerInput, User } from "./types";

/**
 * In-memory registry of demo workers, used when the API is not reachable.
 * Workers created from the government panel are added here so they show up in
 * the assignment selector during the demo.
 */
const workers: User[] = [
  { id: "mock-worker-1", fullName: "Ana Ruiz", email: "ana@demo.com", role: "WORKER" },
  { id: "mock-worker-2", fullName: "Luis Soto", email: "luis@demo.com", role: "WORKER" },
];

/** Workers available to assign reports to (newest first). */
export function listDemoWorkers(): User[] {
  return workers;
}

/** Registers a worker locally and returns the created user. */
export function createDemoWorker(input: CreateWorkerInput): User {
  const worker: User = {
    id: `demo-worker-${Date.now()}`,
    fullName: input.fullName,
    email: input.email,
    role: "WORKER",
  };
  workers.unshift(worker);
  return worker;
}
