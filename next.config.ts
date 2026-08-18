import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloud Runへのデプロイ用にDockerイメージを最小化する standalone 出力を使う
  output: "standalone",
};

export default nextConfig;
