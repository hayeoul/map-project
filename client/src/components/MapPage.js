import React, { useState, useEffect } from 'react';
import MapComponent from './MapComponent';

const MapPage = ({ personalityType, onNavigate }) => {
  const [places, setPlaces] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [activeFilter, setActiveFilter] = useState(personalityType || '전체');
  
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlace, setSelectedPlace] = useState(null);

  useEffect(() => {
    fetch('http://localhost:5000/api/tags')
      .then(res => res.json())
      .then(data => setAllTags(data))
      .catch(error => console.error("Error fetching tags:", error));
  }, []);

  useEffect(() => {
    setIsLoading(true);
  setSelectedPlace(null);

    let apiUrl = (activeFilter === '전체')
      ? 'http://localhost:5000/api/places'
      : `http://localhost:5000/api/places/recommended?type=${encodeURIComponent(activeFilter)}`;

    fetch(apiUrl)
      .then(res => res.json())
      .then(data => setPlaces(data))
      .catch(error => console.error("Error fetching places:", error))
      .finally(() => setIsLoading(false));
      
  }, [activeFilter]);

  const renderPlaceList = () => {
    if (isLoading) {
      return <div className="status-text">장소를 불러오는 중...</div>;
    }
    if (places.length === 0) {
      return <div className="status-text">해당 태그의 장소가 없습니다.</div>;
    }
    return (
      <ul className="place-list">
        {places.map(place => (
          <li 
            key={place.id} 
            className={`place-list-item ${selectedPlace && selectedPlace.id === place.id ? 'selected' : ''}`}
            onClick={() => setSelectedPlace(place)}
          >
            <h4>{place.name}</h4>
            <p>{place.description}</p>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="map-page-container">
      <header className="header">
        <h1>{`'${activeFilter}' 맞춤 장소`}</h1>
        <button className="home-button" onClick={onNavigate}>메인으로</button>
      </header>
      
      {/* ▼▼▼ [수정] 태그 필터 영역을 헤더 아래로 이동 ▼▼▼ */}
      <div className="tag-filter-bar">
        <button 
          onClick={() => setActiveFilter('전체')} 
          className={activeFilter === '전체' ? 'active' : ''}>
          🗺️ 전체보기
        </button>
        {allTags.map(tag => (
          <button 
            key={tag} 
            onClick={() => setActiveFilter(tag)}
            className={activeFilter === tag ? 'active' : ''}>
            # {tag}
          </button>
        ))}
      </div>

      <main className="main-content">
        <aside className="sidebar">
          {/* ▼▼▼ [수정] 사이드바에서는 태그 필터를 제거하고 장소 목록만 표시 ▼▼▼ */}
          <h2>장소 목록</h2>
          {renderPlaceList()}
        </aside>
        <section className="map-container">
          <MapComponent 
            places={places} 
            selectedPlace={selectedPlace}
            setSelectedPlace={setSelectedPlace}
            onTagClick={setActiveFilter} 
          />
        </section>
      </main>
    </div>
  );
};

export default MapPage;