#!/usr/bin/env bash
# Writes .env with new random keys. The Makefile runs this only if there is no .env yet.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -e .env ]; then
  echo "There already is a .env" >&2
  exit 1
fi

# Not inside the text below: there, the script would go on if openssl fails
auth_secret=$(openssl rand -hex 32)
github_secret=$(openssl rand -hex 32)

# Only you can read the file
umask 077
cat > .env <<END_OF_ENV
# The README lists all settings

# The address of the app in the browser
BETTER_AUTH_URL=http://localhost:3000

# Encrypts the sessions. With a new one, everybody has to sign in again.
BETTER_AUTH_SECRET=$auth_secret

# Starts the stand-in for GitHub too. For the real GitHub, delete these two lines, and use the ID and
# the secret of your OAuth app below. The README has the steps.
COMPOSE_FILE=docker-compose.yml:stand-in/docker-compose.yml
STAND_IN_URL=http://localhost:4010

AUTH_GITHUB_ID=stand-in
AUTH_GITHUB_SECRET=$github_secret
END_OF_ENV
echo "Created .env with new keys"
