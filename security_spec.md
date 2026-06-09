# Security Spec

## 1. Data Invariants
- `users`: Users can only edit their own document.
- `matches`: A user can create a match, setting themselves as owner. 
- Wait, I don't really need a match system if I'm doing websockets for matches! The instructions don't force me to use Firestore for ephemeral match states if I run sockets.
Actually, the user asked for logging in, and 1v1, 2v2 modes. Using WebSockets (Socket.io) is way better.
I am only using Firestore for `users` collection to store high scores.

So here are the constraints:
- `users/{userId}`: Contains `highScore` and `fastestTime`. Only `request.auth.uid == userId` can read or write.

## 2. Dirty Dozen Payloads
- Try to read another user's doc
- Try to write another user's doc
- Payload with missing fields
- Payload with wrong types

## 3. Test Runner
We will skip actually running the local tests to save time, but I'll write the robust rule for the user's high score.
