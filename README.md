
# CHAUTARI

## Running securely

The Docker entrypoint runs the portfolio demo with a disposable loopback database and an ephemeral signing key. The Vercel build loads only the guest UI. No real accounts or mail credentials are needed.

For an account deployment, use Node 22.12 or later. Install dependencies with `npm ci` in both backend and frontend. In the backend, configure a fresh `SESSION_SIGNING_KEY` from at least 32 random bytes, `MONGO_URI`, `FRONTEND_URL`, `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` through the environment. Never reuse credentials from Git history. Changing the signing key signs out existing sessions. Production ignores local dotenv files.

Run `node --test security.test.js` in backend for verification and session regression tests. Verification codes and proofs live in one process and expire on restart. Use a shared store with atomic consumption before scaling the account API across instances.


CHAUTARI is a web application designed to support community discussions and content sharing. Drawing inspiration from traditional Nepali gathering spaces, this platform fosters meaningful interactions, collaboration, and knowledge sharing. It provides a user-friendly, secure, and efficient environment for users to start and join conversations, share multimedia posts, and interact in real-time.

---

## Features

- **User-Friendly Interface**: Simple and intuitive navigation for a seamless user experience.
- **Real-Time Updates**: Instant notifications and updates for active engagement.
- **Efficient Content Management**: Organized sorting and categorization for easy access.
- **Multimedia Support**: Post and share images, videos, and other media formats.
- **Privacy and Security**: Ensures safe communication with robust privacy measures.
- **Community Focus**: Encourages collaborative interactions and knowledge sharing.

---

## Technologies Used

- **Frontend**: React.js
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Development Tools**: Visual Studio Code
- **Version Control**: GitHub

---

## Objectives

- Provide a secure and engaging platform for community discussions.
- Promote knowledge sharing and collaboration in a user-friendly environment.
- Address issues of inefficient content organization, poor user interfaces, and privacy concerns present in existing platforms.

---

## License

© 2024 Rajan Subedi, Samundra Subedi, Sandesh Lamsal. All rights reserved.

This project is licensed under the terms of the MIT license. See the [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- **Supervisor**: Er. Tara Bahadur Thapa
- **Institution**: Gandaki College of Engineering and Science, Lamachaur, Kaski, Nepal

--- 

This simplified version is ready to go! Let me know if you'd like further edits.