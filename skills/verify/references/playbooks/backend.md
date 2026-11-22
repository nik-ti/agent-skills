# Backend or API

**Start it:** run the service locally against a dev or temporary database.

**Use it like a client:** make real requests the way the app or caller would, then check the response and what was stored.

**Try to break it:** missing or malformed fields, duplicate requests, two requests at once, no permission, another user's data, a dependency timing out, a restart halfway through.

**Proof:** actual requests and responses, database state before and after, tests passing. For migrations, confirm existing data survives.

**Safety:** never run against the production database. Stub or sandbox payment, email, and messaging services.
