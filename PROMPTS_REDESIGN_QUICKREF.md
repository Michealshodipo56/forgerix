# Prompts Page Redesign - Quick Reference

## 🎯 What Changed

Redesigned from **hybrid chat/document** → **true continuous chat thread**

---

## 🔑 Key Visual Changes

### 1. Speech Bubbles with Tails
```css
/* User (Right) */
border-radius: 18px 18px 4px 18px;  /* Sharp bottom-right */

/* Assistant (Left) */
border-radius: 18px 18px 18px 4px;  /* Sharp bottom-left */
```

### 2. Agent Identity
Every assistant message shows:
- ⚡ Icon (20x20px, black background)
- "PromptForge AI" label
- Consistent branding

### 3. Hover Actions
- Copy button hidden by default
- Fades in on hover (0.15s)
- Positioned 28px below bubble
- Works on both user & assistant messages

### 4. Quick Action Chips
```
[ Make it shorter ] [ Add more detail ]
[ More professional tone ] [ Simplify language ]
```
- Appear above input when messages exist
- Apply to last enhanced prompt
- Pills: white background, hover → indigo tint

### 5. Input Bar
```
┌─────────────────────────────────────┐
│ [⚡ GPT-4 ▼] Type prompt...     (➤)│
└─────────────────────────────────────┘
```
- Pill shape (9999px radius)
- Model selector (left)
- Circular send button (right, indigo)
- Auto-resize textarea (max 150px)

### 6. Subtle Timestamps
- 10px font size
- #a1a1aa color (very light gray)
- Bottom-right of each bubble
- No longer prominent

### 7. Date Dividers
```
━━━━━━━━━ Today, 10:34 ━━━━━━━━━
```
- Appears when date changes
- Centered with gradient lines
- Subtle, uppercase text

---

## 🎨 Color Palette

```css
/* Indigo (Primary) */
#5b42f3                      /* Send button, accents */
rgba(91, 66, 243, 0.12)      /* User bubble bg */
rgba(91, 66, 243, 0.25)      /* User bubble border */

/* Neutrals */
#0a0a0a                      /* Black text, icons */
#52525b                      /* Medium gray */
#6e6e73                      /* Action labels */
#8e8e93                      /* Typing dots */
#a1a1aa                      /* Timestamps */

/* Glass Effects */
rgba(255, 255, 255, 0.9)     /* Assistant bubbles */
rgba(255, 255, 255, 0.95)    /* Input bar, actions */
```

---

## 📐 Dimensions

| Element | Size |
|---------|------|
| Bubble max width | 65% (85% mobile) |
| Bubble padding | 14px 18px |
| Send button | 38x38px circle |
| Model selector | Auto width pill |
| Agent icon | 20x20px |
| Action button | 28x28px |
| Quick action chip | Auto height, 6px 14px padding |
| Textarea max height | 150px |

---

## 🎬 Interaction States

### Message Hover
```
Default → Hover
  ↓        ↓
Bubble   Actions fade in (28px below)
```

### Quick Action Click
```
1. Click "Make it shorter"
2. Input fills with text
3. Textarea focuses
4. Press Enter to continue conversation
```

### Copy Action
```
📋 → Click → ✓ (2 seconds) → 📋
```

### Send Button
```
Enabled:  Indigo, scale on hover
Disabled: Gray, no interaction
Loading:  Spinner icon
```

---

## 📱 Responsive Breakpoints

**Desktop (>768px):**
- Bubbles: 65% max width
- Model selector: Visible
- Quick actions: Horizontal row
- Hover actions: Work normally

**Mobile (≤768px):**
- Bubbles: 85% max width
- Model selector: Hidden
- Quick actions: Horizontal scroll
- Touch interactions replace hover

---

## 🔧 Component Structure

```
PromptsPage
├── DateDivider (conditional)
├── ChatMessage (user/assistant)
│   ├── MessageHeader (assistant only)
│   ├── MessageContent
│   │   └── EnhancedPromptBlock (assistant)
│   ├── Timestamp
│   └── MessageActions (hover-reveal)
├── TypingIndicator (while generating)
└── InputContainer
    ├── QuickActionsRow (when messages exist)
    └── InputForm
        ├── ModelSelector
        ├── Textarea (auto-resize)
        └── SendButton (circular)
```

