# Scenes: what is open

Nothing here is decided. A point that is settled moves into the [README](README.md) and the [decisions](../../decisions.md).

## How good is a scene the agent made?

Settled: the agent makes the whole scene first, the owner corrects it, and his hand is locked. Open is how its work is judged.

| Question | What speaks for which answer | Settled by |
|---|---|---|
| **How is the agent's taste judged?** | It sees stills, not motion. Measured checks exist for pace and ground; jerky movement and reading time are not measured | The owner and a test viewer, on the Rhône film |
| **How is it tested?** | A script the agent has never seen: it makes the scene, the check must pass, and the owner rates it | The next episode after the Rhône half |
| **When does the owner see a first scene?** | As a draft after the storyboard's yes, or only when `ready` passes. The `scene-build` skill does the second | The owner |

## Movements that are missing

A scene cannot say these yet, and no video has needed them so far: the kind of troops and a front width for a group, and the actions form line, give way, break, hide, circle and throw outside a battle ([block style](../../design/square-formations.md#what-it-changes-in-making-a-scene), [#303](https://github.com/ChrisKre/hannibal-studio/issues/303)).

## Map moments in a script

A field that lets the script ask for a moment on the campaign map: [campaign map](../campaign-map/proposal.md#how-a-script-marks-a-map-moment).
