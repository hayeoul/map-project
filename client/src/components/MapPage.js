import React, { useState } from 'react';
import MapComponent from './MapComponent'; // MapComponent를 불러옵니다.

// 샘플 데이터 (원래 App.js에 있던 내용)
const allPlaces = [
  { id: 1, name: '교보문고 광화문점', description: '책과 함께 조용한 시간을 보낼 수 있는 곳', lat: 37.5710, lng: 126.9772, category: 'solo' },
  { id: 2, name: '국립현대미술관 서울', description: '다양한 현대 미술 작품을 감상하며 영감을 얻어요', lat: 37.5791, lng: 126.9806, category: 'solo' },
  { id: 3, name: '남산서울타워', description: '서울의 야경을 한눈에 담을 수 있는 로맨틱한 장소', lat: 37.5512, lng: 126.9882, category: 'couple' },
  { id: 4, name: '선유도 공원', description: '아름다운 자연 속에서 여유로운 데이트를 즐겨보세요', lat: 37.5442, lng: 126.9039, category: 'couple' },
  { id: 5, name: '서울대공원', description: '동물원과 식물원이 있어 아이들과 함께하기 좋아요', lat: 37.4264, lng: 127.0194, category: 'family' },
  { id: 6, name: '롯데월드', description: '짜릿한 놀이기구와 다채로운 퍼레이드가 가득!', lat: 37.5111, lng: 127.0982, category: 'family' },
];

const MapPage = ({ onNavigate }) => {
  const [filter, setFilter] = useState('all');
  const filteredPlaces = filter === 'all' ? allPlaces : allPlaces.filter(p => p.category === filter);

  return (
    <div className="map-page-container">
      <header className="header">
        <h1>어디갈까? 맞춤 장소 추천</h1>
        <button className="home-button" onClick={onNavigate}>메인으로</button>
      </header>
      <main className="main-content">
        <aside className="sidebar">
          <h2>카테고리</h2>
          <div className="filter-buttons">
            <button onClick={() => setFilter('all')} className={filter === 'all' ? 'active' : ''}>🗺️ 전체보기</button>
            <button onClick={() => setFilter('solo')} className={filter === 'solo' ? 'active' : ''}>👤 혼자 갈만한 곳</button>
            <button onClick={() => setFilter('couple')} className={filter === 'couple' ? 'active' : ''}>👫 둘이 갈만한 곳</button>
            <button onClick={() => setFilter('family')} className={filter === 'family' ? 'active' : ''}>👨‍👩‍👧‍👦 가족과 갈만한 곳</button>
          </div>
        </aside>
        <section className="map-container">
          <MapComponent places={filteredPlaces} />
        </section>
      </main>
    </div>
  );
};

export default MapPage;
