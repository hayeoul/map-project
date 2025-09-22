import React, { useState, useEffect } from 'react';
import { Map, MapMarker, ZoomControl } from 'react-kakao-maps-sdk';

const MapComponent = ({ places }) => {
  // 클릭된 마커의 정보를 담을 상태
  const [selectedPlace, setSelectedPlace] = useState(null);
  // 지도의 중심을 동적으로 설정하기 위한 상태
  const [mapCenter, setMapCenter] = useState({ lat: 37.5665, lng: 126.9780 });

  useEffect(() => {
    // 필터링된 장소 목록이 바뀌면
    if (places && places.length > 0) {
      // 목록의 첫번째 장소를 지도의 중심으로 설정하고 정보창은 닫는다.
      setMapCenter({ lat: places[0].lat, lng: places[0].lng });
      setSelectedPlace(null);
    } else {
      // 장소가 없으면 기본 중심(서울시청)으로 설정
      setMapCenter({ lat: 37.5665, lng: 126.9780 });
    }
  }, [places]); // places 데이터가 변경될 때마다 이 효과가 실행됩니다.

  return (
    <>
      <Map
        center={mapCenter}
        style={{ width: '100%', height: '100%' }}
        level={8}
      >
        {places.map((place) => (
          <MapMarker
            key={place.id}
            position={{ lat: place.lat, lng: place.lng }}
            title={place.name}
            onClick={() => setSelectedPlace(place)}
          />
        ))}
        <ZoomControl position="RIGHT" />
      </Map>
      
      {/* 선택된 장소가 있을 경우에만 정보창을 표시 */}
      {selectedPlace && (
        <div className="info-window">
          <button className="close-btn" onClick={() => setSelectedPlace(null)}>X</button>
          <h3>{selectedPlace.name}</h3>
          <p>{selectedPlace.description}</p>
        </div>
      )}
    </>
  );
};

export default MapComponent;
