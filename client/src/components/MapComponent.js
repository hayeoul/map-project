// src/components/MapComponent.js
import React, { useEffect } from 'react';
import { Map, MapMarker, useMap, ZoomControl } from 'react-kakao-maps-sdk';

const MapComponent = ({ places, selectedPlace, setSelectedPlace, onTagClick, onCompareClick }) => {

  const PanToSelectedPlace = () => {
    const map = useMap();
    useEffect(() => {
      // (안전장치 1) map 인스턴스가 로드되었는지 확인
      if (selectedPlace && map) { 
        map.panTo(new window.kakao.maps.LatLng(selectedPlace.lat, selectedPlace.lng));
      }
    }, [selectedPlace, map]);
    return null;
  };

  return (
    <Map
      center={{ lat: 37.2667, lng: 127.0167 }} // 수원시청 좌표
      style={{ width: '100%', height: '100%' }}
      level={7} // 지도를 좀 더 확대
    >
      {/* ▼▼▼ [수정] places가 '배열'일 때만 map을 실행하도록 수정 ▼▼▼ */}
      {Array.isArray(places) && places.map((place) => (
        <MapMarker
          key={place.id}
          position={{ lat: place.lat, lng: place.lng }}
          title={place.name}
          onClick={() => setSelectedPlace(place)}
          image={
            selectedPlace && selectedPlace.id === place.id
              ? {
                  src: 'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/markerStar.png',
                  size: { width: 24, height: 35 },
                }
              : undefined
          }
        />
      ))}
      {/* ▲▲▲ [수정] 안전장치 추가 ▲▲▲ */}


      {selectedPlace && (
        <div className="info-window">
          <button className="close-btn" onClick={() => setSelectedPlace(null)}>X</button>
          <h3>{selectedPlace.name}</h3>
          <p>{selectedPlace.description}</p>
          <div className="info-window-tags">
            
            {/* ▼▼▼ [수정] selectedPlace.tags가 '배열'일 때만 map 실행 ▼▼▼ */}
            {Array.isArray(selectedPlace.tags) && selectedPlace.tags.map((tag) => (
              <button 
                key={tag} 
                className="tag-item" 
                onClick={() => onTagClick(tag)}>
                {tag}
              </button>
            ))}
            {/* ▲▲▲ [수정] 안전장치 추가 ▲▲▲ */}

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