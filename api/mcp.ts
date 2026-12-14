import { createFetchHandler } from "../src/http.js";

const handler = createFetchHandler({
  apiKey: process.env.GARMIN_PERSONAL_API_KEY,
  bearerToken: process.env.MCP_BEARER_TOKEN || "",
  path: ["/mcp", "/api/mcp"],
});

export default {
  fetch(request: Request) {
    return handler(request);
  },
};
