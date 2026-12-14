# CHAUTARI

A community forum inspired by Nepal’s traditional gathering places. Filter discussions by topic, follow a conversation and react to posts.

**[Live demo](https://chautarii.vercel.app/)** · [Case study](https://www.subedirajan.com.np/projects/chautari/)

![React](https://img.shields.io/badge/React-252943?style=flat&logo=react&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-252943?style=flat&logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express-252943?style=flat&logo=express&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-252943?style=flat&logo=mongodb&logoColor=white) ![Socket.IO](https://img.shields.io/badge/Socket.IO-252943?style=flat&logo=socketdotio&logoColor=white)

![The discussion feed and topic sidebar](docs/screenshots/chautari-feed.webp)

## Try it

1. Browse **All discussions** and open a thread to read its replies.
2. Choose **Travel & Places**, react to a post and clear the filter.

The public feed uses fictional discussions and temporary guest reactions. Allow about a minute if the free server is waking up. The full account version also supports multimedia posts and real-time notifications.

| Threaded replies | Topic filter |
| --- | --- |
| ![Threaded replies](docs/screenshots/chautari-thread.webp) | ![Topic filter](docs/screenshots/chautari-topics.webp) |

## Running securely

The Docker entrypoint runs the portfolio demo with a disposable loopback database and an ephemeral signing key. The Vercel build loads only the guest UI. No real accounts or mail credentials are needed.

For an account deployment, use Node 22.12 or later. Install dependencies with `npm ci` in both backend and frontend. In the backend, configure a fresh `SESSION_SIGNING_KEY` from at least 32 random bytes, `MONGO_URI`, `FRONTEND_URL`, `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` through the environment. Never reuse credentials from Git history. Changing the signing key signs out existing sessions. Production ignores local dotenv files.

Run `node --test security.test.js` in backend for verification and session regression tests. Verification codes and proofs live in one process and expire on restart. Use a shared store with atomic consumption before scaling the account API across instances.

## Team and acknowledgments

Built by Rajan Subedi, Samundra Subedi and Sandesh Lamsal at Gandaki College of Engineering and Science, Lamachaur, Kaski, Nepal, under the supervision of Er. Tara Bahadur Thapa.

## License

[MIT](LICENSE) © 2024 Rajan Subedi, Samundra Subedi and Sandesh Lamsal.
