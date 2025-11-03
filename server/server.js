const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise'); // mysql2의 promise 버전을 사용
const bcrypt = require('bcrypt'); // 비밀번호 해싱용
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// --- 1. MySQL DB 연결 설정 ---
const pool = mysql.createPool({
  host: 'localhost',
  user: 'bban',     // 사용하시는 ID
  password: '1234', // 사용하시는 비밀번호
  database: 'map',    // DBeaver에서 연결한 DB
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const saltRounds = 10; // 비밀번호 해싱 강도

/* ================================================================
   2. 성향 테스트 질문 API (GET /api/test/questions)
================================================================
*/
app.get('/api/test/questions', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [questions] = await connection.query('SELECT * FROM questions');
    const [options] = await connection.query('SELECT * FROM question_options');
    connection.release();

    const formattedQuestions = questions.map(q => {
      const questionOptions = options
        .filter(opt => opt.question_id === q.id)
        .map(opt => ({
          text: opt.option_text,
          trait: opt.score
        }));
      
      return {
        id: q.id,
        text: q.question_text,
        options: questionOptions
      };
    });
    res.json(formattedQuestions);
  } catch (error) {
    console.error("GET /api/test/questions 오류:", error);
    res.status(500).send(error);
  }
});

/* ================================================================
   3. 태그 목록 API (GET /api/tags)
================================================================
*/
app.get('/api/tags', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT name FROM tags');
    const tags = rows.map(row => row.name); 
    res.json(tags);
  } catch (error) {
    console.error("GET /api/tags 오류:", error);
    res.status(500).send(error);
  }
});

/* ================================================================
   4. 성향 기반 추천 API (GET /api/places/recommended)
   - 수원 지역 한정 (Bounding Box)
   - 규칙 기반(Score) / 태그(Need) 필터링
================================================================
*/
app.get('/api/places/recommended', async (req, res) => {
  const { type } = req.query;
  if (!type) return res.status(400).send('Type is required');

  const suwonBounds = {
    minLat: 37.1767, maxLat: 37.3567,
    minLng: 126.9067, maxLng: 127.1267
  };

  let baseQuery = `
    SELECT p.*, GROUP_CONCAT(t.name) as tags 
    FROM places p
    LEFT JOIN place_tags pt ON p.id = pt.place_id
    LEFT JOIN tags t ON pt.tag_id = t.id
  `;
  
  let whereClauses = [
    `p.lat BETWEEN ${suwonBounds.minLat} AND ${suwonBounds.maxLat}`,
    `p.lng BETWEEN ${suwonBounds.minLng} AND ${suwonBounds.maxLng}`
  ];
  
  let queryParams = [];
  let orderByClause = '';

  if (type.startsWith('#')) {
    // 태그(#) 필터링
    whereClauses.push(`
      p.id IN (
        SELECT pt_filter.place_id 
        FROM place_tags pt_filter
        JOIN tags t_filter ON pt_filter.tag_id = t_filter.id
        WHERE t_filter.name = ?
      )
    `);
    queryParams.push(type);
    
  } else {
    // 성향(점수) 필터링
    const score = parseInt(type, 10);
    if (score < 0) { // 내향형
      orderByClause = 'ORDER BY (p.solitude_score * 2) + (p.is_solo_seat * 3) - p.noise_level_score DESC';
    } else if (score > 0) { // 외향형
      orderByClause = 'ORDER BY (p.open_space_ratio * 2) + p.activity_level DESC';
    } else { // 중간형
      orderByClause = 'ORDER BY p.id DESC';
    }
  }

  const finalQuery = `
    ${baseQuery}
    WHERE ${whereClauses.join(' AND ')}
    GROUP BY p.id
    ${orderByClause}
  `;

  try {
    const [places] = await pool.query(finalQuery, queryParams);
    const formattedPlaces = places.map(place => ({
      ...place,
      tags: place.tags ? place.tags.split(',') : []
    }));
    res.json(formattedPlaces);
  } catch (error) {
    console.error("GET /api/places/recommended 오류:", error);
    res.status(500).send(error);
  }
});

