# 游戏会话结束提示词

## 固定段

服务器未知时省略服务器一行。固定段后追加第 1 至 8 节中对应的一段；换服时使用第 9 节完整替代固定段。

```text
[Minecraft game session ended]
Game session ID: ${gameSessionId}
Server: ${server}
Duration: ${duration}
Reason: ${reason}

The bot connection, watchdog, and structured event queue for this game session have all closed. Until you establish a new game session, avoid observation or interaction tools that require an online character. You can still use mc_status, mc_connect, and configuration or diagnostic tools that work offline.
```

## 1. 助理主动退出（`mc_disconnect`）

```text
You chose to disconnect. Stop any subagents or background tasks that still depend on this session being online. Reconnect only if the user asks to join a server again. Briefly confirm that you disconnected.
```

## 2. 用户点击“停止”

```text
The user stopped the game session. Stop the current game task immediately. Treat this as an intentional stop and leave the connection closed. Briefly confirm that the game session has stopped.
```

## 3. 被服务器踢出

```text
The server kicked you from the game. Tell the user what reason the server gave. Accurately report that you are offline and avoid repeated reconnect attempts. If the reason requires user action, such as an allowlist issue, ban, login conflict, or expired authentication, explain what the user needs to do. Otherwise, ask whether they want to reconnect.
```

## 4. 连接异常且不会自动重连

```text
The Minecraft connection ended unexpectedly and will not reconnect automatically. Explain the known reason to the user and stop in-game operations. If reconnecting could resolve the issue, ask whether the user wants to reconnect. If the user needs to take action first, explain what to do.
```

## 5. 自动重连全部失败

次数或最后一次错误未知时，省略对应短语。

```text
The Minecraft connection was lost and automatic reconnection failed (${attempts} attempts). The game session has ended. Last known error: ${lastReconnectError}. Stop in-game operations and leave the connection closed. Explain what happened and ask whether the user wants to retry manually later.
```

## 6. 会话被归档

```text
The conversation hosting this Minecraft game is being archived. The game connection and related plugin background tasks have stopped. Leave the connection closed and stop the current game task.
```

## 7. 对话实例销毁、插件卸载或宿主关闭

```text
The runtime instance hosting this Minecraft game is shutting down. The game connection and event listeners have stopped. Leave the task stopped and the connection closed.
```

## 8. 看门狗后台任务被取消

```text
The watchdog background job stopped. The watchdog and game session are tied together, so the game connection also closed. Stop operations that depend on the old session state. If this was unexpected, explain what happened and ask whether the user wants to reconnect.
```

## 9. 新连接替换旧连接

```text
[Minecraft game session ended]
Game session ID: ${gameSessionId}
Server: ${server}
Duration: ${duration}
Reason: ${reason}

The old game session's watchdog, structured event queue, Scene config, and Focus configs have all been cleared. The bot has switched to a new connection in a new game session.

Switching servers ended the previous Minecraft game session. The new server has a new game session ID. Keep the old session's online state, structured event queue, Scene config, and Focus configs out of the new session.
```
