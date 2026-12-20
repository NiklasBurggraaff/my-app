import { createFileRoute } from "@tanstack/solid-router";
import { ConvexClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { createSignal, onCleanup, onMount } from "solid-js";

export const Route = createFileRoute("/")({ component: Home });

const healthCheck = makeFunctionReference<"query", Record<string, never>, { status: "connected" }>(
  "health:check",
);

function Home() {
  const [status, setStatus] = createSignal("Connecting to Convex…");

  onMount(() => {
    const url = import.meta.env.VITE_CONVEX_URL;
    if (!url) {
      setStatus("Run npm run dev:full from the personal-app directory to configure Convex.");
      return;
    }

    const client = new ConvexClient(url);
    const unsubscribe = client.onUpdate(
      healthCheck,
      {},
      (result) =>
        setStatus(result.status === "connected" ? "Connected to Convex" : "Unexpected response"),
      () => setStatus("Convex health check failed. Check the backend terminal."),
    );
    onCleanup(() => {
      unsubscribe();
      void client.close();
    });
  });

  return (
    <>
      <h1>Personal App</h1>
      <p role="status">{status()}</p>
    </>
  );
}
