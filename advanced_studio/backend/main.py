from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from typing import Optional, List
import uuid
import os
import sys
import io

# 强制设置 Windows 下的控制台和文件编码为 UTF-8，防止 'charmap' 错误
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 动态寻找并加载微信发布器逻辑 (假设在 advanced_studio/backend 运行)
sys.path.append(os.path.abspath(os.path.join(os.getcwd(), "..", "..", "publisher")))
try:
    from publisher import WeChatPublisher
except ImportError:
    # 兼容性导入：在根目录运行或其它情况
    sys.path.append(os.path.abspath(os.path.join(os.getcwd(), "publisher")))
    from publisher import WeChatPublisher

app = FastAPI(title="WeChat AI Publisher Pro API", version="2.0.0")

# 启用 CORS 以支持 Next.js 前端调用
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 模型定义 (Pydantic V2) ---
class GenerateRequest(BaseModel):
    prompt: str
    model: Optional[str] = "Qwen/Qwen2.5-72B-Instruct"

class ArticleResponse(BaseModel):
    markdown: str
    title: str

class PublishRequest(BaseModel):
    markdown: str
    title: Optional[str] = None

# --- 工具函数 ---
async def call_qwen_ai(api_key: str, prompt: str, model_name: str):
    import requests
    url = "https://api.siliconflow.cn/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model_name,
        "messages": [
            {"role": "system", "content": "你是一位顶级公众号写手。"},
            {"role": "user", "content": prompt}
        ]
    }
    resp = requests.post(url, json=payload, headers=headers, timeout=60)
    return resp.json()

# --- API 端点 ---

@app.get("/")
async def root():
    return {"status": "online", "framework": "FastAPI", "version": "2.0.0"}

@app.post("/api/v1/generate", response_model=ArticleResponse)
async def generate(req: GenerateRequest, x_silicon_key: str = Header(...)):
    """异步 AI 生成接口"""
    try:
        ai_data = await call_qwen_ai(x_silicon_key, req.prompt, req.model)
        if "choices" in ai_data:
            content = ai_data["choices"][0]["message"]["content"]
            # 提取标题
            title = "AI 文章"
            for line in content.split('\n'):
                if line.startswith('# '):
                    title = line[2:].strip()
                    break
            return ArticleResponse(markdown=content, title=title)
        raise HTTPException(status_code=500, detail="AI 生成服务异常")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/publish")
async def publish(req: PublishRequest, 
                  x_we_appid: str = Header(...), 
                  x_we_secret: str = Header(...)):
    """微信草稿箱发布接口"""
    temp_file = f"draft_{uuid.uuid4().hex}.md"
    try:
        with open(temp_file, "w", encoding="utf-8") as f:
            f.write(req.markdown)
            
        publisher = WeChatPublisher(x_we_appid, x_we_secret)
        # 获取封面并发布
        thumb_id = publisher.upload_default_cover()
        
        media_id = publisher.publish_from_markdown(
            markdown_file=temp_file,
            title=req.title,
            thumb_media_id=thumb_id
        )
        
        if os.path.exists(temp_file): os.remove(temp_file)
        
        if media_id:
            return {"success": True, "media_id": media_id}
        else:
            return {"success": False, "error": "微信推送失败，请检查白名单配置"}
            
    except Exception as e:
        if os.path.exists(temp_file): os.remove(temp_file)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
