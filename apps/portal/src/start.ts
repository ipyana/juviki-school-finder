import { createCsrfMiddleware, createStart } from "@tanstack/react-start";

// Defining this file opts out of Start's default, so protect server functions from
// cross-site requests explicitly.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
}));
