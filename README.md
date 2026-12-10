# 脆脆捏捏

一个适合手机和电脑的解压小游戏：捏裂脆壳、点破流心、拉扯和撕开软馅。

[手机直接试玩](https://shulan2.github.io/squishy-friends/)

## 玩法

- 在「好友」或「流心」里选择捏捏。
- 按住角色或脆壳，慢慢挤开外壳。
- 点破中间的流心，让奶霜从左右自然溢出。
- 抓住软馅向外拉，可以变形、折叠和撕开；撕下的小块也能继续揉。
- 点击「重新裹壳」重新开始，顶部可切换音效和沉浸模式。
- 电脑可以用空格、回车操作。

「立体试捏」提供脆皮雪糕与蜡壳蛋的局部碎裂、内芯拉扯体验。

## 项目

原生 HTML、CSS 和 JavaScript，无构建步骤。主游戏无第三方运行依赖；「立体试捏」页面通过 CDN 加载 Three.js 0.170.0，需要联网。
包含八位 Q 版好友与三款流心造型。游戏仅展示昵称。
角色素材由 AI 生成，项目不包含参考人物的原始照片。
音效由 Web Audio API 合成。个人设置保存在浏览器本地。

## 发布到 GitHub Pages

在仓库 Settings → Pages 中选择 Deploy from a branch，并选择 main 分支的根目录。
仓库根目录包含 index.html 和 .nojekyll，可直接作为静态网页发布。

## 许可

MIT License，详见 LICENSE。

## 界面参考

- [Squishy Lab](https://github.com/Daniele-Cangi/squishy-lab)：试玩区、收藏区和操作引导的分工。
- [squishy.lab](https://github.com/sibelius/squishy)：以分类页签组织不同用途。

本项目参考界面组织思路，自行编写实现，未复制上述项目的代码或媒体素材。
