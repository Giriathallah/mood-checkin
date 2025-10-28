import { EventEmitter } from "node:events";
export const bus = new EventEmitter({ captureRejections: true });
// Example: log only event names in dev (no payloads to avoid leaking data)
if (process.env.NODE_ENV !== "production") {
    bus.on("mood.created", () => {
        // eslint-disable-next-line no-console
        console.log("[bus] mood.created");
    });
}
