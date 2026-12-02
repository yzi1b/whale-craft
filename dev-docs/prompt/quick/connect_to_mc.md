发送约定：用户点击「连接到MC」后，新对话与已有对话统一发送以 `[quick] ` 开头的普通用户消息（`source.kind='user'`），不使用插件提示行；以下为前缀后的正文。

## 固定

Connect to the Minecraft server at ${address} using the account ${account}.
Call `mc_connect` with that address and account, then reply to the user.

## 如果是局域网地址

The address points to a server on the local network and may be temporary.

## 插槽

    存在插槽，预留扩展功能。
