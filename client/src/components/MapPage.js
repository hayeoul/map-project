// src/components/MapPage.js
import React, { useState, useEffect, useRef } from 'react';
import MapComponent from './MapComponent';
import ComparisonModal from './ComparisonModal'; 
import '../style/MapPage.css'; // MapPage.css import

const MapPage = ({ personalityType, onNavigate }) => {
  const [places, setPlaces] = useState([]);
  const [allTags, setAllTags] = useState([]); // (★ 사용됨)
  const [activeFilter, setActiveFilter] = useState(personalityType || '0'); 
  
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlace, setSelectedPlace] = useState(null);

  const [comparisonList, setComparisonList] = useState([]);
  const [comparisonData, setComparisonData] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [showToast, setShowToast] = useState(false); // (★ 사용됨)
  const toastTimeoutRef = useRef(null);
  
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState(false);

  // 태그 불러오기 (★ allTags 사용)
  useEffect(() => {
    fetch('http://localhost:5000/api/tags')
      .then(res => res.json())
      .then(data => setAllTags(data))
      .catch(error => console.error("Error fetching tags:", error));
  }, []);

  // 장소 데이터 불러오기
  useEffect(() => {
    setIsLoading(true);
    setSelectedPlace(null);

    let apiUrl;
    if (activeFilter === personalityType || activeFilter === '0') {
      apiUrl = `http://localhost:5000/api/places/recommended?type=${encodeURIComponent(personalityType || '0')}`;
    } else {
      apiUrl = `http://localhost:5000/api/places/recommended?type=${encodeURIComponent(activeFilter)}`;
    }

    fetch(apiUrl)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setPlaces(data);
        } else {
          console.error("API가 배열을 반환하지 않았습니다:", data);
          setPlaces([]); 
        }
      })
      .catch(error => {
        console.error("Error fetching places:", error);
        setPlaces([]); 
      })
      .finally(() => {
        setIsLoading(false);
        setIsInitialLoadComplete(true); 
      });
      
  }, [activeFilter, personalityType]);

  // 비교함 추가 (★ handleCompareAdd 사용됨)
  const handleCompareAdd = (placeToAdd) => {
    if (comparisonList.length >= 3) {
      alert('최대 3개까지 비교할 수 있습니다.');
      return;
    }
    if (comparisonList.find(p => p.id === placeToAdd.id)) {
      alert('이미 비교함에 추가된 장소입니다.');
      return;
    }
    setComparisonList(prevList => [...prevList, placeToAdd]);
    setShowToast(true); // (★ showToast 사용)
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setShowToast(false), 3000); // (★ showToast 사용)
  };

  // 비교 실행 (★ handleCompareToastSubmit 사용됨)
  const handleCompareToastSubmit = async () => {
    if (comparisonList.length < 2) {
      alert('2개 이상의 장소를 선택해야 비교할 수 있습니다.');
      return;
    }
    const idsToCompare = comparisonList.map(p => p.id).join(',');
    try {
      const res = await fetch(`http://localhost:5000/api/compare?ids=${idsToCompare}`);
      const data = await res.json();
      setComparisonData(data);
      setShowCompareModal(true);
      setShowToast(false); // (★ showToast 사용)
    } catch (error) {
      console.error("Error fetching comparison data:", error);
      alert("비교 데이터를 불러오는 데 실패했습니다.");
    }
  };

  // 모달 닫기
  const handleCloseModal = () => {
    setShowCompareModal(false);
    setComparisonData([]);
    setComparisonList([]);
  };

  // --- ▼▼▼ [수정] 함수 정의 추가 ▼▼▼ ---
  // 모달에서 장소 선택 시 실행될 함수
  const handleSelectPlaceFromModal = (place) => {
    handleCloseModal(); // 모달 닫기
    setSelectedPlace(place); // 지도 이동
  };
  // --- ▲▲▲ [수정] 함수 정의 추가 ▲▲▲ ---


  // 장소 목록 렌더링 함수 (★ renderPlaceList 사용됨)
  const renderPlaceList = () => {
    if (isLoading) {
      return <div className="status-text">장소를 불러오는 중...</div>;
    }
    if (places.length === 0) {
      return <div className="status-text">해당 장소가 없습니다.</div>;
    }
    return (
      <ul className="place-list">
        {places.map(place => (
          <li 
            key={place.id} 
            className={`place-list-item ${selectedPlace && selectedPlace.id === place.id ? 'selected' : ''}`}
            onClick={() => setSelectedPlace(place)} // (★ setSelectedPlace 사용)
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
      <header>
        <h1>내 성향 맞춤 장소</h1> 
        <button className="home-button" onClick={() => onNavigate('landing')}>메인으로</button>
      </header>
      
      <div className="tag-filter-bar">
        <button 
          // (★ setActiveFilter 사용됨)
          onClick={() => setActiveFilter(personalityType || '0')} 
          className={activeFilter === (personalityType || '0') ? 'active' : ''}>
          🗺️ 내 성향 맞춤
        </button>
        {/* (★ allTags 사용됨) */}
        {allTags.map(tag => ( 
          <button 
            key={tag} 
             // (★ setActiveFilter 사용됨)
            onClick={() => setActiveFilter(tag)}
            className={activeFilter === tag ? 'active' : ''}>
            {tag}
          </button>
        ))}
      </div>

      <main className="main-content">
        <aside className="sidebar">
          <h2>장소 목록</h2>
          {/* (★ renderPlaceList 사용됨) */}
          {renderPlaceList()} 
        </aside>
        
        <section className="map-container">
          {isInitialLoadComplete ? (
            <MapComponent 
              places={places} 
              selectedPlace={selectedPlace}
              // (★ setSelectedPlace 사용됨)
              setSelectedPlace={setSelectedPlace} 
              // (★ setActiveFilter 사용됨)
              onTagClick={setActiveFilter} 
              // (★ handleCompareAdd 사용됨)
              onCompareClick={handleCompareAdd} 
            />
          ) : (
            <div className="status-text">지도 로딩 중...</div> 
          )}
        </section>
      </main>

      {/* 비교 모달 */}
      {showCompareModal && (
        <ComparisonModal 
          places={comparisonData} 
          onClose={handleCloseModal} 
          personalityType={personalityType || '0'} 
          // (★ handleSelectPlaceFromModal 사용됨)
          onSelectPlace={handleSelectPlaceFromModal} 
        />
      )}

      {/* 비교함 토스트 메시지 */}
      {/* (★ showToast 사용됨) */}
      {showToast && comparisonList.length > 0 && ( 
        <div className={`compare-toast ${showToast ? 'show' : ''}`}>
          <span>비교함에 장소 {comparisonList.length}개 ({comparisonList.map(p => p.name).join(', ')})</span>
          {comparisonList.length >= 2 && (
             // (★ handleCompareToastSubmit 사용됨)
            <button onClick={handleCompareToastSubmit}>비교하기</button>
          )}
        </div>
      )}
    </div>
  );
};

export default MapPage;