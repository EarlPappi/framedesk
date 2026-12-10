import { http, HttpResponse } from "msw";
import { GRAPHQL_ENDPOINT } from "@/graphql/endpoint";
import type { GraphQLRequestBody, MockGraphQLServer } from "./server";

export function createHandlers(server: MockGraphQLServer) {
  return [
    http.post(`*${GRAPHQL_ENDPOINT}`, async ({ request }) => {
      const body = (await request.json()) as GraphQLRequestBody;
      const response = await server.handle(body, request.signal);
      if (request.signal.aborted) return HttpResponse.error();
      return HttpResponse.json(response.body, { status: response.status });
    }),
  ];
}