/* ================================================================
   5. 결정 도우미 API (GET /api/compare)
================================================================
*/
app.get('/api/compare', async (req, res) => {
  const { ids } = req.query; 

  if (!ids) {
    return res.status(400).send('Place IDs are required');
  }
  const idArray = ids.split(',').map(id => parseInt(id, 10));

  const query = `
    SELECT 
      id, name, 
      is_solo_seat, 
      open_space_ratio, 
      activity_level,
      noise_level_score,
      solitude_score,
      website_url 
    FROM places 
    WHERE id IN (?)
  `;

  try {
    const [places] = await pool.query(query, [idArray]);
    const sortedPlaces = idArray.map(id => 
      places.find(p => p.id === id)
    ).filter(Boolean);
    res.json(sortedPlaces);
  } catch (error) {
    console.error("GET /api/compare 오류:", error);
    res.status(500).send(error);
  }
});

/* ================================================================
   6. 이야기 생성 API (POST /api/stories)
================================================================
*/
app.post('/api/stories', async (req, res) => {
  const { title, description, author_id, author_password, places } = req.body;

  if (!title || !author_id || !author_password || !Array.isArray(places) || places.length === 0) {
    return res.status(400).send('제목, 작성자 ID/비밀번호, 장소 목록(최소 1개)은 필수입니다.');
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const hashedPassword = await bcrypt.hash(author_password, saltRounds);

    const [storyResult] = await connection.query(
      'INSERT INTO stories (title, description, author_id, author_password) VALUES (?, ?, ?, ?)',
      [title, description, author_id, hashedPassword]
    );
    const newStoryId = storyResult.insertId;

    const placeValues = places.map((placeId, index) => [newStoryId, placeId, index]);
    await connection.query(
      'INSERT INTO story_places (story_id, place_id, sequence) VALUES ?',
      [placeValues]
    );

    await connection.commit();
    res.status(201).json({ id: newStoryId, title });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error("POST /api/stories 오류:", error);
    res.status(500).send('이야기 생성 중 오류가 발생했습니다.');
  } finally {
    if (connection) connection.release();
  }
});

/* ================================================================
   7. 이야기 목록 조회 API (GET /api/stories)
================================================================
*/
app.get('/api/stories', async (req, res) => {
  try {
    const [stories] = await pool.query(
      'SELECT id, title, author_id, created_at FROM stories ORDER BY created_at DESC'
    );
    res.json(stories);
  } catch (error) {
    console.error("GET /api/stories 오류:", error);
    res.status(500).send('이야기 목록 조회 중 오류가 발생했습니다.');
  }
});

/* ================================================================
   8. 특정 이야기 상세 조회 API (GET /api/stories/:id)
================================================================
*/
app.get('/api/stories/:id', async (req, res) => {
  const storyId = parseInt(req.params.id, 10);
  if (isNaN(storyId)) {
    return res.status(400).send('유효한 이야기 ID가 아닙니다.');
  }

  try {
    const [storyRows] = await pool.query(
      'SELECT id, title, description, author_id, created_at FROM stories WHERE id = ?',
      [storyId]
    );

    if (storyRows.length === 0) {
      return res.status(404).send('해당 이야기를 찾을 수 없습니다.');
    }
    const story = storyRows[0];

    const [placeRows] = await pool.query(
      `SELECT p.id, p.name, p.lat, p.lng, sp.sequence 
       FROM story_places sp
       JOIN places p ON sp.place_id = p.id
       WHERE sp.story_id = ? 
       ORDER BY sp.sequence ASC`,
      [storyId]
    );

    const storyDetail = {
      ...story,
      places: placeRows
    };
    res.json(storyDetail);
  } catch (error) {
    console.error(`GET /api/stories/${storyId} 오류:`, error);
    res.status(500).send('이야기 상세 정보 조회 중 오류가 발생했습니다.');
  }
});

