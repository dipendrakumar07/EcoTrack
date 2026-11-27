# EcoTrack – Waste Collection & Recycling Portal (MERN)

## Run (two terminals)
**Backend**
```
cd backend
npm install
npm run seed     # loads categories and centers
npm run dev      # http://localhost:5000
```
Edit `backend/.env` if you use MongoDB Atlas (set MONGO_URI).

**Frontend**
```
cd frontend
npm install
npm run dev      # http://localhost:5173
```

## API
- POST /api/pickups, GET /api/pickups, PATCH /api/pickups/:id/status, DELETE /api/pickups/:id
- GET /api/categories?q=  |  GET /api/centers  |  GET /api/stats

`old-html/` keeps the original static HTML/CSS for reference.
