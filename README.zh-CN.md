# Birthday Care Agent

你的 AI 不只记得生日，更记得生日前需要发生什么。

Birthday Care Agent 是一个**面向 Agent 的周期性关系关怀引擎**。它把生日建模为每年重复的 care cycle，并把计算结果输出为结构化事件；至于如何提醒，由 CyberBoss、聊天机器人或其他 adapter 决定。

## 能力

- 公历与中国农历（含闰月）
- T-7 准备、T-4 跟进、T-2 取件、T0 祝福
- 离线补偿：只给当前最有价值的一条
- 确定性 action id 与 pending/delivered 幂等模型
- 本地 JSON / CSV
- 不依赖任何 Agent 或聊天平台

## 快速开始

需要 Node.js 20 或更高版本。

```bash
git clone https://github.com/Sylvia1817/birthday-care-agent.git
cd birthday-care-agent
npm install
npm test
npm run demo
```

```bash
npx birthday-care add Alice --solar 08-20
npx birthday-care add Bob --lunar 07-07
npx birthday-care upcoming
npx birthday-care mark Alice gift-ordered --year 2026
npx birthday-care check
```

## 架构边界

```text
Birthday Care Core → 结构化 due action → adapter → Agent 人格 → 消息渠道
```

Core 不依赖 CyberBoss、微信、Codex、ChatGPT、Claude、Telegram 或飞书，也不输出“小彻式”文案。

## 重要策略

- 非闰年 2 月 29 日生日按 2 月 28 日处理。
- 农历小月不存在的三十按当月最后一天处理。
- 某年没有指定闰月时，跳过该年 occurrence。
- 离线错过多个阶段时，不补发一串历史提醒。
- 相同 `birthday:<friendId>:<year>:<stage>` 不创建重复记录。

## 隐私

永远不要把朋友的完整收货地址写入 Birthday Care。系统只记录 `addressAskedAt`，即“今年是否问过地址”；真实地址继续留在私聊中。

数据文件应保持私有并加入 gitignore。本仓库示例和测试只使用 Alice、Bob、Charlie。

更多 API、数据格式与依赖选择说明见 [英文 README](README.md)。

## License

MIT

