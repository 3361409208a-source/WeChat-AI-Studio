document.addEventListener('DOMContentLoaded', () => {
    const btnGenerate = document.getElementById('btn-generate');
    const btnPublish = document.getElementById('btn-publish');
    const aiPrompt = document.getElementById('ai-prompt');
    const mdEditor = document.getElementById('markdown-editor');
    const htmlPreview = document.getElementById('html-preview');
    
    // Modal Elements
    const btnOpenSettings = document.getElementById('btn-open-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const modalSettings = document.getElementById('settings-modal');
    
    // Input Elements
    const inputSiliconKey = document.getElementById('input-silicon-key');
    const inputWeAppid = document.getElementById('input-we-appid');
    const inputWeSecret = document.getElementById('input-we-secret');

    // UI Status Icons
    const statusAiDot = document.getElementById('status-ai-dot');
    const statusWeDot = document.getElementById('status-wechat-dot');

    // 1. 初始化：从本地读取配置
    function loadConfig() {
        inputSiliconKey.value = localStorage.getItem('silicon_key') || '';
        inputWeAppid.value = localStorage.getItem('we_appid') || '';
        inputWeSecret.value = localStorage.getItem('we_secret') || '';
        updateStatusIcons();
    }

    function updateStatusIcons() {
        if (localStorage.getItem('silicon_key')) {
            statusAiDot.className = 'dot green';
            document.getElementById('status-ai-text').innerText = '已连接';
        }
        if (localStorage.getItem('we_appid') && localStorage.getItem('we_secret')) {
            statusWeDot.className = 'dot blue';
            document.getElementById('status-wechat-text').innerText = '已就绪';
        }
    }

    loadConfig();

    // 2. 弹窗交互
    btnOpenSettings.onclick = () => modalSettings.classList.add('active');
    btnCloseSettings.onclick = () => modalSettings.classList.remove('active');
    btnSaveSettings.onclick = () => {
        localStorage.setItem('silicon_key', inputSiliconKey.value);
        localStorage.setItem('we_appid', inputWeAppid.value);
        localStorage.setItem('we_secret', inputWeSecret.value);
        modalSettings.classList.remove('active');
        updateStatusIcons();
        alert('配置已本地保存！');
    };

    // 3. 生成文章逻辑
    btnGenerate.onclick = async () => {
        const prompt = aiPrompt.value.trim();
        const siliconKey = localStorage.getItem('silicon_key');
        
        if (!siliconKey) return alert('请先在设置中配置 硅基流动 API Key！');
        if (!prompt) return alert('请输入需求！');

        btnGenerate.disabled = true;
        btnGenerate.innerText = '正在生成...';

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-Silicon-Key': siliconKey
                },
                body: JSON.stringify({ prompt: prompt })
            });
            const data = await response.json();
            if (data.markdown) {
                mdEditor.value = data.markdown;
                updatePreview(data.markdown);
            } else {
                alert('生成失败: ' + (data.error || '未知错误'));
            }
        } catch (err) { alert('网络异常'); }
        finally { 
            btnGenerate.disabled = false;
            btnGenerate.innerText = '生成草稿';
        }
    };

    // 4. 发布逻辑
    btnPublish.onclick = async () => {
        const markdown = mdEditor.value.trim();
        const appid = localStorage.getItem('we_appid');
        const secret = localStorage.getItem('we_secret');

        if (!appid || !secret) return alert('请先在设置中配置微信 AppID 和 Secret！');
        if (!markdown) return alert('内容为空！');

        btnPublish.disabled = true;
        btnPublish.innerText = '正在推送...';

        try {
            const response = await fetch('/api/publish', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-We-Appid': appid,
                    'X-We-Secret': secret
                },
                body: JSON.stringify({ markdown: markdown })
            });
            const data = await response.json();
            if (data.success) alert('🎉 发布成功！');
            else alert('❌ 发布失败: ' + data.error);
        } catch (err) { alert('发布过程中出错'); }
        finally {
            btnPublish.disabled = false;
            btnPublish.innerText = '推送至草稿箱';
        }
    };

    // 5. 预览
    mdEditor.oninput = () => updatePreview(mdEditor.value);

    function updatePreview(markdown) {
        // 简单渲染逻辑
        const html = markdown
            .replace(/^# (.*$)/gim, '<section style="font-size:20px;font-weight:bold;margin:20px 0 10px;color:#333;">$1</section>')
            .replace(/^## (.*$)/gim, '<section style="font-size:18px;font-weight:bold;margin:16px 0 8px;color:#333;">$1</section>')
            .replace(/^> (.*$)/gim, '<section style="border-left:4px solid #ddd;padding-left:12px;margin:12px 0;color:#666;font-style:italic;">$1</section>')
            .replace(/\n/g, '<br>')
            .replace(/(.+)/g, '<section style="font-size:16px;line-height:1.75;color:#333;margin:8px 0;">$1</section>');
        htmlPreview.innerHTML = html;
    }
});
