/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets the site read data/standings.csv as plain text.
  webpack(config) {
    config.module.rules.push({ test: /\.csv$/, type: "asset/source" });
    return config;
  },
};

export default nextConfig;
