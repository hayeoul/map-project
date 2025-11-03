// src/components/MapPage.js
import React, { useState, useEffect, useRef } from 'react';
import MapComponent from './MapComponent';
import ComparisonModal from './ComparisonModal';
import '../style/MapPage.css';

const MapPage = ({ personalityType, onNavigate }) => {
  const [places, setPlaces] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [activeFilter, setActiveFilter] = useState(personalityType || '0');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [comparisonList, setComparisonList] = useState([]);
  const [comparisonData, setComparisonData] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const toastTimeoutRef = useRef(null);
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState(false);

  // --- 함수 정의 시작 ---

  // 태그 불러오기
  useEffect(() => {
    fetch('http://localhost:5000/api/tags')
      .then(res => res.json())
      .then(data => setAllTags(data))
      .catch(error => console.error("Error fetching tags:", error));
  }, []);

  // 장소 불러오기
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
          console.error("API did not return an array:", data);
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

  // 비교함 추가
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
    setShowToast(true);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setShowToast(false), 3000);
  };

  // 비교 실행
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
      setShowToast(false);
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

  // 모달에서 장소 선택
  const handleSelectPlaceFromModal = (place) => {
    handleCloseModal();
    setSelectedPlace(place);
  };

  // 찜하기(좋아요) 처리
  const handleLike = async (placeToLike) => {
    // 1. 낙관적 업데이트
    const optimisticLikeCount = (placeToLike.like_count || 0) + 1;
    updatePlaceLikeCount(placeToLike.id, optimisticLikeCount);

    // 2. API 호출
    fetch(`http://localhost:5000/api/places/${placeToLike.id}/like`, {
      method: 'POST',
    })
    .then(res => {
        if (!res.ok) throw new Error('API request failed'); // API 실패 시
        return res.json();
    })
    .then(data => {
      // 3. API가 반환한 최신 like_count로 상태 업데이트 (데이터 동기화)
      updatePlaceLikeCount(placeToLike.id, data.new_like_count);
    })
    .catch(error => {
      console.error("Like API 오류:", error);
      // 4. API 호출 실패 시 롤백 (원래 카운트로 되돌림)
      updatePlaceLikeCount(placeToLike.id, placeToLike.like_count || 0);
      alert("찜하기 처리 중 오류가 발생했습니다.");
    });
  };

  // 찜하기 카운트 업데이트 헬퍼
  const updatePlaceLikeCount = (placeId, newLikeCount) => {
    setPlaces(currentPlaces =>
      currentPlaces.map(p => 
        p.id === placeId ? { ...p, like_count: newLikeCount } : p
      )
    );
    setSelectedPlace(currentSelected =>
      currentSelected && currentSelected.id === placeId 
        ? { ...currentSelected, like_count: newLikeCount } 
        : currentSelected
    );
  };

  // 장소 목록 렌더링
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
            onClick={() => setSelectedPlace(place)}
          >
            <div className="place-item-header">
              <h4>{place.name}</h4>
              <span className="like-count">❤️ {place.like_count || 0}</span>
            </div>
            <p>{place.description}</p>
          </li>
        ))}
      </ul>
    );
  };

  // --- 함수 정의 끝 ---


  // --- JSX 렌더링 시작 ---
  return (
    <div className="map-page-container">
      <header>
        <h1>내 성향 맞춤 장소</h1>
        <div>
          <button className="story-list-button" onClick={() => onNavigate('storyList')}>
            이야기 목록
          </button>
          <button className="create-story-button" onClick={() => onNavigate('createStory')}>
            이야기 만들기
          </button>
          <button className="home-button" onClick={() => onNavigate('landing')}>
            메인으로
          </button>
        </div>
      </header>

      <div className="tag-filter-bar">
        <button
          onClick={() => setActiveFilter(personalityType || '0')}
          className={activeFilter === (personalityType || '0') ? 'active' : ''}>
          🗺️ 내 성향 맞춤
        </button>
        {allTags.map(tag => (
          <button
            key={tag}
            onClick={() => setActiveFilter(tag)}
            className={activeFilter === tag ? 'active' : ''}>
            {tag}
          </button>
        ))}
      </div>

      <main className="main-content">
        <aside className="sidebar">
          <h2>장소 목록</h2>
          {renderPlaceList()}
        </aside>

        <section className="map-container">
          {isInitialLoadComplete ? (
            <MapComponent
              places={places}
              selectedPlace={selectedPlace}
              setSelectedPlace={setSelectedPlace}
              onTagClick={setActiveFilter}
              onCompareClick={handleCompareAdd}
              onLikeClick={handleLike} 
            />
          ) : (
            <div className="status-text">지도 로딩 중...</div>
          )}
        </section>
      </main>

      {showCompareModal && (
        <ComparisonModal
          places={comparisonData}
          onClose={handleCloseModal}
          personalityType={personalityType || '0'}
          onSelectPlace={handleSelectPlaceFromModal}
        />
      )}

      {showToast && comparisonList.length > 0 && (
        <div className={`compare-toast ${showToast ? 'show' : ''}`}>
          <span>비교함에 장소 {comparisonList.length}개 ({comparisonList.map(p => p.name).join(', ')})</span>
          {comparisonList.length >= 2 && (
            <button onClick={handleCompareToastSubmit}>비교하기</button>
          )}
        </div>
      )}
    </div>
  );
  // --- JSX 렌더링 끝 ---

}; // ★★★ const MapPage = (...) => { ... } 괄호가 여기서 닫혀야 합니다 ★★★

export default MapPage;