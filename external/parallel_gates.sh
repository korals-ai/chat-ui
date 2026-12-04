#!/usr/bin/env bash

run_parallel_gates() {
  local tmpdir
  tmpdir="$(mktemp -d)"
  local -a labels=() pids=() logs=()

  while [ "$#" -ge 2 ]; do
    local label="$1" cmd="$2"
    shift 2
    local logfile="$tmpdir/${#labels[@]}.log"
    labels+=("$label")
    logs+=("$logfile")
    ( eval "$cmd" ) >"$logfile" 2>&1 &
    pids+=("$!")
  done

  local failed=0 idx ec
  for idx in "${!pids[@]}"; do
    if wait "${pids[$idx]}"; then
      ec=0
    else
      ec=$?
    fi
    echo "--- ${labels[$idx]} ---"
    cat "${logs[$idx]}"
    if [ "$ec" -eq 0 ]; then
      log "  ✓ ${labels[$idx]} passed"
    else
      log "  ✗ ${labels[$idx]} FAILED"
      failed=1
    fi
  done

  rm -rf "$tmpdir"
  return "$failed"
}
