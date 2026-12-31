#!/bin/bash
# DEVELOPMENT ONLY. Runs `npm run dev` inside a Gluetun VPN tunnel, video included. If the VPN drops, nothing gets out. The app itself has no VPN.
# Put Gluetun's settings in ~/.config/nans-telly/vpn.env (or VPN_ENV), for example VPN_SERVICE_PROVIDER, WIREGUARD_PRIVATE_KEY, SERVER_COUNTRIES.
# Usage: ./dev-vpn.sh [stop]
set -eu; cd "$(dirname "$0")"; ENV=${VPN_ENV:-$HOME/.config/nans-telly/vpn.env}; docker rm -f nan-dev nan-vpn >/dev/null 2>&1 || true; [ "${1:-}" != stop ] || exit 0
[ -f "$ENV" ] || { echo "No VPN settings in $ENV"; exit 1; }; [ -d node_modules ] || npm ci
docker run -d --name nan-vpn --restart unless-stopped --cap-add NET_ADMIN --device /dev/net/tun --env-file "$ENV" -e FIREWALL_INPUT_PORTS=5180,5181 -p 127.0.0.1:5180:5180 -p 127.0.0.1:5181:5181 qmcgaw/gluetun:v3 >/dev/null
for i in $(seq 40); do [ "$(docker inspect -f '{{.State.Health.Status}}' nan-vpn)" = healthy ] && break; [ "$i" != 40 ] || { echo "The VPN did not connect: docker logs nan-vpn"; exit 1; }; sleep 3; done
docker run -d --name nan-dev --init --restart unless-stopped --network container:nan-vpn --user "$(id -u):$(id -g)" -e HOST=0.0.0.0 -e VIDEO=here -v "$PWD:/app" -w /app node:22-slim npm run dev >/dev/null
sleep 3; echo "Going out through: $(docker exec nan-dev node -e 'fetch("https://ipinfo.io/json").then((r) => r.json()).then((j) => console.log(j.city, j.country, j.ip))')"; echo "http://localhost:5180/both"
