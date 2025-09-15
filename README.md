# ChatTool - AI Chat App

A comprehensive AI chat application that combines multiple AI providers (OpenAI, Anthropic, Google, Cohere) with a ChatGPT-like interface. Built with React Native for mobile and Node.js for the backend.

## Features

- 🤖 **Multiple AI Providers**: Support for OpenAI GPT-4, Anthropic Claude, Google Gemini, and Cohere
- 💬 **ChatGPT-like Interface**: Clean, modern chat interface with message bubbles
- 🔄 **Provider Switching**: Switch between different AI providers on the fly
- 💾 **Conversation History**: Persistent chat history with SQLite database
- ⚙️ **Settings Management**: Configure API keys and provider settings
- 📱 **Cross-Platform**: Works on both iOS and Android
- 🎨 **Modern UI**: Built with React Native Paper for beautiful Material Design

## Tech Stack

### Frontend (React Native)
- React Native 0.72.6
- React Navigation 6
- React Native Paper (Material Design)
- AsyncStorage for local storage
- Axios for API calls

### Backend (Node.js)
- Express.js
- SQLite3 for database
- Multiple AI API integrations
- Rate limiting and security middleware
- CORS support

## Installation

### Prerequisites
- Node.js 16+
- React Native CLI
- Android Studio (for Android)
- Xcode (for iOS)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp env.example .env
```

4. Configure your API keys in `.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
GOOGLE_API_KEY=your_google_api_key_here
COHERE_API_KEY=your_cohere_api_key_here
```

5. Start the backend server:
```bash
npm start
```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Install dependencies:
```bash
npm install
```

2. For iOS:
```bash
cd ios && pod install && cd ..
npm run ios
```

3. For Android:
```bash
npm run android
```

## API Keys Setup

### OpenAI
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Create an account and generate an API key
3. Add the key to your `.env` file

### Anthropic
1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Create an account and generate an API key
3. Add the key to your `.env` file

### Google
1. Go to [Google AI Studio](https://makersuite.google.com/)
2. Create a project and generate an API key
3. Add the key to your `.env` file

### Cohere
1. Go to [Cohere Dashboard](https://dashboard.cohere.ai/)
2. Create an account and generate an API key
3. Add the key to your `.env` file

## Usage

1. **Configure Providers**: Go to Settings and add your API keys for the AI providers you want to use
2. **Select Provider**: Use the provider selector in the chat screen to choose which AI to chat with
3. **Start Chatting**: Type your message and send it to get AI responses
4. **Switch Providers**: Change providers anytime to compare responses from different AI models

## Project Structure

```
ChatTool/
├── src/
│   ├── components/          # React Native components
│   ├── screens/            # App screens
│   ├── services/           # API services
│   ├── types/              # TypeScript types
│   └── theme/              # App theming
├── backend/
│   ├── routes/             # Express routes
│   ├── services/           # Backend services
│   └── data/               # SQLite databases
├── android/                # Android-specific files
├── ios/                    # iOS-specific files
└── README.md
```

## Development

### Running in Development Mode

1. Start the backend:
```bash
npm run backend
```

2. Start the React Native app:
```bash
npm start
```

3. Run on device/simulator:
```bash
npm run ios    # for iOS
npm run android # for Android
```

### Building for Production

#### Android
```bash
cd android
./gradlew assembleRelease
```

#### iOS
1. Open `ios/ChatTool.xcworkspace` in Xcode
2. Select your target device
3. Build and archive the app

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please open an issue on GitHub or contact the development team.

## Roadmap

- [ ] Voice input/output
- [ ] Image generation integration
- [ ] Conversation sharing
- [ ] Advanced prompt templates
- [ ] User authentication
- [ ] Cloud sync
- [ ] Plugin system for custom AI providers