---

## 🎯 CSS Classes Reference

### Bubbles
```css
.messageBubble           /* Base bubble */
.userBubble              /* Right side, indigo */
.assistantBubble         /* Left side, white */
```

### Actions
```css
.messageActions          /* Hover container */
.actionButton            /* 28x28px icon button */
.quickActionChip         /* Refinement pill */
```

### Input
```css
.inputWrapper            /* Pill container */
.modelSelector           /* Left dropdown */
.textarea                /* Center input */
.sendButton              /* Right circle */
```

### Utilities
```css
.messageTime             /* Subtle timestamp */
.dateDivider             /* Time separator */
.enhancedPromptBlock     /* Code-style content */
```

---

## ⚡ Animation Timings

| Animation | Duration | Easing |
|-----------|----------|--------|
| Message entry | 0.3s | cubic-bezier(0.16, 1, 0.3, 1) |
| Hover actions | 0.15s | ease |
| Button hover | 0.2s | ease |
| Typing dots | 1.4s | ease-in-out (loop) |

---

## 🐛 Common Issues

### Hover not working on mobile?
- Expected: Mobile uses touch, not hover
- Consider: Show actions on tap or always visible

### Model selector too wide?
- Set max-width or hide on small screens
- Currently hidden on mobile (<768px)

### Bubbles overlapping actions?
- Ensure 28px clearance below bubbles
- Check z-index on messageActions (10)

### Quick actions wrapping awkwardly?
- Enable horizontal scroll on mobile
- Use `flex-wrap: nowrap` + scrollbar hidden

---

## 📋 Testing Checklist

**Visual:**
- [ ] Speech bubble tails visible (sharp corners)
- [ ] User bubbles right-aligned, indigo tinted
- [ ] Assistant bubbles left-aligned, white glass
- [ ] Agent identity shows on all AI messages
- [ ] Timestamps subtle (small, light gray)

**Interactions:**
- [ ] Hover reveals copy action below bubble
- [ ] Quick action chips populate input
- [ ] Model selector clickable (future dropdown)
- [ ] Circular send button is indigo
- [ ] Send button disabled when empty
- [ ] Textarea auto-resizes

**Responsive:**
- [ ] Bubbles expand on mobile (85%)
- [ ] Quick actions scroll horizontally
- [ ] Model selector hidden on mobile
- [ ] Touch-friendly button sizes

**States:**
- [ ] Empty state shows examples
- [ ] Typing indicator animates
- [ ] Copy changes to checkmark
- [ ] Date dividers appear between days

---

## 🚀 File Locations

```
apps/web/src/app/(dashboard)/dashboard/prompts/
├── page.tsx           # Component logic
└── page.module.css    # Styles
```

**Key Functions:**
- `PromptsPage()` - Main component
- `ChatMessage()` - Individual message bubble
- `DateDivider()` - Time separator
- `TypingIndicator()` - Loading state
- `EmptyState()` - Initial view

---

## 💡 Quick Wins

**To make bubbles more chat-like:**
- Adjust border-radius values (currently 18px/4px)
- Tweak max-width percentage

**To change send button style:**
- Modify `.sendButton` border-radius, size, colors

**To add more quick actions:**
- Update `QUICK_ACTIONS` array in page.tsx

**To customize agent identity:**
- Change "PromptForge AI" label
- Replace sparkle icon with custom SVG

---

## 🎉 Summary

**Before:** 
- Mixed chat bubbles and document cards
- Always-visible buttons
- Generic visuals

**After:**
- Pure chat thread with tailed bubbles
- Hover-reveal actions
- Branded, polished experience

**Result:** True continuous chat metaphor maintaining glassmorphic indigo design system throughout.

---

**Status:** ✅ Complete  
**TypeScript:** ✅ Clean  
**ESLint:** ✅ Passing  
**Design System:** ✅ Consistent
