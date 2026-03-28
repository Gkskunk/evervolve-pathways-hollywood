#!/bin/bash
# Evervolve Pathways: Hollywood — VPS Deploy Script
# Run this on your Hostinger VPS at 72.62.167.224
# 
# One-liner to run this remotely:
# curl -fsSL https://raw.githubusercontent.com/Gkskunk/evervolve-pathways-hollywood/master/deploy/deploy-vps.sh | bash

set -e

echo "=== Evervolve Pathways: Hollywood — Deploying ==="

# Clone or update the repo
if [ -d "/root/evervolve-pathways-hollywood" ]; then
  echo "Updating existing installation..."
  cd /root/evervolve-pathways-hollywood
  git pull origin master
else
  echo "Cloning repository..."
  cd /root
  git clone https://github.com/Gkskunk/evervolve-pathways-hollywood.git
  cd /root/evervolve-pathways-hollywood
fi

echo "Building and starting Docker container..."
docker-compose down 2>/dev/null || true
docker-compose up -d --build

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Pathways is now running at: http://72.62.167.224:3100"
echo ""
echo "To add a subdomain (pathways.evervolve.ai), add this DNS record in Cloudflare:"
echo "  Type: A"
echo "  Name: pathways"  
echo "  Value: 72.62.167.224"
echo "  Proxy: DNS only (gray cloud)"
echo ""
echo "Then add to your Caddyfile:"
echo "  pathways.evervolve.ai {"
echo "      reverse_proxy localhost:3100"
echo "  }"
echo ""
echo "Reload Caddy: docker exec wao-caddy caddy reload --config /etc/caddy/Caddyfile"
echo ""
echo "Check status: docker ps | grep pathways"
echo "View logs: docker logs -f evervolve-pathways-hollywood"
