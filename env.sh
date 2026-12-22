#!/bin/bash
# env.sh — Runtime environment injection script
#
# This script runs at container startup (before nginx starts) and:
#  1. Reads every VITE_* variable from the container OS environment.
#  2. Writes the resolved values to env-config.js (window._env_).
#  3. Automatically extracts all HTTP/HTTPS origins from those variables
#     and regenerates OidcTrustedDomains.js for the OIDC Service Worker.

OUT_DIR=/tmp/runtime-config
mkdir -p "$OUT_DIR" || exit 1

# ── Generate env-config.js & Collect Trusted Origins ────────────────────
rm -f "$OUT_DIR/env-config.js"
touch "$OUT_DIR/env-config.js"

echo "window._env_ = {" >> "$OUT_DIR/env-config.js"

TRUSTED_ORIGINS=()
INJECTED_KEYS=()

while IFS='=' read -r varname value; do
  case "$varname" in
    VITE_*) ;;
    *) continue ;;
  esac

  if [[ -z "$varname" ]]; then
    continue
  fi

  INJECTED_KEYS+=("$varname")

  # Strip surrounding quotes if present
  if [[ ${#value} -ge 2 ]]; then
    _first="${value:0:1}"
    _last="${value: -1}"
    if [[ "$_first" == '"' && "$_last" == '"' ]] \
    || [[ "$_first" == "'" && "$_last" == "'" ]]; then
      value="${value:1:${#value}-2}"
    fi
  fi

  # Escape backslashes and double quotes
  _escaped=$(printf '%s' "$value" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')

  # Write booleans without quotes; strings with quotes
  if [[ "$_escaped" == "true" ]] || [[ "$_escaped" == "false" ]]; then
    echo "  $varname: $_escaped," >> "$OUT_DIR/env-config.js"
  else
    echo "  $varname: \"$_escaped\"," >> "$OUT_DIR/env-config.js"
  fi

  # Automatically detect HTTP/HTTPS URLs and extract their scheme+host origin
  if [[ "$value" =~ ^https?:// ]]; then
    origin=$(echo "$value" | sed -E 's|^(https?://[^/]+).*|\1|')
    if [[ -n "$origin" ]]; then
      esc_origin=$(echo "$origin" | sed 's/\./\\\\./g')
      if [[ ! " ${TRUSTED_ORIGINS[*]} " =~ " ${esc_origin} " ]]; then
        TRUSTED_ORIGINS+=("$esc_origin")
      fi
    fi
  fi
done < <(env)

echo "}" >> "$OUT_DIR/env-config.js"

echo "[env.sh] Injected ${#INJECTED_KEYS[@]} VITE_* variable(s): ${INJECTED_KEYS[*]}"

# ── Regenerate OidcTrustedDomains.js dynamically ─────────────────────────
write_trusted_domains() {
  local file="$1"

  cat <<EOF > "$file"
const trustedDomains = {
  default: [
EOF

  local count=${#TRUSTED_ORIGINS[@]}
  local idx=0
  for origin in "${TRUSTED_ORIGINS[@]}"; do
    idx=$((idx + 1))
    if [ $idx -lt $count ]; then
      echo "    new RegExp('^${origin}')," >> "$file"
    else
      echo "    new RegExp('^${origin}')" >> "$file"
    fi
  done

  cat <<EOF >> "$file"
  ],
};
EOF
}

write_trusted_domains "$OUT_DIR/OidcTrustedDomains.js"
