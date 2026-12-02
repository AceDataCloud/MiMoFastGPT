# Ace Data Cloud MiMo 2.6 FastGPT 插件

![MiMo](logo.png)

使用独立 Ace 应用密钥，在 FastGPT 工作流中用 MiMo 2.6 Pro 或 Flash 对一段文本做总结、分类或提取。节点调用 `/mimo/chat/completions`，请求关闭思考，生成预算为 2048 tokens。 [接口契约](https://docs.acedata.cloud/openapi/mimo.json)

安装后配置 [应用密钥](https://platform.acedata.cloud/console/applications)，添加 **Ace Data Cloud MiMo 2.6** 节点，选择模型，输入不超过 8000 字符的文本并确认计费。下游节点可以读取正文、结束原因、API 返回的 token 用量和 trace ID。`length` 表示生成达到本次响应上限。

[隐私说明](PRIVACY.md) · [Apache 2.0 许可证](LICENSE)
