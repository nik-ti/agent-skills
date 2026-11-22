# Telegram bot

**Start it:** run it with a separate test bot token, or run the message handlers directly with fake Telegram updates.

**Use it like a person:** go through the conversation in order: `/start`, each command and button, then a return visit. Read the exact text and buttons it would send.

**Try to break it:** unexpected text, photos or stickers, tapping an old button, tapping twice, messages out of order, a blocked bot, messages over Telegram's length limit, restart mid-conversation.

**Proof:** the exact replies produced for each step, saved state, no errors in logs.

**Safety:** never use the live bot's token for testing, because it can message real users. Two processes polling one token also conflict and can disrupt the live bot. Don't run broadcasts unless every recipient is a test chat.
