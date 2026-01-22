# Calendar Scheduler

<p align="center">
  <img src="docs/icon.png" alt="Calendar Scheduler Icon" width="200">
</p>

A desktop app that finds available meeting times across multiple Google Calendars. Perfect for scheduling meetings with colleagues when you need to find times that work for everyone.

**Now with AI Mode** - Uses Claude to intelligently recommend the best meeting slots based on your calendar context.

![Calendar Scheduler Main Screen](docs/screenshots/main-screen.png)

## Features

- **Google Calendar Integration** - Connects to your Google account and accesses all your calendars
- **Multi-Calendar Support** - Select multiple calendars to find times when everyone is free
- **Customizable Time Windows** - Set date range, meeting duration, and working hours
- **Smart Availability Detection** - Automatically finds gaps in busy schedules
- **AI-Powered Recommendations** - Get intelligent suggestions for optimal meeting times
- **Easy Copy & Paste** - Copy available times in plain text or Markdown format

## AI Mode

Calendar Scheduler includes an optional AI Mode that uses Anthropic's Claude to analyze your available time slots and recommend the best options.

![AI Slots View](docs/screenshots/ai-slots.png)

### How It Works

When AI Mode is enabled, the app:
1. Analyzes your available time slots
2. Considers your existing calendar events for context
3. Scores each slot based on scheduling best practices
4. Highlights top recommendations with an "AI Pick" badge

### AI Scoring Criteria

The AI considers factors like:
- **Meeting clustering** - Groups meetings together to preserve focus time
- **Back-to-back awareness** - Avoids slots right after intensive meetings
- **Work patterns** - Prefers morning slots for focused meetings
- **Transition time** - Allows buffer between meetings
- **Energy levels** - Avoids post-lunch slots for important meetings

### Custom Preferences

You can customize the AI's priorities in settings:

![AI Settings](docs/screenshots/ai-settings.png)

Examples of custom preferences:
- "Prefer afternoon slots for external meetings"
- "Avoid Mondays entirely"
- "Cluster all meetings before noon"

## Installation

### Prerequisites

- macOS (Apple Silicon or Intel)
- Node.js 18+ and npm
- A Google Cloud Project with Calendar API enabled
- (Optional) An Anthropic API key for AI features

### 1. Clone the Repository

```bash
git clone https://github.com/lauraluebbert/calendar-scheduler.git
cd calendar-scheduler
npm install
```

### 2. Set Up Google Cloud Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select an existing one)
3. Enable the **Google Calendar API**:
   - Go to APIs & Services → Library
   - Search for "Google Calendar API"
   - Click Enable
4. Create OAuth 2.0 credentials:
   - Go to APIs & Services → Credentials
   - Click "Create Credentials" → "OAuth client ID"
   - Select "Desktop app" as the application type
   - Download the JSON file
5. Rename the downloaded file to `credentials.json`
6. Place it in one of these locations:
   - `~/Library/Application Support/calendar-scheduler/credentials.json` (recommended)
   - Or in the project root directory (for development)

> **Note:** While your app is in "Testing" mode in Google Cloud, you'll need to add your Google account as a test user under OAuth consent screen → Test users.

### 3. (Optional) Set Up AI Mode

1. Get an API key from [console.anthropic.com](https://console.anthropic.com/)
2. Open the app and click the gear icon next to "AI Mode"
3. Enter your API key and save
4. Toggle AI Mode on to enable intelligent recommendations

### 4. Build and Run

#### Development Mode

```bash
npm run dev
```

#### Build for Production

```bash
npm run electron:build
```

The built app will be in `release/mac-arm64/Calendar Scheduler.app`. You can drag this to your Applications folder.

## Usage

1. **Sign In** - Click "Sign in with Google" and authorize the app
2. **Enable AI Mode** (optional) - Configure your Anthropic API key in settings
3. **Select Calendars** - Choose which calendars to check for availability
4. **Set Time Window** - Pick your date range, meeting duration, and working hours
5. **Find Times** - Click "Find Available Times" to see open slots
6. **Review AI Picks** - Slots with high AI scores show an "AI Pick" badge
7. **Copy & Share** - Select the times that work and copy them to paste in an email

## Output Format

When copying times, you can choose between:

**Plain Text:**
```
- Monday, Jan 26:
9:30 AM to 10:00 AM
10:00 AM to 10:30 AM
- Friday, Jan 30:
10:30 AM to 11:00 AM
11:00 AM to 11:30 AM
```

**Markdown:**
```
**Monday, Jan 26:**
- 9:30 AM to 10:00 AM
- 10:00 AM to 10:30 AM
**Friday, Jan 30:**
- 10:30 AM to 11:00 AM
- 11:00 AM to 11:30 AM
```

## Tech Stack

- **Electron** - Desktop app framework
- **React + TypeScript** - Frontend
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Google APIs** - Calendar integration
- **Anthropic Claude** - AI recommendations

## Troubleshooting

### "OAuth2 client not initialized"
Your `credentials.json` file is not in the right location. Make sure it's at:
```
~/Library/Application Support/calendar-scheduler/credentials.json
```

### App shows warning on first launch
Since the app isn't signed with an Apple Developer certificate, macOS may show a warning. Right-click the app and select "Open" to bypass this.

### Calendar not showing up
Make sure the calendar is visible in your Google Calendar. The app can only see calendars that you have access to.

### AI Mode not working
- Verify your Anthropic API key is correct in settings
- Use the "Test Connection" button to verify the key works
- Check that AI Mode is toggled on

## License

MIT
