# Design Brainstorm: Queue Send vs. Stop Action UX

## The Problem

Displaying both "Stop Generation" and "Send" side-by-side during AI streaming is visually noisy and conceptually confusing. It forces the user to parse two distinct actions in the primary interaction zone.

## Core Philosophy

The action area should reflect the user's primary _intent_ at any given moment.

- If they are reading and the AI is typing: Intent = Stop (if wrong).
- If they start typing while the AI is typing: Intent = Queue next thought.

---

## Option 1: The Morphing Action Button (The "Intent-First" Approach)

_This builds directly on the user's idea._

**Concept:** A single action button that seamlessly transforms based on the presence of input text.

**Visual States:**

- **Idle (No Text):** Disabled Send icon (Up arrow).
- **Idle (Has Text):** Enabled Send icon (Solid up arrow, accent color).
- **Streaming (No Text):** Stop icon (Solid square). Color: Subdued red or accent.
- **Streaming (Has Text):** Morph to "Queue Send" icon. This could be an Up arrow with a small "clock" or "plus" badge, or an arrow pointing into a stack/tray.

**Transitions:**

- When user types the first character during streaming: The Stop square shrinks into a dot, then expands upward into the Queue Send arrow. A quick spring animation (stiffness: 300, damping: 25).
- Background color shifts from subtle danger (stop) to primary action (queue).

**Pros:** Extremely clean. Zero visual clutter. Follows the user's immediate intent.
**Cons:** If the user wants to stop the generation _while_ they have text typed, they have to delete the text first to get the Stop button back (or hit Esc).

---

## Option 2: The Ethereal "Add to Queue" Button (Cursor-like Minimalism)

**Concept:** The Stop button remains in the input area, but typing text summons a secondary, ghostly action specifically for queuing. Wait—constraint says _only ONE button visible at a time_.
Let's revise to fit the constraint:

**Concept (Revised):** The input box itself becomes the queue container.

**Visual States:**

- **Streaming (No Text):** Stop button visible in the action slot.
- **Streaming (Has Text):** The Stop button remains, but the _Enter_ key behavior changes. A subtle banner appears _inside_ the text area saying `Press Enter to queue`. The Send button changes to a "Queue" icon (layered paper or arrow with a dot).

**Transitions:**

- Fade in/out of the queue icon.

**Pros:** Keeps the stop action available if we use a keyboard shortcut for it, but visually replaces the primary button.
**Cons:** Might be slightly less discoverable if the user doesn't read the placeholder/banner.

---

## Option 3: The "Interrupt vs. Queue" Long-Press (Touch/Mobile Optimized)

**Concept:** A single button that defaults to "Queue" when text is present, but allows "Stop" via a secondary interaction.

**Visual States:**

- **Streaming (No Text):** Stop button.
- **Streaming (Has Text):** Queue button (Arrow with a small `+`).
- **Interaction:** Clicking sends to queue. _Long-pressing_ (or right-clicking on desktop) reveals the "Stop Generation" action in a tiny popover.

**Transitions:**

- Standard crossfade between Stop and Queue icons.
- Ripple effect on long-press.

**Pros:** Preserves both actions without taking up screen real estate.
**Cons:** Hidden interactions (long-press) are bad for discoverability.

---

## Option 4: The Progress Ring Send Button

**Concept:** The Stop button is actually a Send button wrapped in a progress ring.

**Visual States:**

- **Streaming (No Text):** A subtle spinning/pulsing ring around a Stop square.
- **Streaming (Has Text):** The Stop square rotates 90 degrees and morphs into a Send arrow. The ring turns dashed or dotted, indicating "waiting state" (queue).

**Transitions:**

- Fluid rotation and path-morphing of the SVG icon. The ring changes from solid-spinning to dashed-spinning.

**Pros:** High aesthetic value. The dashed ring universally communicates "pending" or "queued".
**Cons:** Requires custom SVG animation engineering.

---

## Option 5: The "Next Up" Tray (Addressing Visibility of Queued Messages)

_The user mentioned: "I need to see what messages are queued."_

**Concept:** The action button morphs into a "Queue" button when typing. When pressed, the text physically flies up and docks _above_ the input box in a "Next Up" tray, rather than just disappearing or joining the chat history as a ghost.

**Visual States:**

- **Action Button:** Transforms from Stop (No Text) -> Add to Tray (Has Text). Icon: Arrow pointing up to a horizontal line `↑_`.
- **The Tray:** Sits immediately above the input box (below the chat history). Shows miniature bubbles of queued messages.
- **Tray Items:** Have a small `x` to cancel them before they are sent.

**Transitions:**

- When clicked, the text box shrinks and slides upward into the tray, becoming a queued pill.
- The input box clears and the action button reverts to the Stop square.

**Pros:** Solves the visibility problem perfectly. User knows exactly what is pending and can manage it.
**Cons:** Takes up vertical space when items are queued.

---

## Recommendation & Next Steps

**Option 1 combined with Option 5** seems the most robust.

1. **The Button:** Morphs from Stop ➔ Queue when text is entered.
2. **The Queue Visibility:** Queued messages dock in a distinct "Tray" just above the input, clearly separated from the active AI stream, with the ability to cancel them.

To proceed, I will need you to confirm which direction feels right for the product's identity. Do we prioritize absolute minimalism (Option 1) or explicit visibility (Option 5)?
