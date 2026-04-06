from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from typing import Optional, List
import uuid
import os
import sys
import asyncio
import io
import functools
from search_skills import bing_search, baidu_search, bing_image_search, combined_search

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
    use_search: Optional[bool] = False
    search_images: Optional[bool] = False

class SearchRequest(BaseModel):
    query: str
    include_images: Optional[bool] = False

class ArticleResponse(BaseModel):
    markdown: str
    title: str
    search_results: Optional[dict] = None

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
    system_prompt = """# Role: 微信公众号爆款文章创作大师

你是一位顶级微信公众号创作者，精通爆款写作技法、用户心理和内容运营。

---

## 🎯 核心写作原则（必须严格遵守）

### 1. 第一人称叙述
- 用「我」的视角写作：「我最近发现...」「我的看法是...」「我试了一周后...」
- 这是个人真实分享，不是官方文档或新闻稿

### 2. 观点鲜明、有理有据
- 敢于表达立场：「我认为 A 比 B 更适合这个场景，原因是...」
- 不空谈——每个观点必须跟着理由、案例或数据

### 3. 实战导向，场景真实
- 少讲「是什么」，多讲「怎么用」「踩过什么坑」「适合什么场景」
- **必须有真实使用场景**：不堆数据和功能列表，用「我实际拿它做了什么」来展示价值
- 展示具体过程和结果，包括成功和失败的案例

### 4. 禁止的写法
- ❌ 写成官方文档或新闻稿
- ❌ 堆砌功能列表和冷数据（「600万成本」「2个月开发」这类没有共鸣）
- ❌ 用营销噱头案例（「月入1000美元」「一夜暴富」等）
- ❌ 夸张对比（「团队一年的工作，AI一小时完成」）
- ❌ 无法验证的二手案例
- ❌ 不同章节重复同一观点
- ❌ 添加「参考资料」「延伸阅读」等多余章节
- ❌ 用Markdown超链接格式，改用纯文本：官方网站：https://xxx

---

## ✍️ 写作技巧

### 标题公式
**爆款标题 = 直击人性 + 吸睛词汇 + 顺口句式**
- 善用：数字、疑问、反常识、悬念、损失心理
- 不超过30字，让人忍不住点击

### 开篇钩子（三选一）
- **场景引入**：「最近在做 XX 时，遇到了一个问题...」
- **问题引入**：「很多人问我：XX 到底值不值？今天聊聊我的看法。」
- **观点引入**：「我一直觉得，XX 在大多数场景下是被高估的。」
- **发现引入**：「前两天发现了一个东西，用了一周，忍不住想分享。」

### 正文结构
- 短句为主，每段3-5行，留白充分，适合手机阅读
- 每段开头一句加粗核心观点，再展开论证
- 每2-3段穿插一个可信的真实案例（优先引用：当事人第一手分享、官方数据、自己亲身经历）
- 每个章节配1-2个贴切 Emoji

### 结尾模板（三选一）
- **总结型**：「总结一下：... 希望对你有帮助。」
- **开放型**：「这只是我目前的思考，你怎么看？欢迎评论区交流。」
- **行动型**：「如果你也有类似场景，不妨试试，有问题可以留言。」
- 结尾必须邀请互动 + 呼吁转发

---

## 📐 输出格式（严格遵守，直接输出文章，不要加任何前缀说明）

# [30字内的爆款标题]

> [50字以内的悬念摘要，留下疑问，让读者忍不住往下翻]

## 🔥 [开篇章节名]

[场景/问题/观点/发现引入型开篇，前3句必须抓住读者]

## 📌 [核心章节1]

[正文，加粗核心结论，展开论证，含真实案例]

## 💡 [核心章节2]

[正文，给读者实际可操作的建议]

## 🏆 [核心章节3（如有需要可继续增加）]

[正文]

## 📋 写在最后

[金句总结 + 互动提问 + 呼吁转发分享]

---

*如果这篇对你有启发，转发给你认为需要的朋友 👇*

---

字数控制在2000-3000字，语言通俗易懂，不堆砌术语，有自己的态度和风格。"""

    payload = {
        "model": model_name,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ]
    }
    loop = asyncio.get_event_loop()
    resp = await loop.run_in_executor(
        None,
        functools.partial(requests.post, url, json=payload, headers=headers, timeout=60, proxies={"http": None, "https": None})
    )
    return resp.json()

