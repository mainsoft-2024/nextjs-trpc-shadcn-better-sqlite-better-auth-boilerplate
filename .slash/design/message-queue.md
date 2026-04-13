# Design System Topic: Message Queue UX

## The Problem

During AI streaming, displaying both "Stop Generation" and "Send" actions creates visual noise. Additionally, users need to see what they have queued while the AI is responding.

## Craft Decisions

- **Direction:** Fluid & Contextual. The interface should anticipate intent rather than offering every possible action simultaneously.
- **Signature:** The Action Button Morph. A single, multi-purpose button in the input zone that changes state based on user input, anchored by fluid SVG path transitions.
- **Depth:** Surface tints. Queued items use slightly lower opacity (e.g., `opacity-60`) and distinct styling to separate them from active/sent messages.

## Interaction Flow (Option 1 + Option 5)

### 1. The Morphing Action Button

The primary action button (bottom right of the input box) is contextual.

- **Idle (No Text):** Disabled Send icon.
- **Idle (Has Text):** Primary Send icon (solid arrow).
- **Streaming (No Text):** Stop Generation icon (solid square, subtle warning color).
- **Streaming (Has Text):** The Stop square morphs into a "Queue" icon (e.g., an upward arrow with a small `+` or dashed outline). The color shifts back to the primary action color.

**WHY:** The user's immediate intent changes when they start typing. If they are typing during a stream, their intent is to queue, not to stop. The interface must adapt instantly without requiring them to hunt for a secondary button.

### 2. The "Next Up" Tray (Visibility)

When a message is queued, it does not disappear or merge identically into the chat history.

- **Location:** A distinct "Tray" area immediately above the input box, pinned to the bottom of the chat view.
- **Visual Style:** Queued messages appear as pill-like bubbles or ghosted chat items (`opacity-60`, dashed borders).
- **Interactivity:** Each queued item features a subtle `x` or delete icon on hover, allowing the user to cancel it before it is sent.

**WHY:** The user explicitly requested visibility into what is queued. Ghosted items in the main chat can easily get lost if the AI streams a long response. A dedicated tray keeps pending actions anchored near the input zone where the user's attention is focused.

## Implementation Notes for Coders

- Ensure the button transition uses a spring animation (not a linear fade) to make the morph feel tactile.
- The "Next Up" tray should animate items in (sliding up from the input box) and out (sliding right to delete, or sliding up into the main chat when finally sent).
- Use the `messageQueueStore` to manage the state of the tray.
