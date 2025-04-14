import { useEffect, useRef, useState } from "react";

export default function Game() {
  const [position, setPosition] = useState({ lat: 37.5665, lng: 126.9780 }); // 서울 광화문
  const [timer, setTimer] = useState(600); // 10 minutes
  const [path, setPath] = useState([]); // 점령한 경로
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=cbbb5d23a691ae8b9f824af3b0b594ab&autoload=false`;
    script.async = true;
    script.onload = () => {
      window.kakao.maps.load(() => {
        const mapContainer = mapRef.current;
        const mapOption = {
          center: new window.kakao.maps.LatLng(position.lat, position.lng),
          level: 4,
        };
        const map = new window.kakao.maps.Map(mapContainer, mapOption);
        const marker = new window.kakao.maps.Marker({
          position: map.getCenter(),
          map,
        });

        markerRef.current = marker;
        mapRef.current.mapInstance = map;
      });
    };
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (mapRef.current?.mapInstance && markerRef.current) {
      const map = mapRef.current.mapInstance;
      const latlng = new window.kakao.maps.LatLng(position.lat, position.lng);
      markerRef.current.setPosition(latlng);
      map.setCenter(latlng);

      setPath((prevPath) => {
        const newPath = [...prevPath, latlng];

        new window.kakao.maps.Polyline({
          map,
          path: newPath,
          strokeWeight: 5,
          strokeColor: "#00BFFF",
          strokeOpacity: 0.7,
          strokeStyle: "solid",
        });

        return newPath;
      });
    }
  }, [position]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const move = (dLat, dLng) => {
    setPosition((prev) => ({ lat: prev.lat + dLat, lng: prev.lng + dLng }));
  };

  return (
    <div style={{ width: "100%", height: "100vh", padding: "1rem", display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ fontSize: "1.25rem", fontWeight: "bold" }}>
        남은 시간: {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, "0")}
      </div>

      <div id="map" ref={mapRef} style={{ width: "100%", height: "70vh" }} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", marginTop: "1rem" }}>
        <button onClick={() => move(0.0005, 0)}>⬆️</button>
        <button onClick={() => move(0, -0.0005)}>⬅️</button>
        <button onClick={() => move(0, 0.0005)}>➡️</button>
        <div></div>
        <button onClick={() => move(-0.0005, 0)}>⬇️</button>
      </div>
    </div>
  );
}
