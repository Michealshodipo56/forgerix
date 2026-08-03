# Prompts Page Implementation

## Overview
A chat-style interface where users paste rough prompts and receive enhanced, optimized versions through an AI-powered conversation.

## Features Implemented

### 🎨 **Design System Consistency**
- **Glassmorphic cards** with translucent backgrounds (`rgba(255, 255, 255, 0.65)`)
- **Indigo accent** (#5b42f3) for user bubbles, buttons, and highlights
- **Black/gray/white palette** matching the existing dashboard
- **Typography scale** using Unbounded for headers, Inter for body text
- **Border radius** (20-24px for containers, 12-16px for inputs) consistent with site

### 💬 **Chat Interface**
- **Two-sided bubble layout:**
  - User messages on the right with indigo-tinted glassmorphic background
  - Assistant messages on the left with white glassmorphic cards
  - Maximum 75% width for readability
  
- **Message components:**
  - User bubble: Simple text display
  - Assistant bubble: Enhanced prompt in a distinct code-block style container
  - Timestamp on each message
  - Assistant icon with sparkle symbol

### ✨ **Enhanced Prompt Display**
- **Clear visual distinction:** Nested card within the assistant bubble
- **Monospace font** for better readability of the enhanced prompt
- **Copy button** with icon and hover effect
  - Shows "Copied!" confirmation for 2 seconds
  - Indigo background on hover
  - Smooth animations

### 📝 **Input Area**
- **Multi-line textarea** sized for long prompts
  - Auto-resizes as you type (up to 200px max height)
  - Scrollable if content exceeds max height
- **Send button** with loading state
  - Disabled when empty or generating
  - Smooth hover effects with transform and shadow
  - Shows spinner icon while generating
- **Keyboard shortcuts:**
  - `Enter` to send
  - `Shift + Enter` for new line
  - Visual hint displayed below input

### 🎯 **Empty State**
- **Welcoming design:**
  - Large circular icon with sparkle
  - Clear title and instructions
  - Glassmorphic styling consistent with site
  
- **Example prompt chips:**
  - 3 quick-start examples
  - Click to populate input
  - Hover effect: transforms to indigo with lift animation
  - Examples:
    - "Write a blog post about AI"
    - "Create a product description"  
    - "Generate email copy for newsletter"

### ⚡ **Interactions & Animations**
- **Message animations:**
  - Fade-in and slide-up when new messages appear
  - Smooth scale transition (0.95 → 1.0)
  - Framer Motion for fluid animations
  
- **Typing indicator:**
  - Three bouncing dots while AI generates response
  - Staggered animation for natural feel
  - Appears in assistant bubble style

- **Auto-scroll:** Messages list scrolls to bottom automatically

- **Custom scrollbar:**
  - Styled to match design system
  - Indigo-tinted thumb
  - Smooth hover effects

### 🔧 **Technical Implementation**

**Component Structure:**
```
PromptsPage (main)
├── EmptyState (initial view)
├── ChatMessage (individual messages)
└── TypingIndicator (loading state)
```

**State Management:**
- `messages`: Array of message objects with id, role, content, timestamp
- `inputValue`: Current textarea value
- `isGenerating`: Loading state
- `copiedId`: Tracks which message was copied

**Key Features:**
- Textarea auto-resize using refs and useEffect
- Keyboard event handling for Enter/Shift+Enter
- Clipboard API for copy functionality
- AnimatePresence for enter/exit animations
- Ref-based auto-scrolling

## File Structure

```
apps/web/src/app/(dashboard)/dashboard/prompts/
├── page.tsx          # Main component with chat logic
└── page.module.css   # Styles (glassmorphic, animations)
```

## Color Palette Used

```css
/* Primary */
--indigo: #5b42f3;
--indigo-light: rgba(91, 66, 243, 0.12);
--indigo-border: rgba(91, 66, 243, 0.25);

/* Neutrals */
--black: #0a0a0a;
--gray-dark: #52525b;
--gray-medium: #6e6e73;
--gray-light: #8e8e93;
--white: #ffffff;

/* Glassmorphic backgrounds */
--glass: rgba(255, 255, 255, 0.65);
--glass-bright: rgba(255, 255, 255, 0.85);
```

## Responsive Design

- **Desktop (>768px):** 
  - Full-width chat interface
  - Two-column empty state with examples
  
- **Mobile (≤768px):**
  - Bubbles expand to 90% width
  - Stacked example chips (full-width)
  - Reduced padding throughout
  - Smaller icon and title sizes

## Next Steps (Future Enhancements)

1. **Backend Integration:**
   - Replace mock `enhancePrompt()` with actual API call
   - Add streaming response support
   - Implement proper error handling

2. **Features:**
   - Save conversation history
   - Export conversations
   - Prompt templates library
   - Multiple enhancement styles (concise, detailed, creative)

3. **UX Improvements:**
   - Regenerate response button
   - Edit sent message
   - Message reactions
   - Share enhanced prompts

## Usage

Navigate to **Dashboard → Prompts** in the sidebar to access the interface.

1. **Empty state:** Click an example chip or type your own prompt
2. **Send:** Press Enter or click the send button
3. **Wait:** Watch the typing indicator while AI generates
4. **Copy:** Click the copy button on the enhanced prompt
5. **Continue:** Send follow-up messages to refine further

---

**Status:** ✅ Ready for testing and integration with backend API
