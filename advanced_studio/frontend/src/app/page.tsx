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
  ArrowRight
} from "lucide-react";
import clsx from "clsx";

// --- 配置管理 ---
const CONFIG_KEYS = {
  SILICON_KEY: "wechat_pro_silicon_key",
  APPID: "wechat_pro_appid",
  SECRET: "wechat_pro_secret",
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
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
    try {
      const res = await fetch("http://localhost:8000/api/v1/generate", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-Silicon-Key": config.siliconKey
        },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (data.markdown) setMarkdown(data.markdown);
    } catch (e) { alert("生成失败，请检查后端服务是否启动"); }
    finally { setIsGenerating(false); }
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
  const renderWeChatHTML = (md: string) => {
    if (!md) return '<div class="text-gray-300 text-center mt-20 opacity-40">在这里预览生成的文章</div>';
    
    return md
      .replace(/^# (.*$)/gim, '<h1 style="font-size:20px;font-weight:bold;margin:24px 0 16px;color:#333;">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 style="font-size:18px;font-weight:bold;margin:20px 0 12px;color:#333;">$1</h2>')
      .replace(/^> (.*$)/gim, '<div style="border-left:3px solid #666;padding-left:12px;margin:16px 0;color:#666;font-style:italic;background:#f9f9f9;padding:10px;">$1</div>')
      .replace(/\n/g, '<br>')
      .replace(/(.+)/g, '<p style="font-size:16px;line-height:1.75;color:#444;margin-bottom:12px;">$1</p>');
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
              className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-6 text-white focus:outline-none focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/10 transition-all placeholder:text-white/20 text-lg leading-relaxed"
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

      {/* 3. 实时预览区 (手机) */}
      <section className="w-[450px] flex flex-col items-center justify-center pl-4">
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
