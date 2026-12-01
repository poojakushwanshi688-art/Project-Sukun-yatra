 # 🚌 Sukun Yatra
### Your Voice. Your Journey. Your Community.

**Sukun Yatra** is a community-powered public bus travel information platform designed to make everyday commuting easier, more accessible, and more informed.

Initially focused on Ahmedabad's AMTS and BRTS commuters, Sukun Yatra aims to help passengers share bus-related issues through a simple, voice-first reporting experience in Indian languages.

---

## 🚩 The Problem

Public bus commuters regularly experience challenges such as:

- Unexpected bus delays and overcrowding.
- Buses not stopping at designated stops.
- Difficulty communicating travel-related problems.
- Lack of easily accessible, community-shared travel information.
- Language and typing barriers when reporting issues.

These problems can make everyday public transport journeys stressful and unpredictable.

## 💡 Our Solution

Sukun Yatra aims to make reporting public transport issues simple through a voice-first, multilingual experience.

Instead of requiring passengers to type lengthy complaints, the platform is designed to let them speak, review their message, and share their experience with the commuter community.

### Core Voice-First Flow

1. **Choose a language:** Gujarati, Hindi, or English.
2. **Speak:** Report a bus-related issue using the microphone.
3. **Transcribe:** Convert speech into editable text where browser support is available.
4. **Review:** Check and edit the report before submission.
5. **Add details:** Select an issue category and optionally provide route and location information.
6. **Submit:** Save the report and display it in the community feed.

## 🎯 Target Users

Sukun Yatra is designed for:

- Students who depend on public transportation.
- Working professionals and daily commuters.
- Women travelling regularly by public buses.
- Senior citizens who may prefer speaking over typing.
- Daily-wage workers and other frequent bus passengers.

**Initial focus:** Ahmedabad, Gujarat, with AMTS and BRTS commuters as the first target community.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application development |
| TanStack Start | Application framework |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| Browser Speech Recognition API | Voice-to-text where supported |
| Supabase | Backend and database, when configured |
| GitHub | Source code and version control |
| Docker | Containerisation and reproducible setup |
| Lovable | AI-assisted application development |

*The final technology list should reflect the services actually enabled in the submitted build.*

## 🌍 Accessibility and Language Support

The intended experience supports:

- Gujarati (`gu-IN`)
- Hindi (`hi-IN`)
- English (`en-IN`)

Speech recognition availability and accuracy depend on the browser, device, language support, and internet connection.

A text-entry fallback is important for browsers or devices where speech recognition is unavailable.

## 🚀 Getting Started

### Prerequisites

To run the project locally, install:

- [Git](https://git-scm.com/)
- [Bun](https://bun.sh/) for local development, or
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the containerised setup.

### 1. Clone the repository

```bash
git clone https://github.com/poojakushwanshi688-art/Project-Sukun-yatra.git
```

### 2. Open the project folder

```bash
cd Project-Sukun-yatra
```

### 3. Run with Docker

Make sure Docker Desktop is running.

```bash
docker compose up --build
```

Open the application in your browser:

```text
http://localhost:3000
```

### Alternative: Run locally with Bun

Install dependencies:

```bash
bun install
```

Start the development server:

```bash
bun run dev
```

Open the local URL displayed in your terminal.

## 🧪 Prototype Scope

The hackathon prototype focuses on one core journey: voice-first reporting of public bus issues.

The project is being developed incrementally. Features such as live bus tracking, official transit-data integration, advanced report verification, and automated report expiry should be considered future enhancements unless explicitly implemented.

Speech recognition and backend functionality should be tested in the submitted deployment before being presented as working features.

## 🗺️ Future Roadmap

- Improve multilingual speech recognition.
- Expand the platform to more Indian cities.
- Introduce community report verification.
- Explore official public transport data integration.
- Improve accessibility for different commuter groups.
- Develop better ways to identify recurring transport issues.

## 🤝 Our Vision

We believe every commuter deserves a voice.

Sukun Yatra aims to turn individual travel experiences into useful community-shared information, helping make public transportation more transparent, accessible, and commuter-friendly.

**Sukun Yatra — Your Voice. Your Journey. Your Community.**

---

*Built as a hackathon project with a focus on accessible, voice-first public transport reporting in India.*