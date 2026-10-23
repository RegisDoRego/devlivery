import express from "express";

const app = express();


app.get('/health', (req, res) => res.json({ statut: 'ok' }));
app.listen(3001, () => console.log('Server started on port 3001'));