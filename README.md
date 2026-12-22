# SmartStudy 🎓

A colorful, live interactive learning platform for children covering **Classes 6 to 12 & 12+ Onwards**, built with zero external npm dependencies.

## Features
- **Student & Admin Login Portal** with Email/Password auth & **Create Student Account**
- **Classes 6 to 12 & 12+ Onwards** — every class includes **Hindi, English, Maths, Science & Social Science** (plus **Computer Science / Coding** for 11, 12 & 12+)
- **315+ Interactive Chapters** with notes, key concepts, fun facts, **3D flip flashcards**, bookmarks & quick quizzes
- **AI Question Generation via API** (Google Gemini or OpenAI-compatible API, with a built-in smart fallback engine)
- **Timed Test Arena** with live countdown timer, question palette, **automatic evaluation**, grade badges, XP rewards & confetti
- **Ollie AI Study Assistant** — explains topics simply, **automatically coaches students on incorrect quiz/test answers**, and includes a floating chat drawer
- **Subject-wise & Topic-wise Performance Analysis** — available to both **Students** and **Admin**
- **Admin Command Center** — manage chapters, broadcast live announcements, and inspect every student's performance report

## Default Demo Credentials
- **Admin Login:** `admin@gmail.com` / `admin`
- **Student Demo Login:** `student@smartstudy.edu` / `study123` *(or click "New Student? Create Account Free")*

## Run Locally
```bash
npm start
```
Open `http://localhost:3000`.

### Optional Environment Variables (for server-side AI API key)
```bash
GEMINI_API_KEY=your_gemini_key
# or
OPENAI_API_KEY=your_openai_key
```
Users can also enter their API key directly inside the app under **⚙️ AI API Settings**.

## Deployment Options
- **Render / Railway / Fly.io (Recommended — full `/api/ai` backend + frontend):**
  - Connect this GitHub repo → Build command: *(none)* → Start command: `npm start`
  - Optionally add `GEMINI_API_KEY` or `OPENAI_API_KEY` in environment variables.
- **GitHub Pages (Static hosting — uses built-in smart AI fallback):**
  - Repo **Settings → Pages → Deploy from branch `main` / `/ (root)`**.
