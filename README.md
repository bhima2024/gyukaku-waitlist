# GYU-KAKU Waiting List Prototype

Prototype web app for customer queue registration and restaurant queue management.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for customer registration and [http://localhost:3000/admin](http://localhost:3000/admin) for the queue dashboard.

## Prototype data

Registrations are stored in the browser's `localStorage`. Customer registration and the admin dashboard share data only when opened on the same browser and origin. Data is not shared across devices or browsers, and clearing site data removes the queue. The admin page is intentionally unauthenticated for prototype use and must not be used with real customer data.
