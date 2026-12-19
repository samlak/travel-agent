import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
};

export default withEve(nextConfig);
