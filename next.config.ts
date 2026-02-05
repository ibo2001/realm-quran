import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mark Realm as external - it will be loaded at runtime by Node.js
  // This prevents webpack from trying to bundle the native .node files
  serverComponentsExternalPackages: ["realm"],
  
  // Use webpack for native module support (Realm requires native bindings)
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Mark Realm as external to prevent webpack from bundling it
      // This allows Node.js to load the native .node files at runtime
      config.externals = config.externals || [];
      
      // Handle different externals formats
      if (Array.isArray(config.externals)) {
        config.externals.push("realm");
      } else if (typeof config.externals === "object") {
        config.externals = [config.externals, "realm"];
      } else {
        config.externals = [config.externals, "realm"];
      }
    }
    
    return config;
  },
  // Add empty turbopack config to silence warning (we use webpack for native modules)
  turbopack: {},
};

export default nextConfig;
