# Salon booking assistant demo

A version of the support chatbot for a women's salon, in Arabic and English, by Jawad Ehab. Ghosn Lilac (غصن ليلك) is a fictional salon and its prices are made up.

Live page: https://jehabz.github.io/support-chatbot/salon/ (add `?lang=en` to open it in English)

Replies come from written rules, not from an AI model. Chats and booking requests stay in the visitor's browser. It is not connected to WhatsApp.

- `knowledge.js`: services, prices, opening hours and answers. Edit this for another salon.
- `engine.js`: understands the question, suggests a service and handles bookings.
- `test.js`: run with `node test.js`.
