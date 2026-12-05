import os from 'node:os';

function getLocalNetworkHosts() {
  const hosts = new Set(['localhost', '127.0.0.1', '0.0.0.0']);
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && entry.address) {
        hosts.add(entry.address);
      }
    }
  }
  return Array.from(hosts);
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: getLocalNetworkHosts(),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
