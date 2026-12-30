import { GraphQLClient } from 'graphql-request';

// graphql-request 7+ only accepts absolute URLs, so resolve API paths against the current origin.
// Browser only: call it from event handlers, effects or SWR fetchers.
export const createGraphQLClient = (path: string) =>
  new GraphQLClient(new URL(path, window.location.origin).toString());
