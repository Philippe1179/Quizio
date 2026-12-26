# Quizio

A daily trivia quiz to play with friends, plus practice games.

**Live:** [quizio-lilac.vercel.app](https://quizio-lilac.vercel.app)

## Features

- **Today**: Four questions and a finale where the rarest right answer scores the most. The same for everyone, one try, a streak, and a result you can share.
- **Friends**: Compare daily scores across the week. Invite people with a link.
- **Practice**: Countries, history, science, sports and pop culture, as multiple choice, typed answers, blitz, flashcards or survival. Also US states, world map, flags, periodic table and US presidents.
- **You**: Streak, the last four weeks, best practice scores and recent games. Settings has privacy, dark mode and account deletion.

## Tech Stack

- [Next.js](https://nextjs.org) (App Router)
- [Firebase](https://firebase.google.com) (Auth + Firestore)
- [Tailwind CSS](https://tailwindcss.com)
- [Vercel](https://vercel.com) (Deployment)

## Development

```bash
npm install
npm run dev
```

Create a `.env.local` file with your Firebase config:

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

## Firestore rules

`firestore.rules` holds the database rules. Merging changes doesn't publish them: paste the file into Firebase Console under Firestore Database > Rules, then select Publish.
