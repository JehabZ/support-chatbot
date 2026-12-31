# Support chatbot demo

A customer support chatbot demo by Jawad Ehab, in English and Arabic. Rimal Shine is a fictional car care studio.

Live page: https://jehabz.github.io/support-chatbot/

Replies come from written rules and a knowledge base, not from an AI model. Chats and booking requests stay in the visitor's browser. There is no server.

Run it: open a terminal in this folder, run `python3 -m http.server 8000`, then visit http://localhost:8000

- `knowledge.js`: services, prices and answers.
- `engine.js`: understands the question, suggests a service and handles bookings.
- `app.js`: the page, written in React with htm, so there is no build step.
- `test.js`: run with `node test.js`.
