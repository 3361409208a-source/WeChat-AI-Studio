"""
搜索技能模块 - 无需任何 API Key
支持：Bing 网页搜索 / 百度网页搜索 / Bing 图片搜索
"""

import requests
import re
from bs4 import BeautifulSoup
from typing import List, Dict


def _make_session() -> requests.Session:
    """创建禁用系统代理的 Session"""
    s = requests.Session()
    s.trust_env = False  # 完全忽略系统环境变量中的代理设置
    return s


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}


def bing_search(query: str, max_results: int = 6) -> List[Dict]:
    """
    Bing 网页搜索（无需 API Key）
    返回：[{title, url, snippet}, ...]
    """
    url = "https://www.bing.com/search"
    params = {"q": query, "count": max_results, "setlang": "zh-cn", "cc": "CN"}
    results = []
    try:
        resp = _make_session().get(url, headers=HEADERS, params=params, timeout=10)
        soup = BeautifulSoup(resp.text, "html.parser")
        for item in soup.select("li.b_algo")[:max_results]:
            title_el = item.select_one("h2 a")
            snippet_el = item.select_one(".b_caption p, .b_algoSlug")
            if title_el:
                results.append({
                    "source": "bing",
                    "title": title_el.get_text(strip=True),
                    "url": title_el.get("href", ""),
                    "snippet": snippet_el.get_text(strip=True) if snippet_el else "",
                })
    except Exception as e:
        results.append({"source": "bing", "title": "搜索失败", "url": "", "snippet": str(e)})
    return results


def baidu_search(query: str, max_results: int = 6) -> List[Dict]:
    """
    百度网页搜索（无需 API Key）
    返回：[{title, url, snippet}, ...]
    """
    url = "https://www.baidu.com/s"
    params = {"wd": query, "rn": max_results}
    results = []
    try:
        resp = _make_session().get(url, headers=HEADERS, params=params, timeout=10)
        resp.encoding = "utf-8"
        soup = BeautifulSoup(resp.text, "html.parser")
        for item in soup.select("div.result.c-container, div[class*='result']")[:max_results]:
            title_el = item.select_one("h3 a, .t a")
            snippet_el = item.select_one(".c-abstract, .c-span9")
            if title_el:
                results.append({
                    "source": "baidu",
                    "title": title_el.get_text(strip=True),
                    "url": title_el.get("href", ""),
                    "snippet": snippet_el.get_text(strip=True) if snippet_el else "",
                })
    except Exception as e:
        results.append({"source": "baidu", "title": "搜索失败", "url": "", "snippet": str(e)})
    return results


def bing_image_search(query: str, max_results: int = 6) -> List[Dict]:
    """
    Bing 图片搜索（无需 API Key）
    返回：[{title, thumbnail, source_url}, ...]
    """
    url = "https://www.bing.com/images/search"
    params = {"q": query, "form": "HDRSC2", "first": 1}
    results = []
    try:
        resp = _make_session().get(url, headers=HEADERS, params=params, timeout=10)
        # 用正则从 JS 数据中提取图片信息
        pattern = r'"murl":"(https?://[^"]+?\.(?:jpg|jpeg|png|webp|gif))".*?"t":"([^"]*?)"'
        matches = re.findall(pattern, resp.text)
        seen = set()
        for img_url, title in matches:
            if img_url not in seen:
                seen.add(img_url)
                results.append({
                    "source": "bing_image",
                    "title": title,
                    "thumbnail": img_url,
                    "url": img_url,
                })
            if len(results) >= max_results:
                break
        # 备用：解析 img 标签
        if not results:
            soup = BeautifulSoup(resp.text, "html.parser")
            for img in soup.select("img.mimg, .iusc img")[:max_results]:
                src = img.get("src") or img.get("data-src", "")
                if src.startswith("http"):
                    results.append({
                        "source": "bing_image",
                        "title": img.get("alt", ""),
                        "thumbnail": src,
                        "url": src,
                    })
    except Exception as e:
        results.append({"source": "bing_image", "title": "图片搜索失败", "thumbnail": "", "url": "", "snippet": str(e)})
    return results


def combined_search(query: str, include_images: bool = False) -> Dict:
    """
    联合搜索：Bing + 百度，可选图片
    返回格式化后的搜索摘要（供 AI 作为上下文）
    """
    bing = bing_search(query, max_results=5)
    baidu = baidu_search(query, max_results=5)
    images = bing_image_search(query, max_results=6) if include_images else []

    # 组合成 AI 可读的上下文文本
    context_lines = [f"【关于「{query}」的最新搜索结果】\n"]

    if bing:
        context_lines.append("--- Bing 搜索结果 ---")
        for i, r in enumerate(bing, 1):
            if r.get("title") and r["title"] != "搜索失败":
                context_lines.append(f"{i}. {r['title']}")
                if r.get("snippet"):
                    context_lines.append(f"   {r['snippet'][:200]}")

    if baidu:
        context_lines.append("\n--- 百度搜索结果 ---")
        for i, r in enumerate(baidu, 1):
            if r.get("title") and r["title"] != "搜索失败":
                context_lines.append(f"{i}. {r['title']}")
                if r.get("snippet"):
                    context_lines.append(f"   {r['snippet'][:200]}")

    context_text = "\n".join(context_lines)

    return {
        "bing": bing,
        "baidu": baidu,
        "images": images,
        "context_text": context_text,
    }
