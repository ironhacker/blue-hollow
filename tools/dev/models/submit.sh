n=$1; A=https://api.tripo3d.ai/v2/openapi
T=$(curl -sS -m 60 -F "file=@c-$n.png;type=image/png" $A/upload/sts | python3 -c "import json,sys;print(json.load(sys.stdin)['data']['image_token'])") || exit 1
curl -sS -m 60 -H 'Content-Type: application/json' $A/task -d "{\"type\":\"image_to_model\",\"model_version\":\"v3.1-20260211\",\"file\":{\"type\":\"png\",\"file_token\":\"$T\"},\"texture\":true,\"pbr\":true,\"texture_quality\":\"detailed\",\"face_limit\":60000}" | tee mers/$n.sub | python3 -c "import json,sys;print(json.load(sys.stdin)['data']['task_id'])" > mers/$n.id || cat mers/$n.sub
