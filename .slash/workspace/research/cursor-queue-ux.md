# Research: Cursor IDE Queue Message UX During AI Streaming

**Date:** 2026-04-12

## Summary

Cursor IDE implements a message queuing system that allows users to type follow-up messages while the AI is actively streaming a response. The system uses a transition from send to queue behavior rather than showing both buttons simultaneously. Keyboard shortcuts (Enter, Alt+Enter, Cmd+Enter) control whether messages are queued or sent immediately. Several UX issues have been reported, and competing tools like Windsurf and Zed have implemented similar but distinct approaches.

---

## Findings

### 1. How Cursor's Chat Input Area Looks While AI is Streaming

During AI streaming, Cursor's chat input area remains **enabled** and visible at the bottom of the chat panel. According to Cursor's v1.4 changelog:

> Sending messages while Cursor is working now does a better job of steering the agent. Messages will run at the next ideal time, usually after a tool call, versus waiting until the generation completes.

The input field stays active, allowing users to compose and send messages without interrupting the current generation cycle. Cursor uses a "modes" system (Ask, Debug, Agent, Plan) where each mode can have different behaviors.

**Evidence:** [Cursor v1.4 Changelog](https://cursor.com/changelog/1-4)

---

### 2. Send/Stop Button Behavior When User Types During Streaming

When a user types a message during streaming, Cursor's **default behavior** is to queue the message rather than send immediately or interrupt. The message is held and sent at the next "opportune time" (typically after a tool call completes).

Cursor provides three distinct submission modes:

| Shortcut            | Action      | Behavior                                               |
| ------------------- | ----------- | ------------------------------------------------------ |
| **Enter** (default) | Send        | Queues message to be sent at next opportune time       |
| **Alt+Enter**       | Queue       | Explicitly queues message after current task completes |
| **Cmd+Enter**       | Stop & Send | Immediately stops current generation and sends message |

**Evidence:** [Cursor Forum - Add to queue feature](https://forum.cursor.com/t/add-to-queue-chat-requests-non-blocking/55698)

The stop button appears during generation but is positioned in a way that has caused UX complaints (see Section 4).

---

### 3. Button Display: Simultaneous or Transitional?

**Cursor does NOT show both send and stop buttons simultaneously** in the traditional sense. Instead, it transitions between states:

- **During streaming:** The input field is active with a Stop button visible (often at the position where Accept/Reject buttons appear after edits are proposed)
- **When user types:** The message enters queue mode (not an immediate button state)

There's been significant user feedback about the **positioning of buttons**, particularly:

> The accept button sits on top of the "stop" button when the LLM has made a change and is continuing to do so. The problem is if you accidentally "double click" the accept button, you click accept (yay!) then stop (boo!).

**Evidence:** [Cursor Forum - Accept/Stop UX Bug](https://forum.cursor.com/t/accept-stop-shouldnt-be-in-same-place-ux-bug/114879)

This indicates the UI transitions between button states rather than showing both simultaneously, which can cause accidental clicks.

---

### 4. Animations and Transitions

The search results do not specifically mention animations or transitions for button state changes in Cursor. However:

- Chat fading animation can be enabled in settings (`Cursor Settings > Features > Chat > Add chat fading animation`)
- The input remains visible with a smooth experience

No specific documentation about animated transitions between send/stop/queue button states was found.

---

### 5. Queue vs Immediate Send Indication

Cursor indicates queue vs immediate send through **keyboard shortcuts** rather than visual button changes:

**Visual Indicators:**

- No explicit "queued" badge or indicator was documented in the search results
- Messages are simply held in the input until sent

**Keyboard-first approach:**

- Users must use shortcuts (Alt+Enter, Cmd+Enter) to control behavior
- This has been criticized - users want more visible controls

One user request states:

> It would also be helpful to allow multiple queued messages... so users could stack up like 5 messages.

**Evidence:** [Cursor Forum - Queue Agent Messages](https://forum.cursor.com/t/queue-agent-messages/110883)

---

### 6. Other AI Coding Assistants with Good Queue UX

#### Windsurf (Cascade)

Windsurf implements message queuing with explicit UI controls:

> While you are waiting for Cascade to finish its current task, you can queue up new messages to execute in order once the task is complete. To add a message to the queue, simply type in your message while Cascade is working and press `Enter`.
>
> - **Send immediately:** Press Enter again on an empty text box
> - **Delete:** Remove any message from the queue before it's sent

**Evidence:** [Windsurf Docs - Cascade Queued Messages](https://docs.windsurf.com/plugins/cascade/cascade-overview)

Windsurf's queue UI appears above the chat input as a collapsible panel - more visually explicit than Cursor.

#### Zed AI

Zed has implemented the most sophisticated queue system as of early 2026:

> Messages sent while the agent is in the generating state get, by default, queued. For the Zed agent, queued messages get sent at the next turn boundary... You can edit or remove (an individual or all) queued messages. You can also still interrupt the agent immediately if you want by either clicking on the stop button or by clicking the "Send Now" (double-enter) on a queued message.

Zed uses `Cmd+Shift+Enter` to queue messages, with explicit UI controls to manage the queue.

**Evidence:** [Zed Docs - Agent Panel](https://zed.dev/docs/ai/agent-panel.html)

#### GitHub Copilot SDK

Implements both **steering** (immediate injection) and **queueing** modes:

| Mode                     | Behavior                                       | Use Case                           |
| ------------------------ | ---------------------------------------------- | ---------------------------------- |
| `"immediate"` (steering) | Injected into current LLM turn                 | "Actually, don't create that file" |
| `"enqueue"` (queueing)   | Queued for FIFO processing after turn finishes | "After this, also fix the tests"   |

**Evidence:** [GitHub Copilot SDK Docs](https://docs.github.com/copilot/how-tos/copilot-sdk/use-copilot-sdk/steering-and-queueing)

#### Augment Code

Has a well-documented message queue feature:

> Queue follow-up messages while the agent is working so you never lose your train of thought... Queued messages appear in a collapsible panel above the chat input. From this panel you can: **Edit**, **Delete**, **Reorder** (drag messages)

**Evidence:** [Augment Code Docs - Message Queue](https://docs.augmentcode.com/using-augment/message-queue)

#### OpenAI Codex

Recent implementation (Jan 2026):

> Send message by default mid turn. queue messages by Tab (changed from Ctrl+K)

Shows queued messages below the loading indicator with dimmed styling and a `▸` prefix.

**Evidence:** [OpenAI Codex PR #9077](https://github.com/openai/codex/pull/9077)

---

## Summary Comparison Table

| Tool         | Queue UI           | Explicit Controls                 | Multiple Queue | Visual Indicator |
| ------------ | ------------------ | --------------------------------- | -------------- | ---------------- |
| **Cursor**   | Input stays active | Keyboard only (Alt/Cmd+Enter)     | Limited        | None visible     |
| **Windsurf** | Collapsible panel  | Enter + visual delete             | Yes            | Above input      |
| **Zed**      | Queue panel        | Cmd+Shift+Enter + Send Now button | Yes            | Full queue UI    |
| **Augment**  | Collapsible panel  | Edit/Delete/Reorder               | Yes            | Full queue UI    |
| **Codex**    | Below loading      | Tab to queue                      | Yes            | Dimmed + prefix  |

---

## UX Issues Reported in Cursor

1. **Queue behavior inconsistency** - Messages sometimes send immediately instead of queuing ([v2.5.16 bug](https://forum.cursor.com/t/v2-5-16-queue-message-bug/152048))
2. **Queue in Ask mode doesn't work** - Inconsistent across modes ([Dec 2025 bug](https://forum.cursor.com/t/ask-mode-queue-interrupts-current-run-instead-of-waiting/146342))
3. **Stop/Accept button overlap** - Accidental clicks on wrong button
4. **No visible queue** - Users can't see what's queued

---

## Recommendations

Based on this research, a well-designed queue UX should include:

1. **Visible queue panel** - Show queued messages above input (like Windsurf, Zed, Augment)
2. **Explicit controls** - Send Now, Delete, and Edit buttons per queued message
3. **Keyboard shortcuts** - But with visual button alternatives
4. **Animations** - Smooth transitions when state changes
5. **Clear indication** - Visual prefix (like `▸` in Codex) or badge showing "queued"

---

## References

- Cursor Changelog v1.4: https://cursor.com/changelog/1-4
- Cursor Queue Feature Request: https://forum.cursor.com/t/add-to-queue-chat-requests-non-blocking/55698
- Windsurf Cascade Docs: https://docs.windsurf.com/plugins/cascade/cascade-overview
- Zed Agent Panel: https://zed.dev/docs/ai/agent-panel.html
- Augment Message Queue: https://docs.augmentcode.com/using-augment/message-queue
- GitHub Copilot SDK: https://docs.github.com/copilot/how-tos/copilot-sdk/use-copilot-sdk/steering-and-queueing
