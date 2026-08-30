# ⚡ TypeVelocity — Professional Live Typing Speed Test

A sleek, responsive, and feature-rich typing test web application built with vanilla HTML5, CSS3, and modern JavaScript. Designed for optimal performance, zero external dependencies, and seamless offline capability.

---

## 🌟 Key Features

- **⏱️ Configurable Durations**: Instant switching between **30s**, **60s**, and **120s** timer modes.
- **🔤 Clean Lowercase Words**: Curated bank of over 1,000+ natural lowercase English words.
- **⚡ Live Real-Time Analytics**:
  - Live Net Words Per Minute (WPM)
  - Live Accuracy percentage (%)
  - Real-time countdown timer & progress bar
- **🎉 Interactive Results Popup**:
  - Large Hero Net WPM & Skill Rank Badge (Beginner &rarr; Godspeed)
  - Accuracy, Raw WPM, Consistency (%), and Duration breakdown
  - Character counter: `Correct / Incorrect / Extra / Missed`
  - Interactive HTML5 Canvas performance timeline graph
  - Celebratory confetti on personal bests & high accuracy
  - One-click score copy for sharing
- **🔄 Instant Reset & Keyboard Navigation**:
  - Press `Tab` or `Esc` to instantly restart with a fresh set of words
  - Smooth caret cursor with automatic multi-line viewport scrolling
  - Backspace & `Ctrl + Backspace` (delete entire word) support
- **🔊 Realistic Mechanical Keyboard Audio**:
  - Built-in Web Audio API synthesizer (Zero MP3 files, zero latency)
  - 3 switch sound profiles: *Mechanical Clicky (Blue)*, *Deep Thock (Panda)*, *Linear Soft (Red)*, plus Mute
- **🎨 6 Handcrafted Themes**:
  - Charcoal Gold (Default)
  - Tokyo Night
  - Matrix Terminal
  - Cyberpunk Neon
  - Nord Frost
  - Clean Light
- **📊 Lifetime History & Local Storage**:
  - Stores your past 50 tests, lifetime average WPM, and all-time personal bests.

---

## 📂 Project Structure

```
typing-speed-test/
├── index.html        # Main semantic HTML5 document
├── css/
│   └── style.css     # CSS custom properties, responsive design, animations, & themes
├── js/
│   ├── words.js      # Curated lowercase word library and random generator
│   ├── sound.js      # Zero-dependency Web Audio API mechanical sound synthesizer
│   ├── chart.js      # HTML5 Canvas performance graph & confetti particle engine
│   └── app.js        # Core typing test state machine, timer, stats, & event handlers
└── README.md         # Documentation, local setup, and hosting instructions
```

---

## 🚀 How to Run on Localhost

You have multiple easy options to run this project locally:

### Option 1: Direct File Open (Fastest)
Simply extract the ZIP archive and **double-click `index.html`** in your file manager. It will open directly in Google Chrome, Microsoft Edge, Brave, Firefox, or Safari.

### Option 2: Python 3 Built-in Server
Open your terminal / command prompt inside the extracted folder and run:
```bash
python3 -m http.server 8000
# Or on Windows:
python -m http.server 8000
```
Then open your browser at: `http://localhost:8000`

### Option 3: Node.js / NPX
If you have Node.js installed:
```bash
npx serve .
```
Then open the local URL shown in your terminal (usually `http://localhost:3000`).

### Option 4: VS Code Live Server
1. Open the extracted folder in Visual Studio Code.
2. Install the **Live Server** extension (by Ritwick Dey).
3. Right-click `index.html` and select **"Open with Live Server"**.

---

## 🌐 How to Host Online (Free & Fast)

Since this is a pure static web application, it can be hosted for free on any modern hosting provider in seconds:

### 1. GitHub Pages (Recommended)
1. Create a new GitHub repository (e.g., `typing-speed-test`).
2. Push all the extracted files to the `main` branch.
3. Go to **Settings** &rarr; **Pages**.
4. Under **Build and deployment**, set **Source** to `Deploy from a branch` and select `main` / `root`.
5. Click **Save**. Your site will be live at `https://<your-username>.github.io/typing-speed-test/`.

### 2. Vercel
1. Go to [vercel.com](https://vercel.com) and sign in.
2. Click **Add New Project** &rarr; import your GitHub repository (or use the Vercel CLI by running `npx vercel` in the folder).
3. Click **Deploy**. Your site is instantly live with global CDN and automatic HTTPS.

### 3. Netlify (Drag & Drop)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the extracted `typing-speed-test` folder directly into the browser.
3. Your site is deployed immediately with a custom shareable URL.

### 4. Cloudflare Pages
1. Go to the Cloudflare Dashboard &rarr; **Workers & Pages** &rarr; **Create application** &rarr; **Pages**.
2. Connect your Git repository or upload the folder directly.
3. Click **Save and Deploy**.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Any letter` | Start test / type letter |
| `Space` | Move to next word |
| `Backspace` | Erase previous letter / jump to previous error |
| `Ctrl + Backspace` / `Cmd + Backspace` | Delete entire current word |
| `Tab` or `Esc` | Instant test reset / restart |

---

## 📄 License
MIT License — Free to use, customize, and deploy!
