# Pulse Vote backend

This is the API that Pulse Vote runs on. People sign up, make polls, vote, and watch the results move as votes come in.

![Pulse Vote](../homepage.png)

## Accounts

Accounts are email and password.

- New users get a verification email before they can log in.
- A forgotten password can be reset the same way, by email.
- Sessions live in HTTP-only cookies: a short-lived access token and a longer refresh token, so the app can stay signed in without putting tokens in the browser’s local storage.

## Polls

A poll is more than a single question. It has a title, one or more questions, and each question needs at least two options.

The person who created it can:

- keep it private
- allow anonymous votes
- publish it when it’s ready
- set an expiry
- lock it later by publishing the final results

Until then, anyone who is allowed to see the poll can submit one answer per question. Required questions have to be answered. A vote is rejected if the poll is still a draft, already closed, or past its expiry.

## Live updates

Votes and poll changes are pushed live over Socket.IO. A client joins the room for a specific poll and gets updates as people respond, so the results page doesn’t have to keep asking the server what changed.

## Data and requests

Data sits in MongoDB. Requests are checked with Joi before they reach the handlers, passwords are hashed, and errors come back in one consistent shape. Hit [`/health`](#health) if you just want to know the process is up.

## Stack

- **Runtime:** Node.js
- **HTTP:** Express
- **Database:** MongoDB with Mongoose
- **Auth:** JWT in HTTP-only cookies
- **Validation:** Joi
- **Email:** Nodemailer
- **Realtime:** Socket.IO

## Run it

1. Copy `env.example` to `.env`.
2. Fill in Mongo, JWT, and SMTP.
3. Install dependencies and start the server:

```bash
npm install
npm run dev
```

| Script        | What it does                                        |
| ------------- | --------------------------------------------------- |
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start`   | Starts the server once                              |

The server listens on `PORT` (`8000` in the example env, `3000` if that variable is missing). The frontend origin has to be allowed, or the browser will be blocked by CORS.

### Health

`GET /health` returns whether the process is up, plus uptime and a timestamp.
