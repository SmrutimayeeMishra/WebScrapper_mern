# Web Scraper MERN Mini Project

A React + Express + MongoDB Atlas application with Docker support, user registration/login, website scraping, and saved-record CRUD.

## Important security note
Do not put database passwords in source code, ZIP files, screenshots, or GitHub. This project intentionally includes `backend/.env.example`, not your real `.env`. Create your own `backend/.env` locally.

If a database password has been shared in a chat or screenshot, change/rotate it in MongoDB Atlas before using the project.

## 1. MongoDB Atlas setup
1. In Atlas, open **Security → Network Access → Add IP Address → Add Current IP Address** and confirm.
2. In **Database Access**, create/confirm a database user with read/write permissions.
3. In **Database → Connect → Drivers**, copy the Node.js connection string.
4. Replace the username/password placeholders and append `/webscraper` before query parameters.
5. The first successful Mongoose connection creates the `webscraper` database and the `scraped_data` collection when the first scrape is saved. The `users` collection is created on first registration.

## 2. Configure backend
From the project root:
- Copy `backend/.env.example` to `backend/.env`.
- Fill `MONGODB_URI` with your Atlas URI.
- Set a long random `JWT_SECRET`.
- Keep `CLIENT_ORIGIN=http://localhost:5173`.

Do not commit `backend/.env`.

## 3. Run without Docker
Terminal 1:
```bash
cd backend
npm install
npm run dev
```
Terminal 2:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173. Backend health check: http://localhost:5000.

## 4. Run with Docker
Docker Desktop must be running. Create `backend/.env` as described above, then from project root:
```bash
docker compose up --build
```
Open http://localhost:5173. Backend health check: http://localhost:5000.

This Compose setup connects the containerized backend to **MongoDB Atlas over the internet** using `MONGODB_URI`. It does not start a local MongoDB container. Your Atlas Network Access list must allow the public IP from which Docker reaches the internet.

## 5. API routes
- `POST /api/auth/register` JSON `{ "name": "...", "email": "...", "password": "at-least-8-chars" }`
- `POST /api/auth/login` JSON `{ "email": "...", "password": "..." }`
- `POST /api/scrape` authenticated JSON `{ "url": "https://example.com" }`
- `GET /api/scrape` authenticated: list your records
- `DELETE /api/scrape/:id` authenticated: delete one of your records

For protected routes send `Authorization: Bearer <token>`.

## 6. Render deployment outline
1. Push the project to a private/public GitHub repository (never commit `.env`).
2. Create a Render **Web Service** using the repository, root directory `backend`, build command `npm install`, start command `npm start`.
3. Add Render environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your deployed frontend origin).
4. Deploy frontend separately (for example a Render Static Site). Build command `npm install && npm run build`; publish directory `dist`; set `VITE_API_URL` to `https://YOUR-BACKEND.onrender.com/api`.
5. Update backend `CLIENT_ORIGIN` to the deployed frontend URL and redeploy.

## Notes
- Scraping is limited to public HTTP/HTTPS HTML pages. Respect each website's terms and robots.txt.
- Some sites block automated requests or render content with JavaScript; those may not return useful HTML.
- This is a learning project starter. Before production use, add stronger SSRF protection, rate limiting, logging, and stricter CORS.
