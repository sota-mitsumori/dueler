# Dueler - Multiplayer Game Platform

A real-time multiplayer gaming platform built with Next.js and Firebase, inspired by Game Pigeon. Play Tic-Tac-Toe with friends in real-time!

## Features

- 🎮 **Tic-Tac-Toe**: Classic 3x3 grid game with real-time multiplayer
- 🔐 **Optional Authentication**: Play as guest or sign in for additional features
- 🌐 **Real-time Sync**: Games update instantly using Firebase Firestore
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🎯 **Game Rooms**: Create or join game rooms with unique IDs

## Getting Started

### Prerequisites

- Node.js 18+ 
- Firebase project with Firestore enabled

### Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select an existing one
3. Enable Firestore Database:
   - Go to Firestore Database
   - Click "Create database"
   - Choose "Start in test mode" for development
4. Enable Authentication (optional):
   - Go to Authentication > Sign-in method
   - Enable Email/Password authentication
5. Get your Firebase config:
   - Go to Project Settings (gear icon) > General tab
   - Scroll to "Your apps" section
   - Click "Add app" → Web app
   - Copy the configuration values

### Environment Setup

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### Installation

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## How to Play

1. **Create a Room**: Click "Create Room" to start a new game
2. **Share Room ID**: Share the generated Room ID with a friend
3. **Join Game**: Your friend can join using the Room ID
4. **Play**: Take turns placing X and O on the 3x3 grid
5. **Win**: First player to get 3 in a row (horizontal, vertical, or diagonal) wins!

## Game Modes

- **Guest Mode**: Play without signing in (limited features)
- **Authenticated Mode**: Sign in for full features and game history

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
