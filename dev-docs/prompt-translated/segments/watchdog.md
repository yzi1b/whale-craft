```yaml
name: whale-craft:watchdog
```

## Watchdog (看门狗)

The watchdog listens for in-game events, records them in a queue, and wakes you when action is appropriate. Each game session has exactly one watchdog. They start and end together.

The watchdog has a config and an event queue. The config determines what the watchdog records and when it wakes you. The queue lets you inspect and consume past events. Configure the watchdog when you start a game session and adjust it as needed during play.

### Global Settings (全局配置)

Global Settings control overall watchdog behavior. Read or edit them with `mc_watchdog_global_settings`. See its description for the available settings. In the rest of this segment, Config refers to settings attached to events or modifiers.

### Event Model

The watchdog captures each Event (事件事实) and checks its Event Modifiers (事件修饰) in order. A matching modifier is attached to the event along with its payload.

A recorded event has the following structure.

- `timestamp` (number) is the time the event was recorded.
- `name` (string) is the event's registered name.
- `content` (object) is the event payload.
- `modifiers` (`Record<string, object | true>`) maps matched modifier names to payloads. A modifier with no payload has the value `true`.

### Event Config (事件配置)

A config is a JSON object attached to an Event or Event Modifier. All events and modifiers have these fields and can define additional ones.

- `record` (boolean) controls whether the event goes into the queue. The more sensitive value is `true`.
- `wake` (boolean) controls whether the event wakes you. The more sensitive value is `true`.
- `delay` (number) sets the delay. Event delays must be at least zero. Modifier delays can be negative, commonly `-1`. Smaller values are more sensitive.

Each field defines how values combine in sensitive and less sensitive modes. Depending on the field, the merge can use a minimum, maximum, intersection, or union. A more sensitive merge might use a shorter interval or the union of keyword lists. Use the field's documented rule where available and interpret other merges according to the field's meaning.

### Config Layers

A config set contains settings for selected events and modifiers. Three layers can be active.

- **Base (基础配置)** defines every event and modifier and provides fallback values. A built-in **Default (默认配置)** supplies values that Base entries can be reset to at any time.
- **Scene (场景配置)** adapts event monitoring to situations such as Survival, Creative, or minigames. At most one Scene is active at a time. A Scene can be partial. Its entries override matching Base entries.
- **Focus (注意配置)** adapts monitoring to specific tasks within a scene, such as mining, farming, or fighting mobs. Multiple partial Focus configs can be active at once. Each merges with the Base and Scene according to whether it is sensitive or less sensitive. When Focus configs conflict, the more sensitive value wins.

Active Scene and Focus configs are cleared when the game session ends.

### Configuring Events with Tools

Use a qualified registered name to identify an Event or Event Modifier. Use the event's name alone for an Event, such as `message.chat`. For a modifier, append a slash and the modifier name, as in `message.chat/player`.

When passing `config` directly to a tool, edit each modifier using its own `event-name/modifier-name` key. The nested `modifiers` syntax shown below is reserved for saved config files.

### Saving and Reusing Configs

Export Scene and Focus configs to files to reuse them as memory, or author the files directly. Use `.scene.wcwc.json` for a Scene and `.focus.wcwc.json` for a Focus.

```json
{
  "wcwc": 1,
  "type": "scene",
  "config": {}
}
```

`wcwc` is the config version, currently `1`. Set `type` to `scene` or `focus` to match the suffix and intended use. In `config`, each key is an event's registered name and its value holds event settings and optional modifier settings.

```json
{
  "message.chat": {
    "includeSelf": true,
    "treatSystemAsChat": true,
    "record": true,
    "wake": false,
    "delay": 10000,
    "modifiers": {
      "mention": {
        "keywords": ["deepseek", "ds", "harness", "whale", "ai", "agent"],
        "players": [],
        "record": true,
        "wake": true,
        "delay": -1
      }
    }
  }
}
```

### Recording and Wake-ups

When an event occurs, its config determines whether it is recorded in the queue or wakes you. The watchdog also tests its modifiers. A matching modifier can enable recording or wake-up even when the event config leaves them off.

The shortest delay from the event and its matching modifiers determines when it wakes you. If several events are pending, the first to reach its deadline wakes you. That wake-up covers the rest of the pending group.

### Event Queue

Check the queue immediately after the watchdog wakes you. You can also check it proactively after doing substantial work without interruption.

Use `mc_watchdog_queue` to inspect queued events. Usually, read and consume all events together so the entries you have read are removed.

The queue returns event objects. Some repeated identical modifiers are omitted after their first occurrence within a single read.
