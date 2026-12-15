#!/bin/sh
# 단일 검증 명령: typecheck → lint → test. 첫 실패에서 멈추고 요약만 출력한다.
for step in typecheck lint test; do
  out=$(npm run --silent "$step" 2>&1)
  if [ $? -ne 0 ]; then
    echo "FAIL $step"
    echo "$out" | tail -n 30
    exit 1
  fi
  echo "ok   $step"
done
