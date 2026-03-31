from flask import Flask, request, jsonify, send_from_directory
import os
import requests
import json
import uuid
import sys

# 动态导入发布逻辑
# 确定路径，兼容用户之前 clone 到的位置
possible_paths = [
    os.path.join(os.getcwd(), "..", "publisher"), # 情况 1: 在 web_studio 里运行
    os.getcwd() # 情况 2: 在根目录运行
]
for p in possible_paths:
    if os.path.exists(os.path.join(p, "publisher.py")):
        sys.path.append(p)
        break

from publisher import WeChatPublisher

app = Flask(__name__, static_folder=".")

@app.route("/")
def index():
    return send_from_directory(".", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(".", path)

@app.route("/api/generate", methods=["POST"])
def generate_article():
    # 从 HTTP Header 获取硅基流动的 Key (由前端从 localStorage 传回)
    api_key = request.headers.get("X-Silicon-Key")
    if not api_key:
        return jsonify({"error": "请在前端设置界面配置 AI API Key"}), 400
        
    data = request.json
    prompt = data.get("prompt", "")
    
    if not prompt: return jsonify({"error": "Prompt 不能为空"}), 400
    
    url = "https://api.siliconflow.cn/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": "Qwen/Qwen2.5-72B-Instruct",
        "messages": [
            {"role": "system", "content": "你是一位专业的微信公众号创作者。请根据用户的需求，生成一篇结构化的、有趣的、适合公众号阅读的内容。"},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=60)
        result = response.json()
        
        if "choices" in result:
            markdown_content = result["choices"][0]["message"]["content"]
            return jsonify({"markdown": markdown_content})
        else:
            return jsonify({"error": f"AI 生成失败: {result.get('error', {}).get('message', '权限或参数错误')}"}), 500
            
    except Exception as e:
        return jsonify({"error": f"连接 AI 服务失败: {str(e)}"}), 500

@app.route("/api/publish", methods=["POST"])
def publish_to_wechat():
    # 从 HTTP Header 获取公众号账号信息
    app_id = request.headers.get("X-We-Appid")
    app_secret = request.headers.get("X-We-Secret")
    
    if not app_id or not app_secret:
        return jsonify({"error": "请在前端设置界面配置微信账号信息"}), 400
        
    data = request.json
    markdown = data.get("markdown", "")
    if not markdown: return jsonify({"error": "内容为空"}), 400
    
    temp_filename = f"temp_{uuid.uuid4().hex}.md"
    try:
        with open(temp_filename, "w", encoding="utf-8") as f:
            f.write(markdown)
        
        # 初始化发布器
        publisher = WeChatPublisher(app_id, app_secret)
        
        # 尝试获取封面并推送
        thumb_media_id = publisher.upload_default_cover()
        
        # 提取标题
        title = "AI 文章分享"
        for line in markdown.split('\n'):
            if line.startswith('# '):
                title = line[2:].strip()
                break
        
        media_id = publisher.publish_from_markdown(
            markdown_file=temp_filename,
            title=title,
            thumb_media_id=thumb_media_id
        )
        
        os.remove(temp_filename)
        
        if media_id:
            return jsonify({"success": True, "media_id": media_id})
        else:
            return jsonify({"success": False, "error": "发布失败，请检查微信公众平台白名单配置"}), 500

    except Exception as e:
        if os.path.exists(temp_filename): os.remove(temp_filename)
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    print("\n" + "="*50)
    print("🚀 WeChat AI Studio V2.0 (可视化配置版) 已启动")
    print("👉 请在浏览器访问: http://127.0.0.1:5000")
    print("="*50 + "\n")
    app.run(port=5000, debug=True)