/* ================================================================
   9. 이야기 수정 API (PUT /api/stories/:id)
================================================================
*/
app.put('/api/stories/:id', async (req, res) => {
  const storyId = parseInt(req.params.id, 10);
  const { title, description, author_id, author_password, places } = req.body;

  if (isNaN(storyId)) return res.status(400).send('유효한 이야기 ID가 아닙니다.');
  if (!title || !author_id || !author_password || !Array.isArray(places) || places.length === 0) {
    return res.status(400).send('제목, 작성자 ID/비밀번호, 장소 목록(최소 1개)은 필수입니다.');
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [storyRows] = await connection.query(
      'SELECT author_id, author_password FROM stories WHERE id = ?',
      [storyId]
    );

    if (storyRows.length === 0) {
      await connection.rollback();
      return res.status(404).send('수정할 이야기를 찾을 수 없습니다.');
    }
    const story = storyRows[0];

    if (story.author_id !== author_id) {
        await connection.rollback();
        return res.status(403).send('작성자 ID가 일치하지 않습니다.');
    }
    const match = await bcrypt.compare(author_password, story.author_password);
    if (!match) {
      await connection.rollback();
      return res.status(401).send('비밀번호가 일치하지 않습니다.');
    }

    await connection.query(
      'UPDATE stories SET title = ?, description = ? WHERE id = ?',
      [title, description, storyId]
    );
    await connection.query('DELETE FROM story_places WHERE story_id = ?', [storyId]);

    const placeValues = places.map((placeId, index) => [storyId, placeId, index]);
    if (placeValues.length > 0) {
        await connection.query(
          'INSERT INTO story_places (story_id, place_id, sequence) VALUES ?',
          [placeValues]
        );
    }

    await connection.commit();
    res.json({ id: storyId, title, message: '이야기가 성공적으로 수정되었습니다.' });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error(`PUT /api/stories/${storyId} 오류:`, error);
    res.status(500).send('이야기 수정 중 오류가 발생했습니다.');
  } finally {
    if (connection) connection.release();
  }
});

/* ================================================================
   10. 이야기 삭제 API (DELETE /api/stories/:id)
================================================================
*/
app.delete('/api/stories/:id', async (req, res) => {
  const storyId = parseInt(req.params.id, 10);
  const { author_id, author_password } = req.body;

  if (isNaN(storyId)) return res.status(400).send('유효한 이야기 ID가 아닙니다.');
  if (!author_id || !author_password) {
    return res.status(400).send('작성자 ID와 비밀번호는 필수입니다.');
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [storyRows] = await connection.query(
      'SELECT author_id, author_password FROM stories WHERE id = ?',
      [storyId]
    );

    if (storyRows.length === 0) {
      await connection.rollback();
      return res.status(404).send('삭제할 이야기를 찾을 수 없습니다.');
    }
    const story = storyRows[0];

    if (story.author_id !== author_id) {
        await connection.rollback();
        return res.status(403).send('작성자 ID가 일치하지 않습니다.');
    }
    const match = await bcrypt.compare(author_password, story.author_password);
    if (!match) {
      await connection.rollback();
      return res.status(401).send('비밀번호가 일치하지 않습니다.');
    }

    await connection.query('DELETE FROM stories WHERE id = ?', [storyId]);

    await connection.commit();
    res.status(200).send('이야기가 성공적으로 삭제되었습니다.');

  } catch (error) {
    if (connection) await connection.rollback();
    console.error(`DELETE /api/stories/${storyId} 오류:`, error);
    res.status(500).send('이야기 삭제 중 오류가 발생했습니다.');
  } finally {
    if (connection) connection.release();
  }
});

/* ================================================================
   11. 찜하기(좋아요) API (POST /api/places/:id/like)
================================================================
*/
app.post('/api/places/:id/like', async (req, res) => {
  const placeId = parseInt(req.params.id, 10);

  if (isNaN(placeId)) {
    return res.status(400).send('유효한 장소 ID가 아닙니다.');
  }

  try {
    // 1. like_count를 1 증가시킵니다.
    await pool.query(
      'UPDATE places SET like_count = like_count + 1 WHERE id = ?',
      [placeId]
    );

    // 2. 증가된 최신 like_count 값을 다시 조회합니다.
    const [rows] = await pool.query(
      'SELECT like_count FROM places WHERE id = ?',
      [placeId]
    );

    if (rows.length === 0) {
      return res.status(404).send('장소를 찾을 수 없습니다.');
    }

    // 3. 클라이언트에 최신 count를 반환합니다.
    res.json({ new_like_count: rows[0].like_count });

  } catch (error) {
    console.error(`POST /api/places/${placeId}/like 오류:`, error);
    res.status(500).send('찜하기 처리 중 오류가 발생했습니다.');
  }
});


// --- 서버 실행 ---
app.listen(port, () => {
  console.log(`MySQL DB와 연결 준비 완료!`);
  console.log(`Server is running on http://localhost:${port}`);
});