// src/components/MapComponent.js
import React, { useEffect } from 'react';
import { Map, MapMarker, useMap, ZoomControl } from 'react-kakao-maps-sdk';

// ★ onLikeClick prop을 새로 받습니다
const MapComponent = ({ places, selectedPlace, setSelectedPlace, onTagClick, onCompareClick, onLikeClick }) => {

  const PanToSelectedPlace = () => {
    const map = useMap();
    useEffect(() => {
      if (selectedPlace && map) {
        map.panTo(new window.kakao.maps.LatLng(selectedPlace.lat, selectedPlace.lng));
      }
    }, [selectedPlace, map]);
    return null;
  };

  return (
    <Map
      center={{ lat: 37.2667, lng: 127.0167 }}
      style={{ width: '100%', height: '100%' }}
      level={7}
    >
      {/* ★ Array.isArray 안전장치 포함 */}
      {Array.isArray(places) && places.map((place) => (
        <MapMarker
          key={place.id}
          position={{ lat: place.lat, lng: place.lng }}
          title={place.name}
          onClick={() => setSelectedPlace(place)}
          image={
            selectedPlace && selectedPlace.id === place.id
              ? { src: 'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/markerStar.png', size: { width: 24, height: 35 } }
              : undefined
          }
        />
      ))}

      {selectedPlace && (
        <div className="info-window">
          <button className="close-btn" onClick={() => setSelectedPlace(null)}>X</button>
          
          {/* --- ▼▼▼ [신규] 찜하기 버튼/카운트 추가 ▼▼▼ --- */}
          <div className="info-window-header">
            <h3>{selectedPlace.name}</h3>
            {/* onLikeClick 함수 호출, selectedPlace 객체 전체를 넘겨줌 */}
            <button className="like-button" onClick={() => onLikeClick(selectedPlace)}>
              ❤️ {selectedPlace.like_count || 0}
            </button>
          </div>
          {/* --- ▲▲▲ [신규] 찜하기 버튼/카운트 추가 ▲▲▲ --- */}

          <p>{selectedPlace.description}</p>
          <div className="info-window-tags">
            {Array.isArray(selectedPlace.tags) && selectedPlace.tags.map((tag) => (
              <button 
                key={tag} 
                className="tag-item" 
                onClick={() => onTagClick(tag)}>
                {tag}
              </button>
            ))}
          </div>
          <button 
            className="compare-add-btn" 
            onClick={() => onCompareClick(selectedPlace)}>
            + 비교함에 담기
          </button>
        </div>
      )}
      <ZoomControl position="RIGHT" />
      <PanToSelectedPlace />
    </Map>
  );
};

export default MapComponent;