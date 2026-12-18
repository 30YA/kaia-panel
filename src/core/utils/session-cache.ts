import type { QueryClient } from "@tanstack/react-query";

const epochs = new WeakMap<QueryClient, number>();

export function clearSessionCache(client: QueryClient) {
  epochs.set(client, (epochs.get(client) ?? 0) + 1);
  client.clear();
}

export function captureSessionCache(client: QueryClient) {
  const epoch = epochs.get(client);
  return () => epochs.get(client) === epoch;
}
