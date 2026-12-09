# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Run it on your own PC with Docker

With Docker installed, from this folder:

```sh
docker compose up --build
```

Then open http://localhost:8080. Stop it with Ctrl+C, or `docker compose down`.
Without compose: `docker build -t juviki-site .` then `docker run -p 8080:8080 --env-file .env juviki-site`.

- The build and running site read `.env`, which only holds the publishable backend address, so
  school content, enquiry and application forms, and staff sign-in keep working from your PC
  while you have internet.
- On localhost the school links stay inside the site; the
  `riverside.juvikischools.ac.tz` and `makambako.juvikischools.ac.tz` addresses only
  take effect once the domain is connected.
- Nothing is written to the database from your PC beyond what a visitor submits, so a
  local copy is safe to poke at.
