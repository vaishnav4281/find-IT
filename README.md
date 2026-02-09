# Item Reunion - Lost & Found Platform

## 🚀 Overview
**Item Reunion** is a modern, community-driven platform designed to disrupt the traditional "Lost & Found" process. Built for the modern web with a focus on speed, aesthetics, and user experience, it leverages intelligent matching algorithms to automatically connect people who have lost items with those who have found them.

This project was built to solve the inefficiency of physical lost & found boxes and disjointed social media posts.

---

## 🌟 Features Implemented

### 🔐 Authentication
- **Secure Sign Up/Login**: Users can create accounts using email and password, powered by **Supabase Auth**.
- **Session Management**: Persistent login states ensure users stay authenticated across page reloads.
- **Protected Routes**: Critical pages like "Messages" and "Report Item" are inaccessible without logging in, ensuring data privacy.

### 👤 User Profiles
- **Profile Management**: Each user has a unique profile linked to their activity.
- **Trust Scores**: (Future detailed implementation) A foundation for user trust scores based on successful item returns.
- **Role-Based Views**: The UI adapts based on whether the user is viewing their own reported items or someone else's.

### 📝 Reporting System
- **Lost & Found Workflows**: Distinct flows for reporting a "Lost" item vs. a "Found" item.
- **Rich Data Collection**: Captures essential details: Item Name, Category, Description, Date, Location, and Image.
- **Image Uploads**: Integrated image uploading to Supabase Storage allows users to attach photos for visual verification.
- **Status Updates**: Users can mark items as "Returned" once reunited, keeping the database clean.

### 🤖 Intelligent Matching & System Notifications
- **Smart Auto-Match**: Upon submission, the backend automatically searches for existing items of the opposite type (Lost vs. Found) in the same **Category**.
- **Instant Alerts**: If a match is found, the system **immediately** triggers a notification.
- **Dual Notification**:
    - **To Owner**: "We found a possible match for your lost item..."
    - **To Finder**: "A user has reported losing an item similar to the one you found..."
- **Actionable Links**: System messages include dynamic links that take users directly to the potential match.

### 💬 Messaging System
- **Unified Conversation Hub**: A consolidated "Messages" tab where all user interactions live.
- **Real-Time Chat**: Users can chat instantly to coordinate meetups and verify item ownership.
- **System Integration**: Automated system notifications appear seamlessly within the chat list, distinguished by a verified badge.
- **Privacy First**: Chats are private between the two parties involved.

### 🔍 Browse & Search
- **Global Feed**: A "Browse" page displaying all reported items.
- **Advanced Filtering**:
    - **Type**: Filter by Lost or Found.
    - **Category**: Filter by Electronics, Keys, Wallets, etc.
- **Smart Search**: Search bar to query items by name, description, or location keywords.
- **Visual Cards**: Items are displayed as glassmorphic cards with quick status indicators (Lost/Found/Returned).

---

## 🛠️ Tech Stack using Lovable

- **Frontend**: React, TypeScript, Vite
- **Styling**: Tailwind CSS, Shadcn UI (Glassmorphism design)
- **Backend & Database**: Supabase (PostgreSQL, Realtime subscriptions)
- **Icons**: Lucide React
- **State Management**: React Hooks & Context

---

## 📸 User Flow / Use Cases

**Scenario: A Student Loses their Wallet**

1.  **Report**: The student logs in and clicks "Report > I Lost Something". They enter details: "Black Leather Wallet", Category: "Bags & Wallets", Location: "Library".
2.  **Match**: 5 minutes later, another student finds a wallet and reports "Found Item".
3.  **Notification**: The system detects the category match ("Bags & Wallets").
    *   **The Owner (Loser)** gets a message: *"System Notification: We found a possible match... [View Match]"*
    *   **The Finder** gets a message: *"System Notification: A user has reported losing an item similar to the one you found..."*
4.  **Connect**: The owner clicks the link, verifies the item photo, and sends a chat message: *"Hey! That looks like my wallet. Can we meet?"*
5.  **Reunion**: They meet at the library. The owner marks the item as "Returned".

---

## 🎨 Design Philosophy
- **Glassmorphism**: A premium, translucent UI aesthetic that feels modern and lightweight.
- **Response**: Smooth transitions and hover effects (glows, scales) to make the app feel "alive".
- **Focus**: Minimal clutter, focusing purely on the task of reuniting items.

---

### 🧠 AI Smart Matching (Beta)
- **Keyword Scoring**: The system uses a keyword density algorithm to analyze the `name` and `description` of new reports against existing database entries.
- **Confidence Scores**: Matches are assigned a "Confidence Score" (e.g., 85%). Only high-confidence matches trigger alerts, reducing false positives compared to simple category matching.

### 🛡️ AI Moderation & Safety
- **Content Filtering**: An integrated moderation layer scans all user inputs for banned keywords (scams, illegal items) before submission.
- **Immediate Feedback**: Users are instantly blocked from posting harmful content with a clear "AI Moderation" warning.

### 🏆 Reputation & Rewards
- **Trust Score**: Users build a reputation over time.
- **Automatic Rewards**: When a lost item is marked as "Returned", the Finder automatically receives **+10 Trust Points** as a verified reward for their honesty.

---

## 🏃‍♂️ How to Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Visit `http://localhost:8080` to see the app in action.
# find-IT
