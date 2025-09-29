const express = require('express');
const cors = require('cors');
const fs = require('fs');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// --- Mock API 엔드포인트 ---

// 1. 모든 장소 목록 API
app.get('/api/places', (req, res) => {
  fs.readFile('mock-data.json', 'utf8', (err, data) => {
    if (err) return res.status(500).send(err);
    const jsonData = JSON.parse(data);
    res.json(jsonData.places);
  });
});

// 2. 테스트 질문 목록 API
app.get('/api/test/questions', (req, res) => {
  fs.readFile('mock-data.json', 'utf8', (err, data) => {
    if (err) return res.status(500).send(err);
    const jsonData = JSON.parse(data);
    res.json(jsonData.questions);
  });
});

// 3. 성향 기반 추천 API
app.get('/api/places/recommended', (req, res) => {
  const { type } = req.query;
  if (!type) return res.status(400).send('Type is required');

  fs.readFile('mock-data.json', 'utf8', (err, data) => {
    if (err) return res.status(500).send(err);
    const jsonData = JSON.parse(data);
    const recommendedPlaces = jsonData.places.filter(place => place.tags.includes(type));
    res.json(recommendedPlaces);
  });
});

// 4. 모든 태그 목록을 보내주는 API
app.get('/api/tags', (req, res) => {
  fs.readFile('mock-data.json', 'utf8', (err, data) => {
    if (err) return res.status(500).send(err);
    const jsonData = JSON.parse(data);
    const allTags = jsonData.places.flatMap(place => place.tags);
    const uniqueTags = [...new Set(allTags)];
    res.json(uniqueTags);
  });
});

// 서버 실행
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