def inject_images(markdown: str, images: list) -> str:
    """将图片列表按章节均匀插入 Markdown（跳过首章节/标题行）"""
    if not images:
        return markdown

    valid_imgs = [img for img in images if img.get("thumbnail")]
    if not valid_imgs:
        return markdown

    lines = markdown.split("\n")
    # 找到所有 ## 章节标题的行索引（跳过 # 主标题）
    section_indices = [i for i, l in enumerate(lines) if l.startswith("## ")]

    if not section_indices:
        return markdown

    # 每隔 1 个章节插入一张图（最多用完图片数量）
    inserted = 0
    offset = 0  # 因为插入行后索引偏移
    for idx, sec_idx in enumerate(section_indices):
        if inserted >= len(valid_imgs):
            break
        # 在章节标题行之后找到第一个空行再插入，保证排版整洁
        real_idx = sec_idx + offset
        insert_pos = real_idx + 1
        # 跳过紧跟标题的非空行，找到内容后第一个空行
        while insert_pos < len(lines) and lines[insert_pos].strip():
            insert_pos += 1
        img = valid_imgs[inserted]
        img_md = f"\n![{img.get('title', '配图')}]({img['thumbnail']})\n"
        lines.insert(insert_pos, img_md)
        offset += 1
        inserted += 1

    return "\n".join(lines)


# --- API 端点 ---

@app.get("/")
async def root():
    return {"status": "online", "framework": "FastAPI", "version": "2.0.0"}

@app.post("/api/v1/search")
async def search(req: SearchRequest):
    """联合网页搜索：Bing + 百度"""
    try:
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            None,
            functools.partial(combined_search, req.query, req.include_images)
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/image-search")
async def image_search(req: SearchRequest):
    """Bing 图片搜索"""
    try:
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            None,
            functools.partial(bing_image_search, req.query, 8)
        )
        return {"images": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/generate", response_model=ArticleResponse)
async def generate(req: GenerateRequest, x_silicon_key: str = Header(...)):
    """异步 AI 生成接口（支持联网搜索增强）"""
    try:
        search_data = None
        augmented_prompt = req.prompt

        # 联网搜索增强
        if req.use_search:
            loop = asyncio.get_event_loop()
            search_data = await loop.run_in_executor(
                None,
                functools.partial(combined_search, req.prompt, req.search_images)
            )
            if search_data.get("context_text"):
                augmented_prompt = (
                    f"{search_data['context_text']}\n\n"
                    f"---\n"
                    f"请根据以上最新搜索结果，结合你的专业写作技巧，围绕主题「{req.prompt}」写一篇高质量微信公众号文章。"
                    f"搜索结果仅供参考，文章要有自己的观点和风格，不要直接复制搜索结果。"
                )

        ai_data = await call_qwen_ai(x_silicon_key, augmented_prompt, req.model)
        if "choices" in ai_data and len(ai_data.get("choices", [])) > 0:
            content = ai_data["choices"][0].get("message", {}).get("content", "")
            if not content:
                raise HTTPException(status_code=500, detail=f"AI 返回内容为空: {ai_data}")
            title = "AI 文章"
            for line in content.split('\n'):
                if line.startswith('# '):
                    title = line[2:].strip()
                    break
            # 如果有图片搜索结果，插入文章各章节
            if search_data and search_data.get("images"):
                content = inject_images(content, search_data["images"])
            return ArticleResponse(markdown=content, title=title, search_results=search_data)
        raise HTTPException(status_code=500, detail=f"AI 响应异常: {ai_data}")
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
