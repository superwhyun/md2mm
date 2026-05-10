#!/bin/bash
# LLM Proxy API 수동 검증 스크립트
# 사용법: vercel dev 또는 npm run dev 로 서버 실행 후 ./tests/api/test-proxy.sh

BASE="http://localhost:3000/api/llm-proxy"

echo "=== 1. 잘못된 API Key → auth 에러 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"anthropic","apiKey":"invalid-key","model":"claude-haiku-4-5-20251001","messages":[{"role":"user","content":"hi"}]}' \
  | python3 -m json.tool
echo ""

echo "=== 2. provider 필드 없음 → 400 에러 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"test","model":"test","messages":[]}' \
  | python3 -m json.tool
echo ""

echo "=== 3. messages 빈 배열 → 서버 에러 또는 빈 응답 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"openai","apiKey":"invalid","model":"gpt-4o","messages":[]}' \
  | python3 -m json.tool
echo ""

echo "=== 4. compatible provider + baseUrl ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"compatible","apiKey":"test","model":"test","baseUrl":"http://localhost:9999","messages":[{"role":"user","content":"hi"}]}' \
  | python3 -m json.tool
echo ""

echo "=== 5. Content-Type 없이 요청 → 에러 ==="
curl -s -X POST $BASE \
  -d '{"provider":"anthropic","apiKey":"test","model":"test","messages":[]}' \
  | python3 -m json.tool
echo ""

echo "=== 6. GET 요청 → 405 또는 에러 ==="
curl -s -X GET $BASE | python3 -m json.tool
echo ""

echo "=== 모든 테스트 완료 ==="
