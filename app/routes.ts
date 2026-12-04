import { type RouteConfig, route, index } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("was", "routes/past.tsx"),
  route("is", "routes/present.tsx"),
  route("is/frise", "routes/present-frise.tsx"),
  route("will", "routes/future.tsx"),
  route("apercu-temp", "routes/apercu-temp.tsx"),
] satisfies RouteConfig;
