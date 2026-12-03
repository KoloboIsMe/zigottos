import { type RouteConfig, index } from "@react-router/dev/routes";

import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("was", "routes/past.tsx"),
  route("is", "routes/present.tsx"),
  route("will", "routes/future.tsx"),
] satisfies RouteConfig;

export default [index("routes/home.tsx")] satisfies RouteConfig;
