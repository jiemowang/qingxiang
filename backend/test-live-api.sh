#!/bin/bash
API="http://localhost:3001/api"
USER1=1
USER2=2

echo "====== 直播模块 API 测试 ======"
echo ""

# 1. 创建直播测试
echo "【测试1】创建直播"
RESULT=$(curl -s -X POST "$API/lives" -H "Content-Type: application/json" -H "x-user-id: $USER1" -d '{"title":"自动化测试直播","description":"这是自动化测试创建的直播","start_time":"2026-04-28T10:00:00","permission_type":"public"}')
LIVE_ID=$(echo $RESULT | grep -o '"id":[0-9]*' | grep -o '[0-9]*')
echo "创建结果: $RESULT"
echo "直播ID: $LIVE_ID"
echo ""

# 2. 获取直播列表
echo "【测试2】获取直播列表"
curl -s "$API/lives" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('总数:', d['total'], '列表:', [l['title'] for l in d['lives']])" 2>/dev/null || curl -s "$API/lives" -H "x-user-id: $USER1"
echo ""

# 3. 获取直播详情
echo "【测试3】获取直播详情"
curl -s "$API/lives/$LIVE_ID" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('标题:', d['title'], '状态:', d['status'], '可编辑:', d['can_edit'])" 2>/dev/null || curl -s "$API/lives/$LIVE_ID" -H "x-user-id: $USER1"
echo ""

# 4. 预约直播测试
echo "【测试4】预约直播"
curl -s -X POST "$API/lives/$LIVE_ID/reserve" -H "x-user-id: $USER2"
echo ""
echo "【测试5】检查预约状态"
curl -s "$API/lives/$LIVE_ID" -H "x-user-id: $USER2" | python3 -c "import sys,json; d=json.load(sys.stdin); print('已预约:', d['is_reserved'], '预约数:', d['reservation_count'])" 2>/dev/null
echo ""

# 5. 取消预约
echo "【测试6】取消预约"
curl -s -X DELETE "$API/lives/$LIVE_ID/reserve" -H "x-user-id: $USER2"
echo ""

# 6. 开始直播
echo "【测试7】开始直播"
curl -s -X PUT "$API/lives/$LIVE_ID/start" -H "x-user-id: $USER1"
echo ""

# 7. 检查状态变化
echo "【测试8】验证状态变为ongoing"
curl -s "$API/lives/$LIVE_ID" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('状态:', d['status'])" 2>/dev/null
echo ""

# 8. 结束直播
echo "【测试9】结束直播"
curl -s -X PUT "$API/lives/$LIVE_ID/end" -H "x-user-id: $USER1"
echo ""

# 9. 检查回放
echo "【测试10】验证状态变为ended且有回放"
curl -s "$API/lives/$LIVE_ID" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('状态:', d['status'], '有回放:', d['has_recording'], '回放地址:', d.get('recording_url','N/A'))" 2>/dev/null
echo ""

# 10. 统计接口
echo "【测试11】获取统计数据"
curl -s "$API/lives/$LIVE_ID/stats" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('峰值:', d['peak_viewers'], '累计:', d['total_viewers'], '预约数:', d['reservation_count'])" 2>/dev/null
echo ""

# 11. 权限测试 - 创建私有直播
echo "【测试12】创建私有直播"
PRIVATE_RESULT=$(curl -s -X POST "$API/lives" -H "Content-Type: application/json" -H "x-user-id: $USER1" -d '{"title":"私有测试直播","description":"私有直播","start_time":"2026-04-29T10:00:00","permission_type":"private"}')
PRIVATE_ID=$(echo $PRIVATE_RESULT | grep -o '"id":[0-9]*' | grep -o '[0-9]*')
echo "私有直播ID: $PRIVATE_ID"
echo ""

# 12. 创建者查看私有直播
echo "【测试13】创建者查看私有直播"
curl -s "$API/lives/$PRIVATE_ID" -H "x-user-id: $USER1" | python3 -c "import sys,json; d=json.load(sys.stdin); print('标题:', d.get('title','ERROR'), '权限:', d.get('permission_type','N/A'))" 2>/dev/null
echo ""

# 13. 非创建者查看私有直播
echo "【测试14】非创建者查看私有直播（应失败）"
curl -s "$API/lives/$PRIVATE_ID" -H "x-user-id: $USER2"
echo ""

echo "====== 测试完成 ======"
