"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, 
  Settings, 
  Send, 
  PenTool, 
  Monitor, 
  Smartphone, 
  Check, 
  AlertCircle,
  Loader2,
  ChevronRight,
  Globe,
  MessageSquare,
  Zap,
  ArrowRight,
  Search,
  Image,
  ExternalLink,
  Wifi
} from "lucide-react";
import clsx from "clsx";

// --- 配置管理 ---
const CONFIG_KEYS = {
  SILICON_KEY: "wechat_pro_silicon_key",
  APPID: "wechat_pro_appid",
  SECRET: "wechat_pro_secret",
};

function ToggleChip({ icon, label, sublabel, active, onClick, color = "blue", disabled = false }: {
  icon: React.ReactNode; label: string; sublabel?: string;
  active: boolean; onClick: () => void; color?: string; disabled?: boolean;
}) {
  const colorMap: Record<string, string> = {
    blue: "border-blue-500/40 bg-blue-500/10 text-blue-300",
    pink: "border-pink-500/40 bg-pink-500/10 text-pink-300",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all",
        active ? colorMap[color] : "border-white/10 bg-white/5 text-white/30 hover:text-white/50",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      {icon}
      <span>{label}</span>
      {sublabel && <span className="opacity-50 text-[10px]">{sublabel}</span>}
      <div className={clsx("w-1.5 h-1.5 rounded-full ml-1", active ? "bg-current shadow-[0_0_6px_currentColor]" : "bg-white/10")} />
    </button>
  );
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [searchImages, setSearchImages] = useState(false);
  const [searchStatus, setSearchStatus] = useState("");
  const [searchResults, setSearchResults] = useState<any>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // 状态与配置
  const [config, setConfig] = useState({ 
    siliconKey: "", 
    appId: "", 
    appSecret: "" 
  });
  
  // 初始化加载配置
  useEffect(() => {
    setConfig({
      siliconKey: localStorage.getItem(CONFIG_KEYS.SILICON_KEY) || "",
      appId: localStorage.getItem(CONFIG_KEYS.APPID) || "",
      appSecret: localStorage.getItem(CONFIG_KEYS.SECRET) || "",
    });
  }, []);

  const saveConfig = () => {
    localStorage.setItem(CONFIG_KEYS.SILICON_KEY, config.siliconKey);
    localStorage.setItem(CONFIG_KEYS.APPID, config.appId);
    localStorage.setItem(CONFIG_KEYS.SECRET, config.appSecret);
    setIsSettingsOpen(false);
  };

  // --- API 交互 ---
  const handleGenerate = async () => {
    if (!config.siliconKey) return alert("请先配置 API Key");
    setIsGenerating(true);
    setSearchResults(null);
    setSearchStatus("");
    try {
      if (useSearch) setSearchStatus("🔍 正在搜索 Bing + 百度最新资讯...");
      const res = await fetch("http://localhost:8000/api/v1/generate", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-Silicon-Key": config.siliconKey
        },
        body: JSON.stringify({ prompt, use_search: useSearch, search_images: searchImages }),
      });
      if (useSearch) setSearchStatus("✨ 搜索完成，AI 正在写作...");
      const data = await res.json();
      if (data.markdown) {
        setMarkdown(data.markdown);
        if (data.search_results) setSearchResults(data.search_results);
      } else {
        alert("生成失败: " + (data.detail || "未知错误"));
      }
    } catch (e) { alert("生成失败，请检查后端服务是否启动"); }
    finally { setIsGenerating(false); setSearchStatus(""); }
  };

  const handlePublish = async () => {
    if (!config.appId || !config.appSecret) return alert("请配置微信账号");
    setIsPublishing(true);
    try {
      const res = await fetch("http://localhost:8000/api/v1/publish", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-We-Appid": config.appId,
          "X-We-Secret": config.appSecret
        },
        body: JSON.stringify({ markdown }),
      });
      const data = await res.json();
      if (data.success) alert("🎉 发布成功！MediaID: " + data.media_id);
      else alert("❌ 发布失败: " + data.error);
    } catch (e) { alert("连接失败"); }
    finally { setIsPublishing(false); }
  };

  // --- 渲染预览逻辑 ---
  const renderWeChatHTML = (md: string): string => {
    if (!md) return '<div style="color:#ccc;text-align:center;margin-top:60px;font-size:14px;">在这里预览生成的文章</div>';

    const lines = md.split('\n');
    const result: string[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // H1 标题
      if (/^# (.+)/.test(line)) {
        const text = line.replace(/^# /, '');
        result.push(`<h1 style="font-size:22px;font-weight:bold;color:#1a1a1a;text-align:center;margin:28px 0 8px;padding-bottom:12px;border-bottom:2px solid #07c160;letter-spacing:1px;">${text}</h1>`);
      }
      // H2 标题（带左彩条装饰）
      else if (/^## (.+)/.test(line)) {
        const text = line.replace(/^## /, '');
        result.push(`<h2 style="font-size:17px;font-weight:bold;color:#1a1a1a;margin:24px 0 10px;padding:6px 12px;background:linear-gradient(to right,#e8f9ef,#f5fff8);border-left:4px solid #07c160;border-radius:0 6px 6px 0;">${text}</h2>`);
      }
      // H3 标题
      else if (/^### (.+)/.test(line)) {
        const text = line.replace(/^### /, '');
        result.push(`<h3 style="font-size:15px;font-weight:bold;color:#333;margin:18px 0 8px;">${text}</h3>`);
      }
      // 引用块
      else if (/^> (.+)/.test(line)) {
        const text = line.replace(/^> /, '');
        result.push(`<blockquote style="margin:16px 0;padding:12px 16px;background:#f0faf4;border-left:4px solid #07c160;border-radius:0 8px 8px 0;color:#555;font-style:italic;font-size:15px;line-height:1.8;">${text}</blockquote>`);
      }
      // 图片 ![alt](url)
      else if (/^!\[(.*)]\((.+)\)$/.test(line.trim())) {
        const m = line.trim().match(/^!\[(.*?)]\((.+?)\)$/);
        if (m) {
          const [, alt, src] = m;
          result.push(`<figure style="margin:20px 0;text-align:center;"><img src="${src}" alt="${alt}" style="max-width:100%;border-radius:8px;display:block;margin:0 auto;" />${alt ? `<figcaption style="font-size:12px;color:#999;margin-top:6px;">${alt}</figcaption>` : ''}</figure>`);
        }
      }
      // 分割线
      else if (/^---+$/.test(line.trim())) {
        result.push('<hr style="border:none;border-top:1px solid #e8e8e8;margin:20px 0;" />');
      }
      // 无序列表
      else if (/^[-*] (.+)/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^[-*] (.+)/.test(lines[i])) {
          const itemText = lines[i].replace(/^[-*] /, '');
          listItems.push(`<li style="margin:6px 0;padding-left:4px;">${applyInline(itemText)}</li>`);
          i++;
        }
        result.push(`<ul style="margin:12px 0;padding-left:20px;color:#444;font-size:15px;line-height:1.8;">${listItems.join('')}</ul>`);
        continue;
      }
      // 有序列表
      else if (/^\d+\. (.+)/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\d+\. (.+)/.test(lines[i])) {
          const itemText = lines[i].replace(/^\d+\. /, '');
          listItems.push(`<li style="margin:6px 0;padding-left:4px;">${applyInline(itemText)}</li>`);
          i++;
        }
        result.push(`<ol style="margin:12px 0;padding-left:20px;color:#444;font-size:15px;line-height:1.8;">${listItems.join('')}</ol>`);
        continue;
      }
      // 空行
      else if (line.trim() === '') {
        result.push('<div style="height:8px;"></div>');
      }
      // 普通段落
      else {
        result.push(`<p style="font-size:16px;line-height:1.9;color:#3a3a3a;margin:0 0 12px;text-indent:2em;">${applyInline(line)}</p>`);
      }

      i++;
    }

    return result.join('');
  };

  // 处理行内格式：加粗、斜体、行内代码、链接
  const applyInline = (text: string): string => {
    return text
      .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#07c160;font-weight:bold;">$1</strong>')
      .replace(/\*(.+?)\*/g, '<em style="color:#555;">$1</em>')
      .replace(/`(.+?)`/g, '<code style="background:#f0f0f0;padding:2px 6px;border-radius:4px;font-size:13px;color:#c7254e;">$1</code>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#07c160;text-decoration:none;">$1</a>');
  };

  return (
    <div className="flex h-screen w-full overflow-hidden p-4 bg-[#0a0a0c]">
      
      {/* 1. 侧边导航 */}
      <aside className="w-64 glass-card rounded-3xl p-6 flex flex-col gap-8 mr-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(147,51,234,0.4)]">
            <Sparkles className="text-white" size={20} />
          </div>
          <h1 className="text-lg font-bold glow-text tracking-tight">STUDIO PRO</h1>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <SidebarItem icon={<PenTool size={18}/>} label="智能辅助创作" active />
          <SidebarItem icon={<Globe size={18}/>} label="文章发布管理" />
          <SidebarItem icon={<MessageSquare size={18}/>} label="对话灵感库" />
        </nav>

        <div className="flex flex-col gap-4 border-t border-white/5 pt-6">
          <div className="flex flex-col gap-1 text-xs opacity-50 uppercase tracking-[0.2em] mb-2 font-bold">连接状态</div>
          <StatusIndicator label="AI 核心" connected={!!config.siliconKey} />
          <StatusIndicator label="微信端" connected={!!config.appId} />
          
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="mt-4 flex items-center gap-2 text-sm font-medium hover:text-purple-400 transition-colors p-2 rounded-xl hover:bg-white/5"
          >
            <Settings size={18} /> 偏好设置
          </button>
        </div>
      </aside>

      {/* 2. 编辑操作区 */}
      <main className="flex-1 flex flex-col gap-4">
        
        {/* 输入卡片 */}
        <div className="glass-card rounded-[2rem] p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Zap className="text-yellow-400" size={24} fill="currentColor" />
              AI 创意工厂
            </h2>
            <div className="bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-xs font-mono opacity-60">QWEN-2.5-72B</div>
          </div>
          
          <div className="relative group">
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="请输入创作主题，例如：用散文诗的风格，写一篇赞美江南水乡的文章..."
              className="w-full h-28 bg-white/5 border border-white/10 rounded-2xl p-5 text-white focus:outline-none focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/10 transition-all placeholder:text-white/20 text-lg leading-relaxed"
            />
            <button 
              disabled={isGenerating}
              onClick={handleGenerate}
              className="absolute bottom-4 right-4 bg-purple-600 hover:bg-purple-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-[0_10px_30px_rgba(147,51,234,0.3)] hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="animate-spin" size={20} /> : "开始智影生成"}
              <ArrowRight size={18} />
            </button>
          </div>

          {/* 搜索增强控制栏 */}
          <div className="flex items-center gap-4 flex-wrap">
            <ToggleChip
              icon={<Wifi size={14} />}
              label="联网搜索增强"
              sublabel="Bing + 百度"
              active={useSearch}
              onClick={() => setUseSearch(!useSearch)}
              color="blue"
            />
            <ToggleChip
              icon={<Image size={14} />}
              label="搜索配图"
              sublabel="Bing 图片"
              active={searchImages}
              onClick={() => setSearchImages(!searchImages)}
              color="pink"
              disabled={!useSearch}
            />
            {searchStatus && (
              <span className="text-xs text-blue-300 flex items-center gap-1 animate-pulse">
                <Loader2 size={12} className="animate-spin" />{searchStatus}
              </span>
            )}
          </div>
        </div>

        {/* 内容编辑器 */}
        <div className="glass-card rounded-[2rem] flex-1 p-8 flex flex-col gap-4">
          <div className="flex items-center justify-between opacity-80 uppercase tracking-widest text-[10px] font-bold">
            <span>Markdown 编辑控制台</span>
            <span>UTF-8 内容导出</span>
          </div>
          <textarea 
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-white/90 font-mono text-base resize-none leading-relaxed"
            placeholder="# 章节标题\n在此处手动修改生成的文章内容..."
          />
          <div className="flex justify-end pt-4 border-t border-white/5">
             <button 
               disabled={isPublishing || !markdown}
               onClick={handlePublish}
               className="bg-white text-black px-10 py-3.5 rounded-2xl font-bold flex items-center gap-3 hover:brightness-110 active:scale-95 transition-all shadow-xl disabled:opacity-30"
             >
               {isPublishing ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
               同步推送至微信草稿箱
             </button>
          </div>
        </div>
      </main>

      {/* 3. 实时预览区 (手机) + 搜索结果 */}
      <section className="w-[450px] flex flex-col gap-3 pl-4 overflow-y-auto">
        <div className="relative">
          {/* 手机外框 */}
          <div className="w-[340px] h-[680px] bg-black rounded-[3.5rem] border-[10px] border-[#1a1a1f] shadow-[0_40px_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col border-gradient flex-none">
            {/* 灵动岛 (模拟) */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-7 bg-black rounded-full z-20" />
            
            {/* 微信头部 */}
            <div className="h-20 bg-[#f2f2f2] flex items-end justify-center pb-3 text-black text-[15px] font-bold border-b border-gray-200">
               预览详情
            </div>

            {/* 微信内容区 */}
            <div className="flex-1 bg-white overflow-y-auto p-6 wechat-preview" dangerouslySetInnerHTML={{ __html: renderWeChatHTML(markdown) }} />
          </div>

          {/* 手机侧边装饰按钮 (模拟) */}
          <div className="absolute top-24 -left-[14px] w-[4px] h-12 bg-[#222] rounded-full" />
          <div className="absolute top-44 -left-[14px] w-[4px] h-20 bg-[#222] rounded-full" />
        </div>

        {/* 搜索来源面板 */}
        {searchResults && (
          <div className="w-[340px] glass-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="text-[10px] font-bold uppercase tracking-widest opacity-50 flex items-center gap-2">
              <Search size={10} /> 搜索参考来源
            </div>

            {/* Bing 结果 */}
            {searchResults.bing?.filter((r: any) => r.title !== '搜索失败').slice(0, 3).map((r: any, i: number) => (
              <a key={i} href={r.url} target="_blank" rel="noreferrer"
                className="flex flex-col gap-0.5 hover:bg-white/5 rounded-xl p-2 transition-all group">
                <span className="text-xs font-medium text-blue-300 group-hover:text-blue-200 truncate flex items-center gap-1">
                  <span className="text-[9px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-bold">Bing</span>
                  {r.title}
                </span>
                {r.snippet && <span className="text-[10px] text-white/30 line-clamp-1">{r.snippet}</span>}
              </a>
            ))}

            {/* 百度结果 */}
            {searchResults.baidu?.filter((r: any) => r.title !== '搜索失败').slice(0, 3).map((r: any, i: number) => (
              <div key={i} className="flex flex-col gap-0.5 rounded-xl p-2">
                <span className="text-xs font-medium text-red-300 truncate flex items-center gap-1">
                  <span className="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-bold">百度</span>
                  {r.title}
                </span>
                {r.snippet && <span className="text-[10px] text-white/30 line-clamp-1">{r.snippet}</span>}
              </div>
            ))}

            {/* 图片结果 */}
            {searchResults.images?.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="text-[10px] font-bold uppercase tracking-widest opacity-40 flex items-center gap-1">
                  <Image size={10} /> 搜索图片
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {searchResults.images.filter((img: any) => img.thumbnail).slice(0, 6).map((img: any, i: number) => (
                    <a key={i} href={img.url || "#"} target="_blank" rel="noreferrer"
                      className="aspect-square rounded-lg overflow-hidden bg-white/5 hover:opacity-80 transition-all">
                      <img src={img.thumbnail} alt={img.title || ""} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. 模型弹出设置层 */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }} 
              animate={{ scale: 1, y: 0, opacity: 1 }} 
              exit={{ scale: 0.9, y: 20, opacity: 0 }} 
              className="relative w-full max-w-lg glass-card rounded-[2.5rem] p-10 border-white/10 shadow-2xl"
            >
              <h3 className="text-2xl font-bold mb-8 flex items-center gap-3">
                <Settings className="text-purple-500" /> API 连接套件
              </h3>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold opacity-40 uppercase tracking-widest pl-1">SiliconFlow API Key</label>
                  <input 
                    type="password"
                    value={config.siliconKey}
                    onChange={(e) => setConfig({ ...config, siliconKey: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-purple-500/50"
                    placeholder="sk-..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold opacity-40 uppercase tracking-widest pl-1">WeChat AppID</label>
                  <input 
                    type="text"
                    value={config.appId}
                    onChange={(e) => setConfig({ ...config, appId: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold opacity-40 uppercase tracking-widest pl-1">WeChat AppSecret</label>
                  <input 
                    type="password"
                    value={config.appSecret}
                    onChange={(e) => setConfig({ ...config, appSecret: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-10">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="py-4 rounded-2xl bg-white/5 hover:bg-white/10 font-bold transition-all"
                >放弃并关闭</button>
                <button 
                  onClick={saveConfig}
                  className="py-4 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 font-bold hover:brightness-110 shadow-lg active:scale-95 transition-all"
                >应用并保存</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- 小型私有组件 ---

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={clsx(
      "flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all font-medium border border-transparent",
      active ? "bg-white/10 text-white border-white/5 shadow-xl" : "text-white/40 hover:text-white/70 hover:bg-white/5"
    )}>
      {icon}
      <span className="text-sm">{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.8)]" />}
    </div>
  );
}

function StatusIndicator({ label, connected }: { label: string, connected: boolean }) {
  return (
    <div className="flex items-center gap-3 text-sm px-2">
      <div className={clsx(
        "w-2 h-2 rounded-full",
        connected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-white/10"
      )} />
      <span className="opacity-70 font-medium">{label}</span>
      <span className={clsx(
        "ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full border",
        connected ? "text-green-500 border-green-500/20 bg-green-500/5" : "text-white/20 border-white/5"
      )}>
        {connected ? "已准备" : "待配置"}
      </span>
    </div>
  );
}
