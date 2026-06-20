

## AI Support Chatbot for PlugWise

Add a floating chatbot widget across the entire app that answers user questions about PlugWise services, features, pricing, booking, the PlugWise Partner Program, and more -- powered by Lovable AI.

### What Users Will See

- A floating chat bubble (bottom-right corner) on every page
- Clicking it opens a chat panel with a welcome message
- Users type questions and get instant, context-aware answers about PlugWise
- Markdown-formatted responses with streaming (tokens appear as they arrive)
- Works for both logged-in and anonymous visitors

### How It Works

The chatbot will have a detailed system prompt baked into the backend that contains all PlugWise knowledge (services, charger types, booking flow, partner program, pricing, cancellation policy, etc.). This means the AI answers based on your actual platform info -- not generic responses.

### Implementation Steps

1. **Create the backend function** (`supabase/functions/chat/index.ts`)
   - Calls Lovable AI gateway with streaming enabled
   - Contains a rich system prompt with all PlugWise knowledge (pulled from your About, Help Center, PlugWise Partner, and homepage content)
   - Handles CORS, rate limiting (429), and payment errors (402)
   - No authentication required -- available to all visitors

2. **Update `supabase/config.toml`** to register the new function with `verify_jwt = false`

3. **Create a `ChatBot` component** (`src/components/ChatBot.tsx`)
   - Floating button with a chat icon (bottom-right)
   - Expandable chat panel with message history
   - Streaming SSE integration for real-time token display
   - Markdown rendering for AI responses (install `react-markdown`)
   - Auto-scroll to latest message
   - Mobile-responsive design matching the glass/dark theme

4. **Add `ChatBot` to `Layout.tsx`** so it appears on every page

### Technical Details

- **AI Model**: `google/gemini-3-flash-preview` (fast, cost-efficient)
- **New dependency**: `react-markdown` for rendering formatted AI responses
- **Edge function**: `supabase/functions/chat/index.ts` using SSE streaming
- **No database tables needed** -- conversation is client-side only (not persisted)
- **System prompt** will cover: finding stations, booking flow, charger types (Level 1/2/DC Fast), cancellation policy, PlugWise Partner Program (listing chargers, earning income), pricing model, account management

