# Automata Validator App

Cyberpunk-styled login validator that uses DFA-like transition tracing for username and password checks.

## Rules

- Username is case-sensitive.
- Username must start with a letter.
- Username may contain only letters and digits.
- Username length must be between 4 and 15.
- Password is case-sensitive.
- Password must be printable ASCII characters only.
- Password length must be at least 6 and at most 20.
- Password must contain at least one digit.

## API

### `POST /validate-username`
Request body:

```json
{ "username": "User123" }
```

### `POST /validate-password`
Request body:

```json
{ "username": "User123", "password": "Pa$$w0rd" }
```

The password endpoint revalidates username first and returns transition traces.

## Run

```bash
npm install
npm start
```

Open `http://localhost:3000`.
