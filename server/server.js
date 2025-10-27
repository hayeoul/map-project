const express = require('express');
const cors = require('cors');
// const fs = require('fs'); // 더 이상 사용하지 않음
const mysql = require('mysql2/promise'); // mysql2의 promise 버전을 사용합니다.
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// --- 1. MySQL DB 연결 설정 ---
// createConnection 대신 createPool을 사용하면 더 효율적으로 연결을 관리합니다.
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',     // 이전에 사용하시던 ID
  password: '1234', // 이전에 사용하시던 비밀번호
  database: 'map',    // DBeaver에서 연결한 DB
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

/* ================================================================
   2. 성향 테스트 질문 API (DB 연동)
================================================================
*/
app.get('/api/test/questions', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    // 1. 모든 질문을 가져옵니다.
    const [questions] = await connection.query('SELECT * FROM questions');
    
    // 2. 모든 선택지를 가져옵니다.
    const [options] = await connection.query('SELECT * FROM question_options');
    
    connection.release();

    // 3. 클라이언트가 원하는 JSON 형식으로 데이터를 재조립합니다.
    // (질문 1개에 선택지 4~5개가 포함된 형태)
    const formattedQuestions = questions.map(q => {
      // 현재 질문(q.id)에 해당하는 선택지들만 필터링합니다.
      const questionOptions = options
        .filter(opt => opt.question_id === q.id)
        .map(opt => ({
          text: opt.option_text,
          // 'score'를 'trait'으로 변경하여 클라이언트 코드와 맞춥니다.
          // 보고서의 '점수제'를 구현하기 위한 준비입니다.
          trait: opt.score // 예: -1, 0, 1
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
   3. 태그 목록 API (DB 연동)
================================================================
*/
app.get('/api/tags', async (req, res) => {
  try {
    // tags 테이블에서 'name' 컬럼만 가져옵니다.
    const [rows] = await pool.query('SELECT name FROM tags');
    
    // [{name: '#주차가능'}, {name: '#애견동반'}] -> ['#주차가능', '#애견동반']
    const tags = rows.map(row => row.name); 
    
    res.json(tags);

  } catch (error) {
    console.error("GET /api/tags 오류:", error);
    res.status(500).send(error);
  }
});


/* ================================================================
   4. 성향 기반 추천 API (★수정된 로직★)
   - 수원 지역 한정 (단순 Bounding Box)
   - 규칙 기반(Score) / 태그(Need) 필터링
================================================================
*/
app.get('/api/places/recommended', async (req, res) => {
  const { type } = req.query;
  if (!type) return res.status(400).send('Type is required');

  // 1. 수원 지역 Bounding Box (단순 사각형) 설정
  // (수원시청 10km 반경을 대략적인 사각형으로 변환)
  const suwonBounds = {
    minLat: 37.1767,
    maxLat: 37.3567,
    minLng: 126.9067,
    maxLng: 127.1267
  };

  let baseQuery = `
    SELECT p.*, GROUP_CONCAT(t.name) as tags 
    FROM places p
    LEFT JOIN place_tags pt ON p.id = pt.place_id
    LEFT JOIN tags t ON pt.tag_id = t.id
  `;
  
  let whereClauses = [
    // ST_Distance_Sphere 대신 BETWEEN으로 위도/경도 범위 직접 비교
    `p.lat BETWEEN ${suwonBounds.minLat} AND ${suwonBounds.maxLat}`,
    `p.lng BETWEEN ${suwonBounds.minLng} AND ${suwonBounds.maxLng}`
  ];
  
  let queryParams = [];
  let orderByClause = '';

  // 2. 'type'이 태그인지, 성향 점수인지 판단
  if (type.startsWith('#')) {
    // --- 2-1. 태그(#) 필터링 (보고서의 '필요 조건' 필터) ---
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
    // --- 2-2. 성향(점수) 필터링 (보고서의 '규칙 기반' 로직) ---
    const score = parseInt(type, 10);
    
    if (score < 0) {
      // 내향형 (score가 음수)
      orderByClause = 'ORDER BY (p.solitude_score * 2) + (p.is_solo_seat * 3) - p.noise_level_score DESC';
    } else if (score > 0) {
      // 외향형 (score가 양수)
      orderByClause = 'ORDER BY (p.open_space_ratio * 2) + p.activity_level DESC';
    } else {
      // 중간형 (score가 0)
      orderByClause = 'ORDER BY p.id DESC';
    }
  }

  // 3. 최종 쿼리 조합
  const finalQuery = `
    ${baseQuery}
    WHERE ${whereClauses.join(' AND ')}
    GROUP BY p.id
    ${orderByClause}
  `;

  try {
    const [places] = await pool.query(finalQuery, queryParams);

    // 4. DB에서 가져온 데이터를 클라이언트가 쓰기 좋게 후처리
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
   5. 결정 도우미 API (website_url 포함하도록 수정)
================================================================
*/
app.get('/api/compare', async (req, res) => {
  const { ids } = req.query; 

  if (!ids) {
    return res.status(400).send('Place IDs are required');
  }
  const idArray = ids.split(',').map(id => parseInt(id, 10));

  // ▼▼▼ SELECT 목록에 website_url 추가 ▼▼▼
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
  // ▲▲▲ website_url 추가 ▲▲▲

  try {
    const [places] = await pool.query(query, [idArray]);
    const sortedPlaces = idArray.map(id => 
      places.find(p => p.id === id)
    ).filter(Boolean); // 혹시 모를 undefined 제거

    res.json(sortedPlaces);

  } catch (error) {
    console.error("GET /api/compare 오류:", error);
    res.status(500).send(error);
  }
});

// ... (이하 서버 실행 코드는 동일)

// --- 서버 실행 ---
app.listen(port, () => {
  console.log(`MySQL DB와 연결 준비 완료!`);
  console.log(`Server is running on http://localhost:${port}`);
});